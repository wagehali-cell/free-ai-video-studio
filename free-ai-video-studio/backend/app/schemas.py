from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class ProjectCreate(BaseModel):
    title: str = "Untitled video"


class VideoSettings(BaseModel):
    duration: int = 30
    aspect_ratio: str = "16:9"
    language: str = "Arabic"
    voice: str = "Arabic male"
    style: str = "advertisement"
    comfyui_enabled: bool = False
    comfyui_url: str = "http://127.0.0.1:8188"


class PromptRequest(BaseModel):
    prompt: str
    settings: VideoSettings = Field(default_factory=VideoSettings)


class PlanUpdate(BaseModel):
    plan: dict[str, Any]


class AssetOut(BaseModel):
    id: int
    filename: str
    original_filename: str
    content_type: str
    file_type: str

    class Config:
        from_attributes = True


class ProjectOut(BaseModel):
    id: int
    title: str
    prompt: str
    status: str
    progress: int
    message: str
    settings: dict[str, Any]
    plan: dict[str, Any] | None
    output_url: str | None
    error: str
    created_at: datetime
    updated_at: datetime
    assets: list[AssetOut] = []


class StatusOut(BaseModel):
    status: str
    progress: int
    message: str
    output_url: str | None = None
    error: str = ""
