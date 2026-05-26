"use client";

import type { VideoSettings } from "@/lib/types";

const durations = [10, 30, 60];
const ratios: VideoSettings["aspect_ratio"][] = ["16:9", "9:16", "1:1"];
const styles: VideoSettings["style"][] = ["realistic", "cinematic", "educational", "advertisement", "social media"];
const voices: VideoSettings["voice"][] = ["Arabic male", "Arabic female", "English male", "English female"];

export function SettingsPanel({ settings, onChange }: { settings: VideoSettings; onChange: (settings: VideoSettings) => void }) {
  const set = <K extends keyof VideoSettings>(key: K, value: VideoSettings[K]) => onChange({ ...settings, [key]: value });
  const presetDuration = durations.includes(settings.duration) ? settings.duration : "custom";

  return (
    <section className="rounded-lg border border-line bg-panel p-4">
      <h2 className="text-base font-semibold">Video settings</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-slate-300">
          Duration
          <select className="mt-1 w-full rounded-md border border-line bg-panel2 px-3 py-2" value={presetDuration} onChange={(e) => set("duration", e.target.value === "custom" ? 45 : Number(e.target.value))}>
            {durations.map((value) => (
              <option key={value} value={value}>
                {value}s
              </option>
            ))}
            <option value="custom">Custom</option>
          </select>
          {presetDuration === "custom" ? (
            <input className="mt-2 w-full rounded-md border border-line bg-panel2 px-3 py-2" min={5} max={180} type="number" value={settings.duration} onChange={(e) => set("duration", Number(e.target.value))} />
          ) : null}
        </label>
        <label className="text-sm text-slate-300">
          Aspect ratio
          <select className="mt-1 w-full rounded-md border border-line bg-panel2 px-3 py-2" value={settings.aspect_ratio} onChange={(e) => set("aspect_ratio", e.target.value as VideoSettings["aspect_ratio"])}>
            {ratios.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-300">
          Language
          <select className="mt-1 w-full rounded-md border border-line bg-panel2 px-3 py-2" value={settings.language} onChange={(e) => set("language", e.target.value as VideoSettings["language"])}>
            <option>Arabic</option>
            <option>English</option>
          </select>
        </label>
        <label className="text-sm text-slate-300">
          Voice
          <select className="mt-1 w-full rounded-md border border-line bg-panel2 px-3 py-2" value={settings.voice} onChange={(e) => set("voice", e.target.value as VideoSettings["voice"])}>
            {voices.map((voice) => (
              <option key={voice}>{voice}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-300">
          Style
          <select className="mt-1 w-full rounded-md border border-line bg-panel2 px-3 py-2" value={settings.style} onChange={(e) => set("style", e.target.value as VideoSettings["style"])}>
            {styles.map((style) => (
              <option key={style}>{style}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-3 rounded-md border border-line bg-panel2 px-3 py-2 text-sm text-slate-300">
          <input type="checkbox" checked={settings.comfyui_enabled} onChange={(e) => set("comfyui_enabled", e.target.checked)} />
          Use ComfyUI when available
        </label>
      </div>
      {settings.comfyui_enabled ? (
        <label className="mt-4 block text-sm text-slate-300">
          ComfyUI URL
          <input className="mt-1 w-full rounded-md border border-line bg-panel2 px-3 py-2" value={settings.comfyui_url} onChange={(e) => set("comfyui_url", e.target.value)} />
        </label>
      ) : null}
    </section>
  );
}
