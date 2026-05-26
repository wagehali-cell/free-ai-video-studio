"use client";

import { Upload } from "lucide-react";
import { api } from "@/lib/api";
import type { Asset } from "@/lib/types";

export function UploadDropzone({ projectId, assets, onUploaded }: { projectId: number; assets: Asset[]; onUploaded: () => void }) {
  async function uploadFiles(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      await api.uploadAsset(projectId, file);
    }
    onUploaded();
  }

  return (
    <section className="rounded-lg border border-line bg-panel p-4">
      <h2 className="text-base font-semibold">Assets</h2>
      <label className="mt-4 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-500 bg-panel2 p-6 text-center hover:border-aqua">
        <Upload size={28} className="text-aqua" />
        <span className="mt-3 text-sm font-medium">Upload images, videos, audio, or documents</span>
        <span className="mt-1 text-xs text-slate-400">jpg, png, webp, mp4, mov, mp3, wav, pdf, txt, docx</span>
        <input className="hidden" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.mp3,.wav,.pdf,.txt,.docx" onChange={(e) => uploadFiles(e.target.files)} />
      </label>
      <div className="mt-4 grid gap-2">
        {assets.map((asset) => (
          <div key={asset.id} className="flex items-center justify-between rounded-md bg-ink px-3 py-2 text-sm">
            <span className="truncate">{asset.original_filename}</span>
            <span className="rounded bg-panel2 px-2 py-1 text-xs text-aqua">{asset.file_type}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
