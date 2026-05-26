"use client";

import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { Project } from "@/lib/types";

export default function PreviewPage() {
  const params = useParams<{ id: string }>();
  const projectId = Number(params.id);
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getProject(projectId).then(setProject).catch((err) => setError(err.message));
  }, [projectId]);

  return (
    <Shell>
      <Link className="mb-6 inline-flex items-center text-sm text-aqua" href={`/project/${projectId}`}>
        <ArrowLeft className="mr-2" size={16} />
        Back to project
      </Link>
      <section className="rounded-lg border border-line bg-panel p-6 shadow-glow">
        <h1 className="text-2xl font-semibold">Video preview</h1>
        {error ? <p className="mt-4 rounded-md border border-rose/50 bg-rose/10 px-3 py-2 text-sm text-rose">{error}</p> : null}
        {project?.output_url ? (
          <>
            <video className="mt-6 aspect-video w-full rounded-md bg-black" src={api.downloadUrl(project.id)} controls />
            <a className="mt-6 inline-block rounded-md bg-lime px-4 py-3 font-semibold text-ink" href={api.downloadUrl(project.id)}>
              <Download className="mr-2 inline" size={18} />
              Download MP4
            </a>
          </>
        ) : (
          <p className="mt-4 text-slate-400">No rendered MP4 yet.</p>
        )}
      </section>
    </Shell>
  );
}
