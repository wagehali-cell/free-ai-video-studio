"use client";

import { Download, Play, WandSparkles } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PlanEditor } from "@/components/PlanEditor";
import { SettingsPanel } from "@/components/SettingsPanel";
import { Shell } from "@/components/Shell";
import { UploadDropzone } from "@/components/UploadDropzone";
import { api } from "@/lib/api";
import type { Project, Status, VideoPlan, VideoSettings } from "@/lib/types";

const defaultSettings: VideoSettings = {
  duration: 30,
  aspect_ratio: "16:9",
  language: "Arabic",
  voice: "Arabic male",
  style: "advertisement",
  comfyui_enabled: false,
  comfyui_url: "http://127.0.0.1:8188",
};

export default function ProjectPage() {
  const params = useParams<{ id: string }>();
  const projectId = Number(params.id);
  const [project, setProject] = useState<Project | null>(null);
  const [settings, setSettings] = useState<VideoSettings>(defaultSettings);
  const [prompt, setPrompt] = useState("Create a 30-second Arabic promotional video for Eid Al-Adha using the uploaded logo. Make it formal, with Arabic male voiceover, subtitles, and office background style.");
  const [analysis, setAnalysis] = useState<Record<string, unknown> | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const refresh = useCallback(async () => {
    const fresh = await api.getProject(projectId);
    setProject(fresh);
    if (fresh.prompt) setPrompt(fresh.prompt);
    setSettings({ ...defaultSettings, ...fresh.settings });
  }, [projectId]);

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, [refresh]);

  useEffect(() => {
    if (!project || !["queued", "creating_script", "preparing_assets", "generating_voiceover", "rendering_video"].includes(project.status)) return;
    const interval = window.setInterval(async () => {
      const next = await api.status(project.id);
      setStatus(next);
      if (["completed", "failed"].includes(next.status)) {
        window.clearInterval(interval);
        await refresh();
      }
    }, 1500);
    return () => window.clearInterval(interval);
  }, [project, refresh]);

  const downloadUrl = useMemo(() => (project?.output_url ? api.downloadUrl(project.id) : ""), [project]);

  async function run<T>(label: string, fn: () => Promise<T>) {
    try {
      setBusy(label);
      setError("");
      return await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy("");
    }
  }

  if (!project) {
    return (
      <Shell>
        <p className="text-slate-300">Loading project...</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-semibold">{project.title}</h1>
          <p className="mt-1 text-slate-400">{project.message || "Upload assets, write a prompt, generate a plan, then render."}</p>
        </div>
        <div className="min-w-64">
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-slate-300">{status?.message || project.message || project.status}</span>
            <span className="text-aqua">{status?.progress ?? project.progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800">
            <div className="h-2 rounded-full bg-aqua" style={{ width: `${status?.progress ?? project.progress}%` }} />
          </div>
        </div>
      </div>
      {error || project.error ? <p className="mb-4 rounded-md border border-rose/50 bg-rose/10 px-3 py-2 text-sm text-rose">{error || project.error}</p> : null}
      <div className="grid gap-6 xl:grid-cols-[.95fr_1.05fr]">
        <div className="grid gap-6">
          <UploadDropzone projectId={project.id} assets={project.assets} onUploaded={() => refresh()} />
          <SettingsPanel settings={settings} onChange={setSettings} />
          <section className="rounded-lg border border-line bg-panel p-4">
            <h2 className="text-base font-semibold">Prompt</h2>
            <textarea className="mt-4 h-44 w-full rounded-md border border-line bg-ink p-4 text-sm leading-6 text-slate-100" dir="auto" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-slate-100 hover:border-aqua disabled:opacity-60"
                disabled={Boolean(busy)}
                onClick={() => run("analyze", async () => setAnalysis((await api.analyzePrompt(project.id, prompt, settings)).analysis))}
              >
                <WandSparkles className="mr-2 inline" size={16} />
                {busy === "analyze" ? "Analyzing..." : "Analyze"}
              </button>
              <button
                className="rounded-md bg-aqua px-3 py-2 text-sm font-semibold text-ink disabled:opacity-60"
                disabled={Boolean(busy)}
                onClick={() => run("plan", async () => setProject(await api.generatePlan(project.id, prompt, settings)))}
              >
                {busy === "plan" ? "Creating..." : "Generate plan"}
              </button>
            </div>
            {analysis ? <pre className="scrollbar-thin mt-4 max-h-64 overflow-auto rounded-md bg-ink p-3 text-xs text-slate-200">{JSON.stringify(analysis, null, 2)}</pre> : null}
          </section>
          <section className="rounded-lg border border-line bg-panel p-4">
            <h2 className="text-base font-semibold">Preview and download</h2>
            {downloadUrl ? (
              <>
                <video className="mt-4 aspect-video w-full rounded-md bg-black" src={downloadUrl} controls />
                <div className="mt-4 flex flex-wrap gap-2">
                  <a className="inline-block rounded-md bg-lime px-4 py-3 font-semibold text-ink" href={downloadUrl}>
                    <Download className="mr-2 inline" size={18} />
                    Download MP4
                  </a>
                  <Link className="inline-block rounded-md border border-line px-4 py-3 font-semibold text-slate-100" href={`/project/${project.id}/preview`}>
                    Preview page
                  </Link>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-400">Rendered video will appear here.</p>
            )}
          </section>
        </div>
        <div className="grid gap-6">
          {project.plan ? (
            <>
              <PlanEditor
                plan={project.plan}
                onSave={async (plan: VideoPlan) => {
                  setProject(await api.updatePlan(project.id, plan));
                }}
              />
              <button
                className="rounded-md bg-lime px-4 py-3 font-semibold text-ink disabled:opacity-60"
                disabled={Boolean(busy)}
                onClick={() =>
                  run("render", async () => {
                    const next = await api.render(project.id);
                    setStatus(next);
                    setProject({ ...project, status: next.status, progress: next.progress, message: next.message });
                  })
                }
              >
                <Play className="mr-2 inline" size={18} />
                {busy === "render" ? "Queueing..." : "Render final video"}
              </button>
              <Link className="rounded-md border border-line px-4 py-3 text-center font-semibold text-slate-100" href={`/project/${project.id}/render`}>
                Open rendering progress
              </Link>
            </>
          ) : (
            <section className="rounded-lg border border-line bg-panel p-6 text-slate-300">
              Generate a plan to edit scenes, narration, subtitles, and asset usage.
            </section>
          )}
        </div>
      </div>
    </Shell>
  );
}
