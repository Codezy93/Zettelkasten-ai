/**
 * React hook for exporting notes as files or zip archives.
 */

import { useCallback } from "react";
import { renderNote } from "../lib/markdown.js";
import type { ZettelNote, MOCNote } from "../types/index.js";

/** Trigger a browser download of a text file. */
function downloadFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export interface UseExportReturn {
  exportSingle: (note: ZettelNote | MOCNote) => void;
  exportAll: (notes: ZettelNote[], moc: MOCNote | null) => Promise<void>;
  copyToClipboard: (note: ZettelNote | MOCNote) => Promise<void>;
}

export function useExport(): UseExportReturn {
  const exportSingle = useCallback((note: ZettelNote | MOCNote) => {
    const content = renderNote(note);
    downloadFile(note.filename, content);
  }, []);

  const exportAll = useCallback(
    async (notes: ZettelNote[], moc: MOCNote | null) => {
      // Dynamic import of JSZip to keep bundle small
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      for (const note of notes) {
        zip.file(note.filename, renderNote(note));
      }

      if (moc) {
        zip.file(moc.filename, renderNote(moc));
      }

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "zettelkasten-notes.zip";
      a.click();
      URL.revokeObjectURL(url);
    },
    []
  );

  const copyToClipboard = useCallback(async (note: ZettelNote | MOCNote) => {
    const content = renderNote(note);
    await navigator.clipboard.writeText(content);
  }, []);

  return { exportSingle, exportAll, copyToClipboard };
}
