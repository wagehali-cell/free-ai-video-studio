from __future__ import annotations

from typing import Any


class PlanGenerator:
    def generate(self, prompt: str, analysis: dict[str, Any], assets: list[dict[str, Any]], document_context: str = "") -> dict[str, Any]:
        duration = int(analysis["target_duration"])
        count = int(analysis["scene_count"])
        scene_duration = max(2, round(duration / count, 2))
        language = analysis["language"]
        is_arabic = language.lower().startswith("arab")
        title = self._title(prompt, is_arabic)
        assets_by_type = {
            "image": [asset for asset in assets if asset["file_type"] == "image"],
            "video": [asset for asset in assets if asset["file_type"] == "video"],
            "audio": [asset for asset in assets if asset["file_type"] == "audio"],
        }

        scenes = []
        for index in range(count):
            visual_asset = self._pick_visual_asset(index, assets_by_type)
            narration = self._scene_narration(index, count, analysis, prompt, document_context, is_arabic)
            scenes.append(
                {
                    "id": index + 1,
                    "duration": scene_duration if index < count - 1 else max(2, round(duration - scene_duration * (count - 1), 2)),
                    "heading": self._heading(index, count, is_arabic),
                    "narration": narration,
                    "visual_instruction": self._visual_instruction(index, analysis, visual_asset, is_arabic),
                    "subtitle": narration,
                    "text_overlay": self._overlay(index, count, title, is_arabic),
                    "asset": visual_asset,
                }
            )

        return {
            "title": title,
            "duration": duration,
            "aspect_ratio": analysis["aspect_ratio"],
            "language": language,
            "voice_type": analysis["voice_type"],
            "style": analysis["style"],
            "purpose": analysis["purpose"],
            "subtitles": True,
            "background_music_asset": assets_by_type["audio"][0] if assets_by_type["audio"] else None,
            "scenes": scenes,
        }

    def _title(self, prompt: str, is_arabic: bool) -> str:
        if is_arabic:
            return "فيديو إبداعي بالذكاء الاصطناعي"
        words = [word.strip(".,!?") for word in prompt.split()[:7]]
        return " ".join(words).title() or "AI Generated Video"

    def _pick_visual_asset(self, index: int, assets_by_type: dict[str, list[dict[str, Any]]]) -> dict[str, Any] | None:
        visuals = assets_by_type["video"] + assets_by_type["image"]
        return visuals[index % len(visuals)] if visuals else None

    def _scene_narration(self, index: int, count: int, analysis: dict[str, Any], prompt: str, document_context: str, is_arabic: bool) -> str:
        if is_arabic:
            parts = [
                "نبدأ برسالة واضحة تعبر عن الفكرة الأساسية.",
                "نبرز التفاصيل المهمة بأسلوب أنيق ومقنع.",
                "نضيف لمسة بصرية تجعل المحتوى أقرب للجمهور.",
                "نختتم بدعوة مباشرة لاتخاذ الخطوة التالية.",
            ]
            return parts[min(index, len(parts) - 1)]
        if index == 0:
            return f"Introduce the {analysis['purpose']} with a clear, confident opening."
        if index == count - 1:
            return "Close with a memorable call to action and a polished final frame."
        if document_context:
            return "Highlight the most important detail from the uploaded material in a concise way."
        return f"Develop the idea with a {analysis['tone']} tone and visual momentum."

    def _heading(self, index: int, count: int, is_arabic: bool) -> str:
        if is_arabic:
            labels = ["الافتتاح", "الفكرة", "التفاصيل", "الخاتمة"]
        else:
            labels = ["Opening", "Core Idea", "Details", "Final CTA"]
        if index == count - 1:
            return labels[-1]
        return labels[min(index, len(labels) - 2)]

    def _visual_instruction(self, index: int, analysis: dict[str, Any], asset: dict[str, Any] | None, is_arabic: bool) -> str:
        asset_text = f"Use uploaded asset {asset['original_filename']}." if asset else "Use generated gradient background with text-led composition."
        if is_arabic:
            return f"لقطة {analysis['style']} مع حركة كاميرا هادئة. {asset_text}"
        return f"{analysis['style'].title()} shot with slow camera movement. {asset_text}"

    def _overlay(self, index: int, count: int, title: str, is_arabic: bool) -> str:
        if index == 0:
            return title
        if index == count - 1:
            return "ابدأ الآن" if is_arabic else "Start today"
        return "رسالة واضحة" if is_arabic else "Clear message"
