/**
 * Parse and validate Ollama's JSON response into typed note structures.
 *
 * Local models (llama3.2, mistral) have more output quirks than cloud APIs:
 * - Sometimes wrap JSON in markdown fences despite instructions
 * - Sometimes use slightly different key names
 * - Sometimes include trailing text after the JSON
 * - Sometimes produce empty or malformed fields
 *
 * This parser handles all of these gracefully.
 */

import { z } from "zod";
import type { ZettelNote, MOCNote, GenerateResponse, GenerateStats } from "../src/types/index.js";

// --- Zod schemas ---

const frontmatterSchema = z.object({
  tags: z.array(z.string()).default([]),
  created: z.string().default(new Date().toISOString().split("T")[0]),
  aliases: z.array(z.string()).optional(),
});

const noteSchema = z.object({
  filename: z.string().min(1),
  title: z.string().min(1),
  content: z.string().min(1),
  frontmatter: frontmatterSchema,
  wikilinks: z.array(z.string()).default([]),
  isAtomic: z.boolean().default(true),
});

const mocSchema = z.object({
  filename: z.string().min(1),
  title: z.string().min(1),
  content: z.string().min(1),
  frontmatter: frontmatterSchema,
  links: z.array(z.string()).default([]),
});

const responseSchema = z.object({
  notes: z.array(noteSchema).min(1),
  moc: mocSchema.nullable().default(null),
});

// --- Cleaning ---

/** Aggressively clean model output to extract valid JSON. */
export function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();

  // Remove markdown fences
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  cleaned = cleaned.trim();

  // Find the first { and last } — extract just the JSON object
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  // Remove trailing commas before } or ]
  cleaned = cleaned.replace(/,\s*([\]}])/g, "$1");

  // Fix common local model issues:
  // - Single quotes instead of double quotes in keys
  cleaned = cleaned.replace(/(['"])?(\w+)(['"])?\s*:/g, '"$2":');

  return cleaned;
}

/** Try to extract notes even if the schema doesn't perfectly match. */
function tryAlternativeSchemas(parsed: any): { notes: any[]; moc: any } | null {
  // Model might use different key names
  const noteArrayKeys = ["notes", "note_list", "zettelkasten_notes", "results", "output", "data"];
  const mocKeys = ["moc", "map_of_content", "hub", "index"];

  let notes: any[] | null = null;
  let moc: any = null;

  for (const key of noteArrayKeys) {
    if (Array.isArray(parsed[key]) && parsed[key].length > 0) {
      notes = parsed[key];
      break;
    }
  }

  // If the whole response is an array, treat it as notes
  if (!notes && Array.isArray(parsed) && parsed.length > 0) {
    notes = parsed;
  }

  for (const key of mocKeys) {
    if (parsed[key] && typeof parsed[key] === "object" && !Array.isArray(parsed[key])) {
      moc = parsed[key];
      break;
    }
  }

  if (notes) {
    return { notes, moc: moc ?? null };
  }

  return null;
}

/** Ensure filename ends with .md */
function normalizeFilename(filename: string): string {
  return filename.endsWith(".md") ? filename : filename + ".md";
}

/** Strip .md from wikilinks (Obsidian convention). */
function normalizeWikilink(link: string): string {
  return link.replace(/\.md$/, "");
}

/** Remove wikilinks that point to notes not in the set. */
function validateWikilinks(notes: ZettelNote[]): ZettelNote[] {
  const validTitles = new Set(notes.map((n) => n.filename.replace(/\.md$/, "")));

  return notes.map((note) => ({
    ...note,
    wikilinks: note.wikilinks.filter((link) => validTitles.has(link)),
    content: note.content.replace(/\[\[([^\]]+)\]\]/g, (match, target) => {
      const normalized = normalizeWikilink(target);
      return validTitles.has(normalized) ? `[[${normalized}]]` : normalized;
    }),
  }));
}

/** Fill in missing fields with sensible defaults. */
function normalizeNote(raw: any, index: number): any {
  const today = new Date().toISOString().split("T")[0];
  const title = raw.title || raw.name || `Note-${index + 1}`;
  const filename = raw.filename || raw.file_name || raw.file ||
    title.replace(/[^a-zA-Z0-9\s-]/g, "").replace(/\s+/g, "-") + ".md";

  return {
    filename: normalizeFilename(filename),
    title,
    content: raw.content || raw.body || raw.text || `# ${title}\n\nContent not generated.`,
    frontmatter: {
      tags: Array.isArray(raw.frontmatter?.tags) ? raw.frontmatter.tags :
            Array.isArray(raw.tags) ? raw.tags : [],
      created: raw.frontmatter?.created || raw.created || today,
    },
    wikilinks: Array.isArray(raw.wikilinks) ? raw.wikilinks.map(normalizeWikilink) :
               Array.isArray(raw.links) ? raw.links.map(normalizeWikilink) : [],
    isAtomic: raw.isAtomic ?? raw.is_atomic ?? true,
  };
}

/** Normalize a MOC object. */
function normalizeMoc(raw: any): MOCNote | null {
  if (!raw) return null;
  const today = new Date().toISOString().split("T")[0];
  const title = raw.title || "Generated Notes";

  return {
    filename: normalizeFilename(raw.filename || raw.file_name || `MOC-${title.replace(/\s+/g, "-")}.md`),
    title,
    content: raw.content || raw.body || `# ${title}`,
    frontmatter: {
      tags: Array.isArray(raw.frontmatter?.tags) ? raw.frontmatter.tags :
            Array.isArray(raw.tags) ? raw.tags : ["MOC"],
      created: raw.frontmatter?.created || raw.created || today,
    },
    links: Array.isArray(raw.links) ? raw.links.map(normalizeWikilink) :
           Array.isArray(raw.frontmatter?.links) ? raw.frontmatter.links : [],
  };
}

// --- Main parser ---

export interface ParseResult {
  success: boolean;
  data?: GenerateResponse;
  error?: string;
}

export function parseGenerateResponse(raw: string): ParseResult {
  if (!raw || raw.trim().length === 0) {
    return { success: false, error: "Empty response from model" };
  }

  try {
    const cleaned = cleanJsonResponse(raw);

    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch (jsonErr) {
      return {
        success: false,
        error: `Invalid JSON: ${(jsonErr as Error).message}. Raw start: ${raw.slice(0, 200)}`,
      };
    }

    // Try standard schema first
    let notesRaw: any[] | null = null;
    let mocRaw: any = null;

    if (parsed.notes && Array.isArray(parsed.notes)) {
      notesRaw = parsed.notes;
      mocRaw = parsed.moc ?? null;
    } else {
      // Try alternative schemas
      const alt = tryAlternativeSchemas(parsed);
      if (alt) {
        notesRaw = alt.notes;
        mocRaw = alt.moc;
      }
    }

    if (!notesRaw || notesRaw.length === 0) {
      return {
        success: false,
        error: `No notes found in response. Keys present: ${Object.keys(parsed).join(", ")}. Raw start: ${raw.slice(0, 300)}`,
      };
    }

    // Normalize each note (handle missing/renamed fields)
    let notes: ZettelNote[] = notesRaw.map((n, i) => normalizeNote(n, i));

    // Validate wikilinks
    notes = validateWikilinks(notes);

    // Normalize MOC
    const moc = normalizeMoc(mocRaw);

    // Stats
    const totalWikilinks = notes.reduce((sum, n) => sum + n.wikilinks.length, 0);

    const stats: GenerateStats = {
      inputTokens: 0,
      outputTokens: 0,
      notesGenerated: notes.length,
      wikilinksCreated: totalWikilinks,
    };

    return { success: true, data: { notes, moc, stats } };
  } catch (err) {
    return {
      success: false,
      error: `Parse error: ${(err as Error).message}`,
    };
  }
}
