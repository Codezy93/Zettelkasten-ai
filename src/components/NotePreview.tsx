/**
 * NotePreview — renders a single atomic note with highlighted wikilinks,
 * frontmatter display, and validation status.
 */

import { useMemo, type FC } from "react";
import type { ZettelNote, ValidationResult } from "../types/index.js";
import { renderFrontmatter, highlightWikilinks } from "../lib/markdown.js";

interface NotePreviewProps {
  note: ZettelNote;
  validTargets: Set<string>;
  validation?: ValidationResult;
  onExport: () => void;
  onCopy: () => void;
}

const NotePreview: FC<NotePreviewProps> = ({
  note,
  validTargets,
  validation,
  onExport,
  onCopy,
}) => {
  const frontmatterStr = useMemo(
    () => renderFrontmatter(note.frontmatter),
    [note.frontmatter]
  );

  const highlightedContent = useMemo(
    () => highlightWikilinks(note.content, validTargets),
    [note.content, validTargets]
  );

  const hasErrors = validation && !validation.valid;
  const hasWarnings = validation && validation.warnings.length > 0;

  return (
    <div className={`note-preview ${hasErrors ? "has-errors" : ""}`}>
      <div className="note-header">
        <div className="note-filename">
          <span className="file-icon">📄</span>
          {note.filename}
        </div>
        <div className="note-actions">
          <button className="btn-icon" onClick={onCopy} title="Copy to clipboard">
            📋
          </button>
          <button className="btn-icon" onClick={onExport} title="Download .md">
            💾
          </button>
        </div>
      </div>

      <div className="note-frontmatter">
        <pre>{frontmatterStr}</pre>
      </div>

      <div
        className="note-content"
        dangerouslySetInnerHTML={{ __html: highlightedContent }}
      />

      {note.wikilinks.length > 0 && (
        <div className="note-links">
          <span className="links-label">Links:</span>
          {note.wikilinks.map((link) => (
            <span
              key={link}
              className={`link-tag ${validTargets.has(link) ? "valid" : "broken"}`}
            >
              [[{link}]]
            </span>
          ))}
        </div>
      )}

      {note.frontmatter.tags.length > 0 && (
        <div className="note-tags">
          {note.frontmatter.tags.map((tag) => (
            <span key={tag} className="tag">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {(hasErrors || hasWarnings) && (
        <div className="note-validation">
          {validation?.errors.map((err, i) => (
            <div key={`e-${i}`} className="validation-error">
              ❌ {err}
            </div>
          ))}
          {validation?.warnings.map((warn, i) => (
            <div key={`w-${i}`} className="validation-warning">
              ⚠️ {warn}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotePreview;
