# Free AI Video Studio

A local-first full-stack web app for generating editable video plans and rendering final MP4 videos without paid APIs or subscription services.

The app uses:

- Frontend: Next.js, TypeScript, Tailwind CSS
- Backend: Python FastAPI
- Database: SQLite
- Storage: local `backend/uploads` and `backend/outputs`
- Rendering: MoviePy plus FFmpeg
- Prompt understanding: local Ollama when available, rule-based parser fallback
- Text-to-speech: local Piper or Coqui TTS when available, silent video fallback
- Optional advanced generation hook: ComfyUI server integration point

## Project Structure

```text
frontend/
backend/
  app/
    routes/
    services/
    models/
  uploads/
  outputs/
```

## Run the Backend

From the project root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

If your machine uses `python` instead of `py`, replace `py -m venv .venv` with:

```powershell
python -m venv .venv
```

Backend health check:

```text
http://127.0.0.1:8000/health
```

## Run the Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Then open:

```text
http://localhost:3000
```

The default frontend API URL is `http://127.0.0.1:8000`. To change it, create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

## Install FFmpeg

MoviePy needs FFmpeg to export MP4 files.

Windows options:

```powershell
winget install Gyan.FFmpeg
```

or download a build from:

```text
https://www.gyan.dev/ffmpeg/builds/
```

After installation, confirm:

```powershell
ffmpeg -version
```

## Optional: Install Ollama

Ollama improves prompt analysis but is not required.

1. Install Ollama from `https://ollama.com`.
2. Pull a local model:

```powershell
ollama pull llama3.1
```

Other supported local model names include `qwen2.5`, `mistral`, and `llama`.

If Ollama is not running, the backend automatically uses a rule-based parser and still returns valid JSON.

## Optional: Install Local TTS

The renderer tries local open-source TTS. If no TTS engine is installed, the app renders a silent video with subtitles.

Piper option:

```text
https://github.com/rhasspy/piper
```

Place `.onnx` voice models under `backend/voices/` or another discoverable Piper folder.

Coqui TTS option:

```powershell
pip install TTS
```

The backend checks for a `tts` command and uses it when available.

## Optional: Connect ComfyUI

ComfyUI is optional. The app works without it.

1. Run ComfyUI locally.
2. Confirm the API is reachable:

```text
http://127.0.0.1:8188
```

3. In the app, enable ComfyUI in the project settings.

The included `ComfyUIService` is an integration point. It checks availability and can be extended with your own Wan2.1 or other open-source video workflow JSON. If ComfyUI is disabled or unavailable, MoviePy asset-based rendering is used.

## Workflow

1. Create a project.
2. Upload images, videos, audio, and documents.
3. Write a prompt in Arabic or English.
4. Analyze the prompt or generate a full plan.
5. Edit the generated JSON plan.
6. Render the final MP4.
7. Preview and download the result.
8. Reopen old projects from History.

## Limitations

Fully free local video generation depends on your installed tools and hardware. This app always renders a working asset-based video with MoviePy when FFmpeg is available, but true text-to-video generation requires a local model runner such as ComfyUI with a compatible workflow and enough GPU memory. Local TTS quality also depends on the voice model you install.
