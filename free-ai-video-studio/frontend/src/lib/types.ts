export type Asset = {
  id: number;
  filename: string;
  original_filename: string;
  content_type: string;
  file_type: "image" | "video" | "audio" | "document";
};

export type VideoSettings = {
  duration: number;
  aspect_ratio: "16:9" | "9:16" | "1:1";
  language: "Arabic" | "English";
  voice: "Arabic male" | "Arabic female" | "English male" | "English female";
  style: "realistic" | "cinematic" | "educational" | "advertisement" | "social media";
  comfyui_enabled: boolean;
  comfyui_url: string;
};

export type VideoPlan = {
  title: string;
  duration: number;
  aspect_ratio: string;
  language: string;
  voice_type: string;
  style: string;
  purpose: string;
  subtitles: boolean;
  background_music_asset?: Record<string, unknown> | null;
  scenes: Array<{
    id: number;
    duration: number;
    heading: string;
    narration: string;
    visual_instruction: string;
    subtitle: string;
    text_overlay: string;
    asset?: Record<string, unknown> | null;
  }>;
};

export type Project = {
  id: number;
  title: string;
  prompt: string;
  status: string;
  progress: number;
  message: string;
  settings: Partial<VideoSettings>;
  plan: VideoPlan | null;
  output_url: string | null;
  error: string;
  created_at: string;
  updated_at: string;
  assets: Asset[];
};

export type Status = {
  status: string;
  progress: number;
  message: string;
  output_url?: string | null;
  error: string;
};
