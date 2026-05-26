"use client";

import { Save } from "lucide-react";
import { useMemo, useState } from "react";
import type { VideoPlan } from "@/lib/types";

export function PlanEditor({ plan, onSave }: { plan: VideoPlan; onSave: (plan: VideoPlan) => Promise<void> }) {
  const [text, setText] = useState(() => JSON.stringify(plan, null, 2));
  const [error, setError] = useState("");
  const sceneCount = useMemo(() => {
    try {
      return (JSON.parse(text).scenes || []).length;
    } catch {
      return plan.scenes.length;
    }
  }, [text, plan.scenes.length]);

  return (
    <section className="rounded-lg border border-line bg-panel p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Generated plan</h2>
          <p className="mt-1 text-xs text-slate-400">{sceneCount} scenes. Edit JSON before rendering.</p>
        </div>
        <button
          className="rounded-md bg-lime px-3 py-2 text-sm font-semibold text-ink"
          onClick={async () => {
            try {
              setError("");
              await onSave(JSON.parse(text));
            } catch (err) {
              setError(err instanceof Error ? err.message : "Invalid JSON");
            }
          }}
        >
          <Save className="mr-2 inline" size={16} />
          Save
        </button>
      </div>
      {error ? <p className="mt-3 rounded-md border border-rose/50 bg-rose/10 px-3 py-2 text-sm text-rose">{error}</p> : null}
      <textarea className="scrollbar-thin mt-4 h-[520px] w-full rounded-md border border-line bg-ink p-4 font-mono text-xs leading-5 text-slate-100" dir="auto" value={text} onChange={(e) => setText(e.target.value)} />
    </section>
  );
}
