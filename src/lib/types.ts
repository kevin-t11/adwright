export type Brand = {
  id: string;
  name: string;
  description: string;
  website_url: string | null;
  tagline: string | null;
  industry: string | null;
  tone_of_voice: string | null;
  target_audience: string | null;
  value_proposition: string | null;
  key_messaging: string[];
  colors: string[];
  logo_url: string | null;
  created_at: string;
};

export type Asset = {
  id: string;
  type: "image" | "graphic" | "voiceover" | "copy";
  status: "generating" | "ready" | "failed";
  name: string;
  aspect_ratio: string | null;
  versions: number;
  credits_per_version: number;
  output: {
    url: string | null;
    mime_type: string | null;
    width: number | null;
    height: number | null;
    duration_seconds: number | null;
    data: unknown;
  } | null;
  failure_reason?: string;
  created_at: string;
};

export type Upload = {
  id: string;
  type: "image" | "video" | "audio";
  file_name: string;
  url: string;
  size_bytes: number;
  created_at: string;
};

export type ApiKey = {
  id: string;
  name: string;
  prefix: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

export type Credits = {
  credits: number;
  granted: number;
  prices: Record<string, number>;
  recent: { id: string; amount: number; reason: string; created_at: string }[];
};

export type List<T> = { object: "list"; data: T[] };
