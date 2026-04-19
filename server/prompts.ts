/**
 * Prompt templates for Ollama calls.
 *
 * Local models (llama3.2, mistral, phi3) need much stronger JSON
 * constraints than cloud APIs. Every prompt explicitly shows the
 * exact schema and repeats the JSON-only rule multiple times.
 */

export const SYSTEM_PROMPT = `You are Zettelkasten AI, an expert at decomposing text into atomic, interlinked notes for Obsidian.

ABSOLUTE RULES:
1. Each note covers exactly ONE concept — if it explains two things, split it.
2. Use [[Wikilink-Name]] syntax to link related notes.
3. Only link to notes that exist in your generated set. No dangling links.
4. Rewrite ideas in clear, concise language. Do not copy-paste from input.

CRITICAL OUTPUT RULES:
- You MUST respond with ONLY valid JSON.
- Your response MUST start with { and end with }.
- Do NOT include any text, explanation, or commentary outside the JSON.
- Do NOT wrap JSON in markdown code fences.
- If you include anything other than JSON, the system will crash.`;

export function buildGeneratePrompt(
  text: string,
  options: {
    maxNotes?: number;
    generateMOC?: boolean;
    existingTags?: string[];
  } = {}
): string {
  const maxNotes = options.maxNotes ?? 10;
  const generateMOC = options.generateMOC ?? true;
  const existingTags = options.existingTags ?? [];
  const today = new Date().toISOString().split("T")[0];

  const tagHint =
    existingTags.length > 0
      ? `Reuse these existing tags when applicable: [${existingTags.join(", ")}]\n`
      : "";

  return `Read this text, then decompose it into separate atomic Zettelkasten notes. Each note must cover ONE concept only.

TEXT:
"""
${text}
"""

Now generate ${maxNotes} or fewer atomic notes from the text above.
${tagHint}
Your response MUST be a JSON object with this EXACT structure — no other keys allowed:

{
  "notes": [
    {
      "filename": "Concept-Name.md",
      "title": "Concept Name",
      "content": "# Concept Name\\n\\nExplanation using [[Other-Note]] wikilinks.",
      "frontmatter": { "tags": ["topic"], "created": "${today}" },
      "wikilinks": ["Other-Note"],
      "isAtomic": true
    }
  ],
  "moc": ${generateMOC ? `{ "filename": "MOC-Topic.md", "title": "Topic", "content": "# Topic\\n\\n- [[Concept-Name]]", "frontmatter": { "tags": ["MOC"], "created": "${today}" }, "links": ["Concept-Name"] }` : "null"}
}

RULES:
- The root object MUST have exactly two keys: "notes" (array) and "moc" (object or null)
- Each note MUST have: filename, title, content, frontmatter, wikilinks, isAtomic
- Filenames must be Kebab-Case ending in .md
- Only create [[wikilinks]] to other notes in your generated set
- Do NOT add any keys like "title", "text", "history", or "description" at the root level
- The FIRST character of your response must be { and the root keys must be "notes" and "moc"
- Keep each note's content to 2-3 sentences maximum — be concise
- Use Kebab-Case filenames like Concept-Name.md, NOT underscores`;
}

export function buildRefinePrompt(
  notesJson: string,
  instruction: string
): string {
  return `You previously generated these Zettelkasten notes:

${notesJson}

Apply this change: "${instruction}"

Maintain atomicity, valid wikilinks, and proper frontmatter.
Return the FULL updated set in the EXACT same JSON schema: {"notes": [...], "moc": {...}}
Respond with ONLY JSON. No other text.`;
}

export function buildBatchMergePrompt(
  chunkResults: string,
  totalNotes: number
): string {
  return `Merge these notes from multiple chunks of a long document:

${chunkResults}

TASKS:
1. Merge duplicate/near-duplicate notes into single richer versions.
2. Update all wikilinks to point to merged names.
3. Remove redundant notes.
4. Generate one unified MOC linking all final notes.
5. Keep total under ${totalNotes} notes.

Respond with ONLY JSON: {"notes": [...], "moc": {...}}. No other text.`;
}
