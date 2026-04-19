/**
 * NoteList — displays all generated notes in a grid.
 */

import { useMemo, type FC } from "react";
import NotePreview from "./NotePreview.js";
import { validateNoteSet } from "../lib/validation.js";
import type { ZettelNote } from "../types/index.js";

interface NoteListProps {
  notes: ZettelNote[];
  onExportSingle: (note: ZettelNote) => void;
  onCopySingle: (note: ZettelNote) => void;
}

const NoteList: FC<NoteListProps> = ({
  notes,
  onExportSingle,
  onCopySingle,
}) => {
  const validTargets = useMemo(
    () => new Set(notes.map((n) => n.filename.replace(/\.md$/, ""))),
    [notes]
  );

  const validationResults = useMemo(() => validateNoteSet(notes), [notes]);

  if (notes.length === 0) return null;

  return (
    <div className="note-list">
      <div className="note-list-header">
        <h2>Generated Notes ({notes.length})</h2>
      </div>

      <div className="note-grid">
        {notes.map((note) => (
          <NotePreview
            key={note.filename}
            note={note}
            validTargets={validTargets}
            validation={validationResults.get(note.filename)}
            onExport={() => onExportSingle(note)}
            onCopy={() => onCopySingle(note)}
          />
        ))}
      </div>
    </div>
  );
};

export default NoteList;
