/**
 * API client — all fetch calls to the Express backend.
 */

import type {
  GenerateResponse,
  GenerateOptions,
  ZettelNote,
} from "../types/index.js";

const API_BASE = import.meta.env.VITE_API_URL ?? "";

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `Request failed: ${res.status}`);
  }

  return res.json();
}

export async function generateNotes(
  text: string,
  options?: GenerateOptions
): Promise<GenerateResponse> {
  return post<GenerateResponse>("/api/generate", { text, options });
}

export async function refineNotes(
  notes: ZettelNote[],
  instruction: string
): Promise<GenerateResponse> {
  return post<GenerateResponse>("/api/refine", { notes, instruction });
}

export async function batchGenerate(
  text: string,
  chunkSize?: number,
  options?: GenerateOptions
): Promise<GenerateResponse> {
  return post<GenerateResponse>("/api/batch", { text, chunkSize, options });
}

export async function checkHealth(): Promise<{
  status: string;
  model: string;
}> {
  const res = await fetch(`${API_BASE}/api/health`);
  return res.json();
}
