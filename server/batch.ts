/**
 * Batch processing: split long documents, generate per-chunk, merge via Ollama.
 */

import { ollamaGenerate } from "./ollama.js";
import {
  SYSTEM_PROMPT,
  buildGeneratePrompt,
  buildBatchMergePrompt,
} from "./prompts.js";
import { parseGenerateResponse } from "./parser.js";
import type {
  GenerateOptions,
  GenerateResponse,
  ZettelNote,
  MOCNote,
} from "../src/types/index.js";

const DEFAULT_CHUNK_SIZE = 2000;

/** Split text into overlapping chunks at paragraph boundaries. */
export function splitIntoChunks(
  text: string,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
  overlap: number = 200
): string[] {
  const paragraphs = text.split(/\n\n+/);
  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    if (current.length + para.length > chunkSize && current.length > 0) {
      chunks.push(current.trim());
      const lastParaStart = current.lastIndexOf("\n\n");
      current =
        lastParaStart > 0
          ? current.slice(lastParaStart).trim() + "\n\n" + para
          : para;
    } else {
      current += (current ? "\n\n" : "") + para;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

/** Build a simple MOC from a list of notes. */
function buildSimpleMOC(notes: ZettelNote[]): MOCNote {
  const links = notes.map((n) => n.filename.replace(/\.md$/, ""));
  const linksMarkdown = links.map((l) => `- [[${l}]]`).join("\n");
  const today = new Date().toISOString().split("T")[0];

  return {
    filename: "MOC-Generated-Notes.md",
    title: "Generated Notes",
    content: `# Generated Notes\n\n${linksMarkdown}`,
    frontmatter: { tags: ["MOC"], created: today },
    links,
  };
}

/** Process a long document in chunks and merge results. */
export async function processBatch(
  ollamaBaseUrl: string,
  text: string,
  model: string,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
  options: GenerateOptions = {}
): Promise<GenerateResponse> {
  const chunks = splitIntoChunks(text, chunkSize);
  const maxNotesPerChunk = Math.ceil((options.maxNotes ?? 30) / chunks.length);

  const chunkResults: ZettelNote[][] = [];

  for (const chunk of chunks) {
    const prompt = buildGeneratePrompt(chunk, {
      ...options,
      maxNotes: maxNotesPerChunk,
      generateMOC: false,
    });

    const response = await ollamaGenerate(ollamaBaseUrl, {
      model,
      prompt,
      system: SYSTEM_PROMPT,
    });

    const parsed = parseGenerateResponse(response.text);
    if (parsed.success && parsed.data) {
      chunkResults.push(parsed.data.notes);
    }
  }

  // Single chunk — return directly with MOC
  if (chunkResults.length <= 1) {
    const notes = chunkResults[0] ?? [];
    return {
      notes,
      moc: options.generateMOC !== false ? buildSimpleMOC(notes) : null,
      stats: {
        inputTokens: 0,
        outputTokens: 0,
        notesGenerated: notes.length,
        wikilinksCreated: notes.reduce((s, n) => s + n.wikilinks.length, 0),
      },
    };
  }

  // Multiple chunks — merge via Ollama
  const chunkResultsJson = chunkResults
    .map((notes, i) => `--- Chunk ${i + 1} ---\n${JSON.stringify(notes, null, 2)}`)
    .join("\n\n");

  const mergePrompt = buildBatchMergePrompt(chunkResultsJson, options.maxNotes ?? 30);

  const mergeResponse = await ollamaGenerate(ollamaBaseUrl, {
    model,
    prompt: mergePrompt,
    system: SYSTEM_PROMPT,
  });

  const merged = parseGenerateResponse(mergeResponse.text);

  if (merged.success && merged.data) {
    return merged.data;
  }

  // Fallback: concatenate without merging
  const allNotes = chunkResults.flat();
  return {
    notes: allNotes,
    moc: buildSimpleMOC(allNotes),
    stats: {
      inputTokens: 0,
      outputTokens: 0,
      notesGenerated: allNotes.length,
      wikilinksCreated: allNotes.reduce((s, n) => s + n.wikilinks.length, 0),
    },
  };
}
