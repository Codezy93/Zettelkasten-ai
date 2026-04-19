/**
 * Ollama client — handles all communication with the local Ollama server.
 * Supports JSON-constrained output for reliable structured responses.
 */

export interface OllamaGenerateParams {
  model: string;
  prompt: string;
  system: string;
  temperature?: number;
  maxTokens?: number;
}

export interface OllamaResponse {
  text: string;
  totalDuration?: number;
  evalCount?: number;
}

export async function ollamaGenerate(
  baseUrl: string,
  params: OllamaGenerateParams
): Promise<OllamaResponse> {
  const res = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: params.model,
      prompt: params.prompt,
      system: params.system,
      stream: false,
      format: "json",
      options: {
        temperature: params.temperature ?? 0.3,
        num_predict: params.maxTokens ?? 8192,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Ollama error (${res.status}): ${errText}`);
  }

  const data = await res.json();

  return {
    text: data.response ?? "",
    totalDuration: data.total_duration,
    evalCount: data.eval_count,
  };
}

export async function checkOllamaConnection(baseUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}
