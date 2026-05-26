from __future__ import annotations

import math
from pathlib import Path
from typing import Any, Callable

from PIL import Image, ImageDraw, ImageFont

from app.services.tts import TTSService


Progress = Callable[[str, int, str], None]


class VideoRenderer:
    def __init__(self) -> None:
        self.tts = TTSService()

    def render(self, project_id: int, plan: dict[str, Any], output_dir: Path, progress: Progress) -> Path:
        try:
            from moviepy.editor import (
                AudioFileClip,
                ColorClip,
                CompositeAudioClip,
                CompositeVideoClip,
                ImageClip,
                VideoFileClip,
                concatenate_videoclips,
            )
            from moviepy.audio.fx.all import audio_loop
            from moviepy.video.fx.all import crop, resize
        except Exception as exc:
            raise RuntimeError("MoviePy and FFmpeg are required for rendering. Install backend requirements and FFmpeg.") from exc

        output_dir.mkdir(parents=True, exist_ok=True)
        width, height = self._resolution(plan.get("aspect_ratio", "16:9"))
        scenes = plan.get("scenes", [])
        clips = []

        progress("preparing_assets", 35, "Preparing visual assets")
        for index, scene in enumerate(scenes):
            duration = float(scene.get("duration") or 4)
            base = self._visual_clip(scene, width, height, duration, ImageClip, ColorClip, VideoFileClip, resize, crop)
            overlay_path = self._make_overlay(project_id, output_dir, scene, width, height)
            overlay = ImageClip(str(overlay_path)).set_duration(duration)
            clip = CompositeVideoClip([base, overlay], size=(width, height)).fadein(0.25).fadeout(0.25)
            clips.append(clip)
            progress("preparing_assets", 35 + math.floor((index + 1) / max(1, len(scenes)) * 20), f"Prepared scene {index + 1}")

        if not clips:
            clips.append(ColorClip((width, height), color=(16, 20, 28)).set_duration(5))

        video = concatenate_videoclips(clips, method="compose")

        progress("generating_voiceover", 62, "Generating local voiceover if TTS is installed")
        narration = " ".join(scene.get("narration", "") for scene in scenes).strip()
        voice_path = self.tts.synthesize(narration, plan.get("voice_type", ""), output_dir / "voiceover.wav") if narration else None
        audio_clips = []
        if voice_path:
            audio_clips.append(AudioFileClip(str(voice_path)).volumex(1.0))

        music_asset = plan.get("background_music_asset")
        if music_asset and music_asset.get("path"):
            try:
                music = audio_loop(AudioFileClip(music_asset["path"]).volumex(0.18), duration=video.duration)
                audio_clips.append(music)
            except Exception:
                pass

        if audio_clips:
            video = video.set_audio(CompositeAudioClip(audio_clips).set_duration(video.duration))

        output_path = output_dir / "final_video.mp4"
        progress("rendering_video", 78, "Rendering MP4 with FFmpeg")
        video.write_videofile(
            str(output_path),
            fps=24,
            codec="libx264",
            audio_codec="aac",
            temp_audiofile=str(output_dir / "temp-audio.m4a"),
            remove_temp=True,
            threads=2,
            logger=None,
        )

        for clip in clips:
            clip.close()
        video.close()
        progress("completed", 100, "Video completed")
        return output_path

    def _resolution(self, aspect_ratio: str) -> tuple[int, int]:
        if aspect_ratio == "9:16":
            return 720, 1280
        if aspect_ratio == "1:1":
            return 1080, 1080
        return 1280, 720

    def _visual_clip(self, scene: dict[str, Any], width: int, height: int, duration: float, ImageClip, ColorClip, VideoFileClip, resize, crop):
        asset = scene.get("asset")
        if asset and asset.get("path"):
            path = Path(asset["path"])
            if asset.get("file_type") == "image" and path.exists():
                clip = ImageClip(str(path)).set_duration(duration)
                clip = resize(clip, height=height if clip.w / clip.h < width / height else None, width=width if clip.w / clip.h >= width / height else None)
                clip = crop(clip, width=width, height=height, x_center=clip.w / 2, y_center=clip.h / 2)
                return clip.resize(lambda t: 1 + 0.035 * (t / max(duration, 0.1))).set_position("center")
            if asset.get("file_type") == "video" and path.exists():
                source = VideoFileClip(str(path))
                clip = source.subclip(0, min(duration, source.duration)).without_audio()
                clip = resize(clip, height=height if clip.w / clip.h < width / height else None, width=width if clip.w / clip.h >= width / height else None)
                return crop(clip, width=width, height=height, x_center=clip.w / 2, y_center=clip.h / 2).set_duration(duration)
        return ColorClip((width, height), color=(16, 22, 34)).set_duration(duration)

    def _make_overlay(self, project_id: int, output_dir: Path, scene: dict[str, Any], width: int, height: int) -> Path:
        image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        font_title = self._font(54 if width >= 1000 else 40)
        font_sub = self._font(34 if width >= 1000 else 28)
        font_small = self._font(26 if width >= 1000 else 22)

        draw.rectangle((0, 0, width, height), fill=(0, 0, 0, 55))
        overlay = str(scene.get("text_overlay", "")).strip()
        subtitle = str(scene.get("subtitle", "")).strip()
        heading = str(scene.get("heading", "")).strip()

        if heading:
            draw.text((60, 48), heading, fill=(148, 232, 255, 255), font=font_small)
        if overlay:
            self._draw_centered(draw, overlay, width, int(height * 0.42), font_title, (255, 255, 255, 255))
        if subtitle:
            lines = self._wrap(subtitle, 45 if width >= 1000 else 28)
            box_h = 42 * len(lines) + 36
            y = height - box_h - 54
            draw.rounded_rectangle((60, y, width - 60, y + box_h), radius=18, fill=(0, 0, 0, 155))
            for i, line in enumerate(lines):
                self._draw_centered(draw, line, width, y + 18 + i * 42, font_sub, (255, 255, 255, 255))

        path = output_dir / f"overlay_{project_id}_{scene.get('id', 0)}.png"
        image.save(path)
        return path

    def _font(self, size: int):
        for candidate in ["arial.ttf", "DejaVuSans.ttf", "NotoNaskhArabic-Regular.ttf"]:
            try:
                return ImageFont.truetype(candidate, size)
            except Exception:
                continue
        return ImageFont.load_default()

    def _wrap(self, text: str, width: int) -> list[str]:
        words = text.split()
        lines: list[str] = []
        current: list[str] = []
        for word in words:
            if sum(len(item) + 1 for item in current) + len(word) > width and current:
                lines.append(" ".join(current))
                current = [word]
            else:
                current.append(word)
        if current:
            lines.append(" ".join(current))
        return lines[:3]

    def _draw_centered(self, draw: ImageDraw.ImageDraw, text: str, width: int, y: int, font, fill: tuple[int, int, int, int]) -> None:
        bbox = draw.textbbox((0, 0), text, font=font)
        draw.text(((width - (bbox[2] - bbox[0])) / 2, y), text, fill=fill, font=font)
