"use client";

import { useEffect, useState } from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { Project } from "@/lib/types";

export default function HistoryPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState("");

  const refresh = () => api.listProjects().then(setProjects).catch((err) => setError(err.message));

  useEffect(() => {
    refresh();
  }, []);

  return (
    <Shell>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Project history</h1>
          <p className="mt-1 text-slate-400">Previous plans, renders, and downloadable MP4 outputs.</p>
        </div>
        {error ? <span className="text-sm text-rose">{error}</span> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} onDeleted={refresh} />
        ))}
      </div>
    </Shell>
  );
}
