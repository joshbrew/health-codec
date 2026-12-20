import assert from 'node:assert/strict';
import { DriveError } from '../lib/google-drive.mjs';

export function sheetsFixture() {
  const books = new Map();
  let loseReply = false;
  const addBook = id => books.set(id, new Map([['Sheet1', { properties: { sheetId: 0, title: 'Sheet1',
    gridProperties: { rowCount: 1000, columnCount: 26 } }, rows: [] }]]));
  const request = async input => {
    const url = new URL(input.url);
    const [, id, route] = /^\/v4\/spreadsheets\/([^/:]+)(.*)$/.exec(url.pathname);
    const book = books.get(id);
    if (!book) throw new DriveError('not-found', 404);
    const body = input.body && JSON.parse(input.body);
    const tabById = sheetId => [...book.values()].find(tab => tab.properties.sheetId === sheetId);
    if (route === ':batchUpdate') {
      for (const item of body.requests) {
        if (item.addSheet) {
          const properties = item.addSheet.properties;
          assert.ok(!book.has(properties.title));
          const sheetId = properties.sheetId ?? Math.max(...[...book.values()].map(tab => tab.properties.sheetId)) + 1;
          book.set(properties.title, { properties: { ...properties, sheetId }, rows: [] });
        } else if (item.appendDimension) {
          const { sheetId, length } = item.appendDimension;
          tabById(sheetId).properties.gridProperties.rowCount += length;
        } else if (item.updateSheetProperties) {
          const { properties } = item.updateSheetProperties;
          Object.assign(tabById(properties.sheetId).properties.gridProperties, properties.gridProperties);
        } else {
          const { start, rows } = item.updateCells;
          const tab = tabById(start.sheetId);
          for (const [index, row] of rows.entries()) tab.rows[start.rowIndex + index] = row.values.map(cell => cell.userEnteredValue.stringValue);
        }
      }
      return { data: {} };
    }
    const column = text => [...text].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0);
    const split = expression => {
      const [, title, firstColumn, firstRow, lastColumn, lastRow] = /^'([^']+)'!([A-Z]+)(\d+):([A-Z]+)(\d+)?$/.exec(expression);
      const tab = book.get(title);
      assert.ok(tab, title);
      return [tab, column(firstColumn), Number(firstRow), column(lastColumn), lastRow && Number(lastRow)];
    };
    if (route === '/values:batchUpdate') {
      assert.equal(body.valueInputOption, 'RAW');
      for (const entry of body.data) {
        const [tab, col, first, endCol, last] = split(entry.range);
        assert.ok(last <= tab.properties.gridProperties.rowCount && endCol <= tab.properties.gridProperties.columnCount);
        for (const [index, row] of entry.values.entries()) {
          const dest = tab.rows[first + index - 1] ??= [];
          for (const [offset, cell] of row.entries()) dest[col + offset - 1] = cell;
        }
      }
    if (loseReply && loseReply(body)) { loseReply = false; throw new DriveError('temporary', 503); }
      return { data: {} };
    }
    if (!route) return { data: { sheets: [...book.values()].map(({ properties }) => ({ properties: structuredClone(properties) })) } };
    const read = expression => {
      const [tab, start, first, end, last] = split(expression);
      const values = Array.from({ length: Math.max(0, Math.min(last ?? Infinity, tab.rows.length) - first + 1) }, (_, index) => {
        const row = tab.rows[first + index - 1] ?? [];
        const cells = Array.from({ length: end - start + 1 }, (_, index) => row[start + index - 1] ?? '');
        while (cells.at(-1) === '') cells.pop();
        return cells;
      });
      while (values.length && !values.at(-1).length) values.pop();
      return { values };
    };
    if (route === '/values:batchGet') return { data: { valueRanges: url.searchParams.getAll('ranges').map(read) } };
    return { data: read(decodeURIComponent(route.slice('/values/'.length))) };
  };
  return { addBook, books, request, loseNextWriteReply(predicate = () => true) { loseReply = predicate; } };
}
