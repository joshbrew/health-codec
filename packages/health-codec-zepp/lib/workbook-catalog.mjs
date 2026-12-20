import { DriveError } from './google-drive.mjs';

export const workbookCatalogTitle = 'Health Codec archive';
const header = ['spreadsheetId', 'fromTimeMs', 'toTimeMs', 'part', 'datasetId'];
const maxTime = 253402300800000;
export function parseWorkbookCatalog(rows, root) {
  if (!header.every((name, i) => rows[0]?.[i] === name) || !rows.slice(1).length || rows.length > 257) throw new DriveError('invalid-workbook-catalog');
  const parts = rows.slice(1).map((row, index) => {
    const [id, fromTimeMs, toTimeMs, part, datasetId] = row;
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(id) || ![fromTimeMs, toTimeMs].every(Number.isSafeInteger) || fromTimeMs < 0 || toTimeMs <= fromTimeMs || toTimeMs > maxTime ||
        part !== index || typeof datasetId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(datasetId) || row.slice(5).some(value => value !== '')) throw new DriveError('invalid-workbook-catalog');
    return { id, fromTimeMs, toTimeMs, part, datasetId };
  });
  if (parts[0].id !== root || new Set(parts.map(part => part.id)).size !== parts.length || parts.some(part => part.datasetId !== parts[0].datasetId)) throw new DriveError('invalid-workbook-catalog');
  return parts;
}
