import re
import shutil
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile

from app.config import get_settings


settings = get_settings()


def safe_project_dir(project_id: int) -> Path:
    path = settings.uploads_dir / str(project_id)
    path.mkdir(parents=True, exist_ok=True)
    return path


def output_project_dir(project_id: int) -> Path:
    path = settings.outputs_dir / str(project_id)
    path.mkdir(parents=True, exist_ok=True)
    return path


def plan_path(project_id: int) -> Path:
    path = output_project_dir(project_id) / "video_plan.json"
    return path


def classify_file(path: Path, content_type: str = "") -> str:
    ext = path.suffix.lower()
    if ext in {".jpg", ".jpeg", ".png", ".webp"}:
        return "image"
    if ext in {".mp4", ".mov"}:
        return "video"
    if ext in {".mp3", ".wav"}:
        return "audio"
    return "document"


def clean_filename(filename: str) -> str:
    name = Path(filename).name
    name = re.sub(r"[^A-Za-z0-9._-]+", "_", name).strip("._")
    return name or "upload"


def validate_upload(file: UploadFile) -> str:
    filename = clean_filename(file.filename or "upload")
    ext = Path(filename).suffix.lower()
    if ext not in settings.allowed_extensions:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")
    return filename


def save_upload(project_id: int, file: UploadFile) -> tuple[str, Path, str]:
    filename = validate_upload(file)
    stored = f"{uuid4().hex}_{filename}"
    path = safe_project_dir(project_id) / stored

    with path.open("wb") as handle:
        shutil.copyfileobj(file.file, handle)

    max_bytes = settings.max_upload_mb * 1024 * 1024
    if path.stat().st_size > max_bytes:
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=413, detail=f"File is larger than {settings.max_upload_mb} MB")

    return stored, path, classify_file(path, file.content_type or "")
