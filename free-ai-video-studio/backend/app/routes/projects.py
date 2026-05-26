import json
import shutil
from pathlib import Path
from typing import Any

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import SessionLocal, get_db
from app.models import Asset, Project
from app.schemas import PlanUpdate, ProjectCreate, ProjectOut, PromptRequest, StatusOut
from app.services.comfyui import ComfyUIService
from app.services.document_reader import read_document_text
from app.services.files import output_project_dir, plan_path, safe_project_dir, save_upload
from app.services.plan_generator import PlanGenerator
from app.services.prompt_analyzer import PromptAnalyzer
from app.services.renderer import VideoRenderer


router = APIRouter(prefix="/projects", tags=["projects"])
settings = get_settings()


def project_to_out(db: Session, project: Project) -> ProjectOut:
    assets = db.query(Asset).filter(Asset.project_id == project.id).order_by(Asset.created_at.desc()).all()
    plan = json.loads(project.plan_json) if project.plan_json else None
    saved_settings = json.loads(project.settings_json) if project.settings_json else {}
    return ProjectOut(
        id=project.id,
        title=project.title,
        prompt=project.prompt,
        status=project.status,
        progress=project.progress,
        message=project.message,
        settings=saved_settings,
        plan=plan,
        output_url=f"/projects/{project.id}/download" if project.output_path else None,
        error=project.error,
        created_at=project.created_at,
        updated_at=project.updated_at,
        assets=assets,
    )


def get_project_or_404(db: Session, project_id: int) -> Project:
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def asset_dicts(db: Session, project_id: int) -> list[dict[str, Any]]:
    assets = db.query(Asset).filter(Asset.project_id == project_id).order_by(Asset.created_at.asc()).all()
    return [
        {
            "id": asset.id,
            "filename": asset.filename,
            "original_filename": asset.original_filename,
            "content_type": asset.content_type,
            "file_type": asset.file_type,
            "path": asset.path,
        }
        for asset in assets
    ]


@router.post("", response_model=ProjectOut)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(title=payload.title or "Untitled video")
    db.add(project)
    db.commit()
    db.refresh(project)
    safe_project_dir(project.id)
    output_project_dir(project.id)
    return project_to_out(db, project)


@router.get("", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)):
    projects = db.query(Project).order_by(Project.updated_at.desc()).all()
    return [project_to_out(db, project) for project in projects]


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(project_id: int, db: Session = Depends(get_db)):
    return project_to_out(db, get_project_or_404(db, project_id))


@router.post("/{project_id}/upload", response_model=ProjectOut)
def upload_asset(project_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    project = get_project_or_404(db, project_id)
    stored, path, file_type = save_upload(project.id, file)
    asset = Asset(
        project_id=project.id,
        filename=stored,
        original_filename=file.filename or stored,
        content_type=file.content_type or "",
        file_type=file_type,
        path=str(path),
    )
    project.status = "assets_uploaded"
    project.message = "Asset uploaded"
    db.add(asset)
    db.commit()
    db.refresh(project)
    return project_to_out(db, project)


@router.post("/{project_id}/analyze-prompt")
def analyze_prompt(project_id: int, payload: PromptRequest, db: Session = Depends(get_db)):
    project = get_project_or_404(db, project_id)
    assets = asset_dicts(db, project.id)
    analyzer = PromptAnalyzer(settings.ollama_url)
    analysis = analyzer.analyze(payload.prompt, payload.settings.model_dump(), assets)
    project.prompt = payload.prompt
    project.settings_json = payload.settings.model_dump_json()
    project.status = "prompt_analyzed"
    project.progress = 20
    project.message = "Prompt analyzed"
    db.commit()
    return {"analysis": analysis}


@router.post("/{project_id}/generate-plan", response_model=ProjectOut)
def generate_plan(project_id: int, payload: PromptRequest, db: Session = Depends(get_db)):
    project = get_project_or_404(db, project_id)
    assets = asset_dicts(db, project.id)
    analyzer = PromptAnalyzer(settings.ollama_url)
    analysis = analyzer.analyze(payload.prompt, payload.settings.model_dump(), assets)
    document_context = "\n".join(read_document_text(asset["path"]) for asset in assets if asset["file_type"] == "document")
    plan = PlanGenerator().generate(payload.prompt, analysis, assets, document_context=document_context)

    project.prompt = payload.prompt
    project.title = plan.get("title", project.title)
    project.settings_json = payload.settings.model_dump_json()
    project.plan_json = json.dumps(plan, ensure_ascii=False, indent=2)
    project.status = "plan_ready"
    project.progress = 35
    project.message = "Video plan generated"
    plan_path(project.id).write_text(project.plan_json, encoding="utf-8")
    db.commit()
    db.refresh(project)
    return project_to_out(db, project)


@router.put("/{project_id}/plan", response_model=ProjectOut)
def update_plan(project_id: int, payload: PlanUpdate, db: Session = Depends(get_db)):
    project = get_project_or_404(db, project_id)
    project.plan_json = json.dumps(payload.plan, ensure_ascii=False, indent=2)
    project.status = "plan_ready"
    project.progress = max(project.progress, 35)
    project.message = "Video plan updated"
    plan_path(project.id).write_text(project.plan_json, encoding="utf-8")
    db.commit()
    db.refresh(project)
    return project_to_out(db, project)


@router.post("/{project_id}/render", response_model=StatusOut)
def render_project(project_id: int, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    project = get_project_or_404(db, project_id)
    if not project.plan_json:
        raise HTTPException(status_code=400, detail="Generate or save a plan before rendering")
    project.status = "queued"
    project.progress = 40
    project.message = "Render queued"
    project.error = ""
    db.commit()
    background_tasks.add_task(render_project_task, project.id)
    return StatusOut(status=project.status, progress=project.progress, message=project.message)


def render_project_task(project_id: int) -> None:
    db = SessionLocal()
    try:
        project = db.get(Project, project_id)
        if not project:
            return
        plan = json.loads(project.plan_json)
        saved_settings = json.loads(project.settings_json) if project.settings_json else {}

        def progress(status: str, percent: int, message: str) -> None:
            item = db.get(Project, project_id)
            if item:
                item.status = status
                item.progress = percent
                item.message = message
                db.commit()

        progress("creating_script", 45, "Checking optional ComfyUI integration")
        if saved_settings.get("comfyui_enabled"):
            ComfyUIService(saved_settings.get("comfyui_url", settings.comfyui_url)).submit_video_job(plan)

        output_path = VideoRenderer().render(project_id, plan, output_project_dir(project_id), progress)
        project = db.get(Project, project_id)
        if project:
            project.output_path = str(output_path)
            project.status = "completed"
            project.progress = 100
            project.message = "Video completed"
            db.commit()
    except Exception as exc:
        project = db.get(Project, project_id)
        if project:
            project.status = "failed"
            project.error = str(exc)
            project.message = "Render failed"
            db.commit()
    finally:
        db.close()


@router.get("/{project_id}/status", response_model=StatusOut)
def project_status(project_id: int, db: Session = Depends(get_db)):
    project = get_project_or_404(db, project_id)
    return StatusOut(
        status=project.status,
        progress=project.progress,
        message=project.message,
        output_url=f"/projects/{project.id}/download" if project.output_path else None,
        error=project.error,
    )


@router.get("/{project_id}/download")
def download_project(project_id: int, db: Session = Depends(get_db)):
    project = get_project_or_404(db, project_id)
    if not project.output_path or not Path(project.output_path).exists():
        raise HTTPException(status_code=404, detail="Rendered video not found")
    return FileResponse(project.output_path, media_type="video/mp4", filename=f"free-ai-video-studio-{project.id}.mp4")


@router.delete("/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = get_project_or_404(db, project_id)
    db.query(Asset).filter(Asset.project_id == project.id).delete()
    db.delete(project)
    db.commit()
    shutil.rmtree(settings.uploads_dir / str(project_id), ignore_errors=True)
    shutil.rmtree(settings.outputs_dir / str(project_id), ignore_errors=True)
    return {"ok": True}
