/**
 * ExportPanel — controls for exporting all notes as individual files or zip.
 */

import type { FC } from "react";
import type { GenerateStats } from "../types/index.js";

interface ExportPanelProps {
  stats: GenerateStats;
  onExportAll: () => void;
}

const ExportPanel: FC<ExportPanelProps> = ({ stats, onExportAll }) => {
  return (
    <div className="export-panel">
      <div className="export-stats">
        <div className="stat">
          <span className="stat-value">{stats.notesGenerated}</span>
          <span className="stat-label">notes</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.wikilinksCreated}</span>
          <span className="stat-label">wikilinks</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.inputTokens + stats.outputTokens}</span>
          <span className="stat-label">tokens used</span>
        </div>
      </div>

      <button className="btn btn-export" onClick={onExportAll}>
        📦 Export All as .zip
      </button>

      <p className="export-hint">
        Drop the exported files into your Obsidian vault folder.
      </p>
    </div>
  );
};

export default ExportPanel;
