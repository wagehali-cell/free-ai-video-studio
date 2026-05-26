import json
import re
from typing import Any

import requests


class PromptAnalyzer:
    def __init__(self, ollama_url: str = "http://127.0.0.1:11434") -> None:
        self.ollama_url = ollama_url.rstrip("/")

    def analyze(self, prompt: str, settings: dict[str, Any], assets: list[dict[str, Any]]) -> dict[str, Any]:
        ollama = self._try_ollama(prompt, settings, assets)
        if ollama:
            return ollama
        return self._fallback(prompt, settings, assets)

    def _try_ollama(self, prompt: str, settings: dict[str, Any], assets: list[dict[str, Any]]) -> dict[str, Any] | None:
        try:
            models = requests.get(f"{self.ollama_url}/api/tags", timeout=1.5).json().get("models", [])
            model_names = [model.get("name", "") for model in models]
            model = next((name for name in model_names if any(key in name for key in ["llama3.1", "qwen2.5", "mistral", "llama"])), None)
            if not model:
                return None

            system = (
                "Return only valid JSON. Analyze this video prompt into language, target_duration, "
                "tone, voice_type, purpose, scene_count, subtitle_language, aspect_ratio, style, and asset_usage."
            )
            payload = {
                "model": model,
                "stream": False,
                "prompt": f"{system}\nPrompt: {prompt}\nSettings: {json.dumps(settings)}\nAssets: {json.dumps(assets)}",
                "format": "json",
            }
            response = requests.post(f"{self.ollama_url}/api/generate", json=payload, timeout=20)
            response.raise_for_status()
            data = json.loads(response.json().get("response", "{}"))
            return self._normalize(data, prompt, settings, assets)
        except Exception:
            return None

    def _fallback(self, prompt: str, settings: dict[str, Any], assets: list[dict[str, Any]]) -> dict[str, Any]:
        lower = prompt.lower()
        arabic = bool(re.search(r"[\u0600-\u06ff]", prompt)) or "arabic" in lower or "عربي" in prompt
        duration_match = re.search(r"(\d+)\s*(?:s|sec|second|seconds|ثانية|دقيقة|minute|minutes)", lower)
        duration = int(duration_match.group(1)) if duration_match else int(settings.get("duration", 30))
        if duration_match and any(word in lower[duration_match.start() : duration_match.end() + 12] for word in ["minute", "minutes", "دقيقة"]):
            duration *= 60

        style = settings.get("style", "advertisement")
        for candidate in ["cinematic", "realistic", "educational", "advertisement", "social media", "formal"]:
            if candidate in lower:
                style = candidate

        purpose = "promotional" if any(word in lower for word in ["promo", "promotional", "advertisement", "ad", "اعلان", "ترويجي"]) else style
        voice = settings.get("voice", "Arabic male" if arabic else "English female")
        if "female" in lower or "نسائي" in prompt:
            voice = "Arabic female" if arabic else "English female"
        if "male" in lower or "رجالي" in prompt:
            voice = "Arabic male" if arabic else "English male"

        scene_count = max(2, min(8, round(duration / 6)))
        aspect_ratio = settings.get("aspect_ratio", "16:9")
        if "vertical" in lower or "tiktok" in lower or "reels" in lower or "shorts" in lower:
            aspect_ratio = "9:16"
        if "square" in lower or "instagram post" in lower:
            aspect_ratio = "1:1"

        return self._normalize(
            {
                "language": "Arabic" if arabic else settings.get("language", "English"),
                "target_duration": duration,
                "tone": "formal" if "formal" in lower or "رسمي" in prompt else style,
                "voice_type": voice,
                "purpose": purpose,
                "scene_count": scene_count,
                "subtitle_language": "Arabic" if arabic else settings.get("language", "English"),
                "aspect_ratio": aspect_ratio,
                "style": style,
                "asset_usage": [asset["original_filename"] for asset in assets],
            },
            prompt,
            settings,
            assets,
        )

    def _normalize(self, data: dict[str, Any], prompt: str, settings: dict[str, Any], assets: list[dict[str, Any]]) -> dict[str, Any]:
        duration = int(data.get("target_duration") or settings.get("duration", 30))
        duration = max(5, min(duration, 180))
        scene_count = int(data.get("scene_count") or max(2, min(8, round(duration / 6))))
        return {
            "language": data.get("language") or settings.get("language", "English"),
            "target_duration": duration,
            "tone": data.get("tone") or data.get("style") or settings.get("style", "cinematic"),
            "voice_type": data.get("voice_type") or settings.get("voice", "English female"),
            "purpose": data.get("purpose") or "video",
            "scene_count": max(1, min(scene_count, 12)),
            "uploaded_assets_to_use": data.get("asset_usage") or [asset["original_filename"] for asset in assets],
            "subtitle_language": data.get("subtitle_language") or data.get("language") or settings.get("language", "English"),
            "aspect_ratio": data.get("aspect_ratio") or settings.get("aspect_ratio", "16:9"),
            "style": data.get("style") or settings.get("style", "cinematic"),
            "source": "ollama" if data else "fallback",
        }
