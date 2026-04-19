/**
 * Markdown rendering utilities for note preview and export.
 */

import type { ZettelNote, MOCNote, NoteFrontmatter } from "../types/index.js";

/** Render YAML frontmatter block. */
export function renderFrontmatter(fm: NoteFrontmatter): string {
  const lines: string[] = ["---"];

  if (fm.tags.length > 0) {
    lines.push(`tags: [${fm.tags.join(", ")}]`);
  }

  if (fm.created) {
    lines.push(`created: ${fm.created}`);
  }

  if (fm.aliases && fm.aliases.length > 0) {
    lines.push(`aliases: [${fm.aliases.join(", ")}]`);
  }

  lines.push("---");
  return lines.join("\n");
}

/** Render a complete note as a markdown string (frontmatter + content). */
export function renderNote(note: ZettelNote | MOCNote): string {
  const fm = renderFrontmatter(note.frontmatter);
  return `${fm}\n\n${note.content}`;
}

/** Extract wikilinks from markdown content. */
export function extractWikilinks(content: string): string[] {
  const matches = content.match(/\[\[([^\]]+)\]\]/g);
  if (!matches) return [];
  return [...new Set(matches.map((m) => m.slice(2, -2)))];
}

/** Highlight wikilinks in content for preview rendering. */
export function highlightWikilinks(
  content: string,
  validTargets: Set<string>
): string {
  return content.replace(/\[\[([^\]]+)\]\]/g, (match, target) => {
    const isValid = validTargets.has(target);
    const cls = isValid ? "wikilink valid" : "wikilink broken";
    return `<span class="${cls}">[[${target}]]</span>`;
  });
}

/** Convert a title to a kebab-case filename. */
export function toFilename(title: string): string {
  return (
    title
      .trim()
      .replace(/[^a-zA-Z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-") + ".md"
  );
}
