from typing import Any

import requests


class ComfyUIService:
    def __init__(self, url: str = "http://127.0.0.1:8188") -> None:
        self.url = url.rstrip("/")

    def is_available(self) -> bool:
        try:
            response = requests.get(f"{self.url}/system_stats", timeout=2)
            return response.ok
        except Exception:
            return False

    def submit_video_job(self, plan: dict[str, Any]) -> dict[str, Any] | None:
        if not self.is_available():
            return None
        return {
            "status": "skipped",
            "reason": "ComfyUI workflow templates are project-specific. MoviePy fallback will render the video.",
            "plan_title": plan.get("title"),
        }
