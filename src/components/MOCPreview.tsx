/**
 * MOCPreview — renders the Map of Content hub note.
 */

import { useMemo, type FC } from "react";
import type { MOCNote } from "../types/index.js";
import { renderFrontmatter, highlightWikilinks } from "../lib/markdown.js";

interface MOCPreviewProps {
  moc: MOCNote;
  validTargets: Set<string>;
  onExport: () => void;
  onCopy: () => void;
}

const MOCPreview: FC<MOCPreviewProps> = ({
  moc,
  validTargets,
  onExport,
  onCopy,
}) => {
  const frontmatterStr = useMemo(
    () => renderFrontmatter(moc.frontmatter),
    [moc.frontmatter]
  );

  const highlightedContent = useMemo(
    () => highlightWikilinks(moc.content, validTargets),
    [moc.content, validTargets]
  );

  return (
    <div className="moc-preview">
      <div className="note-header">
        <div className="note-filename">
          <span className="file-icon">🗺️</span>
          {moc.filename}
          <span className="moc-badge">MOC</span>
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

      <div className="moc-stats">
        Links to {moc.links.length} notes
      </div>
    </div>
  );
};

export default MOCPreview;
