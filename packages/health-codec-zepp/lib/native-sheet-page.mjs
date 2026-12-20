/** Commit a bounded native page. A split retains the previous cursor until the final batch succeeds. */
export async function commitNativeSheetPage(writer, openWriter, windows, checkpoint, splitCheckpoint) {
  let written = 0, rows = 0;
  async function commit(start, end, cursor) {
    try {
      for (const result of await writer.replaceMany(windows.slice(start, end), cursor)) {
        if (!result.unchanged) { written++; rows += result.rows; }
      }
    } catch (error) {
      if (error.code !== 'cloud-sheet-window-limit' || end - start < 2) throw error;
      writer = await openWriter();
      const middle = Math.floor((start + end) / 2);
      await commit(start, middle, splitCheckpoint);
      await commit(middle, end, cursor);
    }
  }
  await commit(0, windows.length, checkpoint);
  return { writer, written, rows };
}
