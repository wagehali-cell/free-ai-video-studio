import type { Project, Status, VideoPlan, VideoSettings } from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: init?.body instanceof FormData ? init.headers : { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(detail.detail || "Request failed");
  }
  return response.json();
}

export const api = {
  listProjects: () => request<Project[]>("/projects"),
  createProject: (title: string) => request<Project>("/projects", { method: "POST", body: JSON.stringify({ title }) }),
  getProject: (id: number) => request<Project>(`/projects/${id}`),
  uploadAsset: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Project>(`/projects/${id}/upload`, { method: "POST", body: form });
  },
  analyzePrompt: (id: number, prompt: string, settings: VideoSettings) =>
    request<{ analysis: Record<string, unknown> }>(`/projects/${id}/analyze-prompt`, {
      method: "POST",
      body: JSON.stringify({ prompt, settings }),
    }),
  generatePlan: (id: number, prompt: string, settings: VideoSettings) =>
    request<Project>(`/projects/${id}/generate-plan`, { method: "POST", body: JSON.stringify({ prompt, settings }) }),
  updatePlan: (id: number, plan: VideoPlan) =>
    request<Project>(`/projects/${id}/plan`, { method: "PUT", body: JSON.stringify({ plan }) }),
  render: (id: number) => request<Status>(`/projects/${id}/render`, { method: "POST" }),
  status: (id: number) => request<Status>(`/projects/${id}/status`),
  deleteProject: (id: number) => request<{ ok: boolean }>(`/projects/${id}`, { method: "DELETE" }),
  downloadUrl: (id: number) => `${API_URL}/projects/${id}/download`,
};
