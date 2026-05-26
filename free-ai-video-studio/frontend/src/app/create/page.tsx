"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/api";

export default function CreateProjectPage() {
  const router = useRouter();
  const [title, setTitle] = useState("Eid promotional video");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    try {
      setBusy(true);
      setError("");
      const project = await api.createProject(title);
      router.push(`/project/${project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create project");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <div className="mx-auto max-w-2xl rounded-lg border border-line bg-panel p-6 shadow-glow">
        <h1 className="text-2xl font-semibold">Create project</h1>
        <p className="mt-2 text-slate-400">Start with a project name, then upload assets and generate the editable plan.</p>
        <label className="mt-6 block text-sm text-slate-300">
          Project title
          <input className="mt-2 w-full rounded-md border border-line bg-panel2 px-3 py-3 text-white" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        {error ? <p className="mt-4 rounded-md border border-rose/50 bg-rose/10 px-3 py-2 text-sm text-rose">{error}</p> : null}
        <button className="mt-6 rounded-md bg-lime px-4 py-3 font-semibold text-ink disabled:opacity-60" disabled={busy} onClick={create}>
          {busy ? "Creating..." : "Create and continue"}
        </button>
      </div>
    </Shell>
  );
}
