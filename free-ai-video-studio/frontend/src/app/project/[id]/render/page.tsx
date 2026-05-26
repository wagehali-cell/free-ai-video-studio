"use client";

import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { Project, Status } from "@/lib/types";

export default function RenderProgressPage() {
  const params = useParams<{ id: string }>();
  const projectId = Number(params.id);
  const [project, setProject] = useState<Project | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getProject(projectId).then(setProject).catch((err) => setError(err.message));
  }, [projectId]);

  useEffect(() => {
    const interval = window.setInterval(async () => {
      try {
        const next = await api.status(projectId);
        setStatus(next);
        if (["completed", "failed"].includes(next.status)) {
          window.clearInterval(interval);
          setProject(await api.getProject(projectId));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Status check failed");
      }
    }, 1500);
    return () => window.clearInterval(interval);
  }, [projectId]);

  const progress = status?.progress ?? project?.progress ?? 0;

  return (
    <Shell>
      <Link className="mb-6 inline-flex items-center text-sm text-aqua" href={`/project/${projectId}`}>
        <ArrowLeft className="mr-2" size={16} />
        Back to project
      </Link>
      <section className="mx-auto max-w-3xl rounded-lg border border-line bg-panel p-6 shadow-glow">
        <h1 className="text-2xl font-semibold">Rendering progress</h1>
        <p className="mt-2 text-slate-400">{status?.message || project?.message || "Waiting for renderer..."}</p>
        {error || status?.error ? <p className="mt-4 rounded-md border border-rose/50 bg-rose/10 px-3 py-2 text-sm text-rose">{error || status?.error}</p> : null}
        <div className="mt-6 h-3 rounded-full bg-slate-800">
          <div className="h-3 rounded-full bg-aqua" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-3 flex justify-between text-sm text-slate-300">
          <span>{status?.status || project?.status}</span>
          <span>{progress}%</span>
        </div>
        {project?.output_url ? (
          <a className="mt-6 inline-block rounded-md bg-lime px-4 py-3 font-semibold text-ink" href={api.downloadUrl(project.id)}>
            <Download className="mr-2 inline" size={18} />
            Download MP4
          </a>
        ) : null}
      </section>
    </Shell>
  );
}
