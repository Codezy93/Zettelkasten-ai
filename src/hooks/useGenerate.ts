/**
 * React hook for note generation API calls.
 */

import { useState, useCallback } from "react";
import { generateNotes, refineNotes } from "../lib/api.js";
import type {
  GenerateResponse,
  GenerateOptions,
  ZettelNote,
  AppStatus,
} from "../types/index.js";

export interface UseGenerateReturn {
  result: GenerateResponse | null;
  status: AppStatus;
  error: string | null;
  generate: (text: string, options?: GenerateOptions) => Promise<void>;
  refine: (notes: ZettelNote[], instruction: string) => Promise<void>;
  clear: () => void;
}

export function useGenerate(): UseGenerateReturn {
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [status, setStatus] = useState<AppStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(
    async (text: string, options?: GenerateOptions) => {
      setStatus("generating");
      setError(null);

      try {
        const data = await generateNotes(text, options);
        setResult(data);
        setStatus("idle");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Generation failed";
        setError(msg);
        setStatus("error");
      }
    },
    []
  );

  const refine = useCallback(
    async (notes: ZettelNote[], instruction: string) => {
      setStatus("refining");
      setError(null);

      try {
        const data = await refineNotes(notes, instruction);
        setResult(data);
        setStatus("idle");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Refinement failed";
        setError(msg);
        setStatus("error");
      }
    },
    []
  );

  const clear = useCallback(() => {
    setResult(null);
    setStatus("idle");
    setError(null);
  }, []);

  return { result, status, error, generate, refine, clear };
}
