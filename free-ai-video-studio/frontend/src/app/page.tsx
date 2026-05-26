"use client";

import Link from "next/link";
import { ArrowRight, Film, Gauge, Sparkles, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { Project } from "@/lib/types";

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState("");
  const features: Array<{ title: string; copy: string; Icon: LucideIcon }> = [
    { title: "Prompt to plan", copy: "Ollama when available, rule-based parser when it is not.", Icon: Sparkles },
    { title: "Asset rendering", copy: "Images, clips, subtitles, overlays, music, and optional voiceover.", Icon: Film },
    { title: "Progress tracking", copy: "Status updates from analysis through final MP4 output.", Icon: Gauge },
  ];

  useEffect(() => {
    api.listProjects().then(setProjects).catch((err) => setError(err.message));
  }, []);

  return (
    <Shell>
      <section className="grid gap-6 lg:grid-cols-[1.05fr_.95fr]">
        <div className="rounded-lg border border-line bg-panel p-6 shadow-glow">
          <div className="flex items-center gap-3 text-aqua">
            <Sparkles size={20} />
            <span className="text-sm font-semibold">Local-first AI video workflow</span>
          </div>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight text-white sm:text-5xl">Create editable video plans, render MP4s, and keep everything on your machine.</h1>
          <p className="mt-4 max-w-2xl text-slate-300">Upload media, write a prompt in Arabic or English, review the structured plan, then render with MoviePy and FFmpeg. Ollama, Piper, Coqui TTS, and ComfyUI are optional local upgrades.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/create" className="rounded-md bg-lime px-4 py-3 font-semibold text-ink hover:bg-aqua">
              New project
              <ArrowRight className="ml-2 inline" size={18} />
            </Link>
            <Link href="/history" className="rounded-md border border-line px-4 py-3 font-semibold text-slate-100 hover:border-aqua">
              View history
            </Link>
          </div>
        </div>
        <div className="grid gap-4">
          {features.map(({ title, copy, Icon }) => (
            <div key={title} className="rounded-lg border border-line bg-panel p-5">
              <Icon className="text-aqua" size={22} />
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-slate-400">{copy}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Recent projects</h2>
          {error ? <span className="text-sm text-rose">{error}</span> : null}
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.slice(0, 6).map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>
    </Shell>
  );
}
