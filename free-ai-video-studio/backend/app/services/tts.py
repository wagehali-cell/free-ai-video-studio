import shutil
import subprocess
from pathlib import Path


class TTSService:
    def synthesize(self, text: str, voice: str, output_path: Path) -> Path | None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        piper = shutil.which("piper")
        if piper:
            model = self._find_piper_model(voice)
            if model:
                try:
                    subprocess.run(
                        [piper, "--model", str(model), "--output_file", str(output_path)],
                        input=text,
                        text=True,
                        check=True,
                        timeout=90,
                    )
                    return output_path if output_path.exists() else None
                except Exception:
                    return None

        coqui = shutil.which("tts")
        if coqui:
            try:
                subprocess.run(
                    [coqui, "--text", text, "--out_path", str(output_path)],
                    check=True,
                    timeout=120,
                )
                return output_path if output_path.exists() else None
            except Exception:
                return None
        return None

    def _find_piper_model(self, voice: str) -> Path | None:
        candidates = list(Path.cwd().glob("voices/**/*.onnx")) + list(Path.home().glob("piper*/**/*.onnx"))
        if not candidates:
            return None
        lowered = voice.lower()
        if "arabic" in lowered:
            arabic = [path for path in candidates if "ar" in path.name.lower() or "arab" in path.name.lower()]
            if arabic:
                return arabic[0]
        return candidates[0]
