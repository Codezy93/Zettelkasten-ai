/** Frontmatter metadata for a Zettelkasten note. */
export interface NoteFrontmatter {
  tags: string[];
  created: string;
  aliases?: string[];
}

/** A single atomic Zettelkasten note. */
export interface ZettelNote {
  filename: string;
  title: string;
  content: string;
  frontmatter: NoteFrontmatter;
  wikilinks: string[];
  isAtomic: boolean;
}

/** Map of Content hub note. */
export interface MOCNote {
  filename: string;
  title: string;
  content: string;
  frontmatter: NoteFrontmatter;
  links: string[];
}

/** Options for note generation. */
export interface GenerateOptions {
  maxNotes?: number;
  generateMOC?: boolean;
  tagStyle?: "yaml" | "inline";
  existingTags?: string[];
}

/** Request body for POST /api/generate */
export interface GenerateRequest {
  text: string;
  options?: GenerateOptions;
}

/** Request body for POST /api/refine */
export interface RefineRequest {
  notes: ZettelNote[];
  instruction: string;
}

/** Request body for POST /api/batch */
export interface BatchRequest {
  text: string;
  chunkSize?: number;
  options?: GenerateOptions;
}

/** Generation statistics. */
export interface GenerateStats {
  inputTokens: number;
  outputTokens: number;
  notesGenerated: number;
  wikilinksCreated: number;
}

/** Response from POST /api/generate */
export interface GenerateResponse {
  notes: ZettelNote[];
  moc: MOCNote | null;
  stats: GenerateStats;
}

/** Validation result for a single note. */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/** App-level state for the UI. */
export type AppStatus = "idle" | "generating" | "refining" | "error";
