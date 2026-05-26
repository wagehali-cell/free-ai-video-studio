"use client";

import Link from "next/link";
import { Download, Film, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Project } from "@/lib/types";

export function ProjectCard({ project, onDeleted }: { project: Project; onDeleted?: () => void }) {
  return (
    <article className="rounded-lg border border-line bg-panel p-4 shadow-glow">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">{project.title}</h3>
          <p className="mt-1 text-sm text-slate-400">{new Date(project.updated_at).toLocaleString()}</p>
        </div>
        <span className="rounded-md bg-panel2 px-2 py-1 text-xs text-aqua">{project.status}</span>
      </div>
      <div className="mt-4 h-2 rounded-full bg-slate-800">
        <div className="h-2 rounded-full bg-aqua" style={{ width: `${project.progress}%` }} />
      </div>
      <p className="mt-3 line-clamp-2 min-h-10 text-sm text-slate-300">{project.prompt || project.message || "No prompt yet"}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/project/${project.id}`} className="rounded-md bg-aqua px-3 py-2 text-sm font-semibold text-ink">
          <Film className="mr-2 inline" size={16} />
          Open
        </Link>
        {project.output_url ? (
          <a className="rounded-md border border-line px-3 py-2 text-sm text-slate-100" href={api.downloadUrl(project.id)}>
            <Download className="mr-2 inline" size={16} />
            MP4
          </a>
        ) : null}
        {onDeleted ? (
          <button
            className="rounded-md border border-line px-3 py-2 text-sm text-rose"
            onClick={async () => {
              await api.deleteProject(project.id);
              onDeleted();
            }}
          >
            <Trash2 className="mr-2 inline" size={16} />
            Delete
          </button>
        ) : null}
      </div>
    </article>
  );
}
