from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "Free AI Video Studio"
    database_url: str = "sqlite:///./free_ai_video_studio.db"
    uploads_dir: Path = Path("uploads")
    outputs_dir: Path = Path("outputs")
    plans_dir_name: str = "plans"
    max_upload_mb: int = 300
    comfyui_url: str = "http://127.0.0.1:8188"
    comfyui_enabled: bool = False
    ollama_url: str = "http://127.0.0.1:11434"
    allowed_extensions: set[str] = {
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
        ".mp4",
        ".mov",
        ".mp3",
        ".wav",
        ".pdf",
        ".txt",
        ".docx",
    }


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    settings.outputs_dir.mkdir(parents=True, exist_ok=True)
    return settings
