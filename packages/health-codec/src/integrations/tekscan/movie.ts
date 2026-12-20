import { validateTekscanMovieOptions } from "./options.js";
import { textFileLines } from "../../files/text-lines.js";
import {
  TekscanError,
  type TekscanMovieInput,
  type TekscanMovieOptions,
  type TekscanMovieConnection,
  type TekscanMovieHeader,
  type TekscanCell,
  type TekscanMovieReading,
} from "./types.js";
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function numeric(v: string, line: number) {
  if (!decimal.test(v)) throw new TekscanError("format", line);
  const n = Number(v);
  if (!Number.isFinite(n)) throw new TekscanError("format", line);
  return n;
}
function frameInteger(v: string, line: number) {
  if (!/^\d+$/.test(v)) throw new TekscanError("format", line);
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n < 0) throw new TekscanError("format", line);
  return n;
}
function cell(raw: string, max: number, line: number): TekscanCell {
  if (raw.length > max) throw new TekscanError("capacity", line);
  const v = raw.trim();
  if (v === "") return raw; // Preserve a blank token, including native spaces.
  if (/^[+-]?\d+$/.test(v)) {
    const n = Number(v);
    if (Number.isSafeInteger(n)) return n;
    return BigInt(v);
  }
  if (decimal.test(v)) return numeric(v, line);
  if (/^[+-]?nan$/i.test(v)) return NaN;
  if (/^[+]?inf(?:inity)?$/i.test(v)) return Infinity;
  if (/^-inf(?:inity)?$/i.test(v)) return -Infinity;
  return raw; // No status interpretation, zero substitution or censoring.
}
/** Independent bounded native MOVIE/ASCII_DATA reader. Import/construction uses
 * no filesystem path, SDK, R or native backend. Setup parses only header metadata;
 * the shared byte reader may fetch one bounded chunk beyond that header.
 * read() retains one matrix plus one frame-header lookahead, not movie history.
 * Supported observed layouts are documented in docs/motion/TEKSCAN.md; .FSX and graph/table
 * exports are separate contracts. Exact host pins do not authenticate a subject. */
export async function openTekscanMovie(
  input: TekscanMovieInput,
  options: TekscanMovieOptions,
): Promise<TekscanMovieConnection> {
  const o = validateTekscanMovieOptions(options),
    pins = o.expected,
    source = o.source,
    maxHeader = o.maxHeaderBytes!,
    maxFrame = o.maxFrameBytes!,
    maxToken = o.maxTokenCodeUnits!,
    maxCells = o.maxCells!,
    maxFrames = o.maxFrames!,
    reader = textFileLines(input, o, TekscanError),
    encoder = new TextEncoder();
  let header: TekscanMovieHeader,
    pending: string | undefined,
    number = 0,
    finished = false,
    busy = false;
  const bytes = (s: string) => encoder.encode(s).length + 1;
  try {
    const rawLines: string[] = [],
      fields: { key: string; value: string }[] = [],
      critical = new Map<string, string>();
    const names = new Set([
      "DATA_TYPE",
      "VERSION",
      "HARDWARE",
      "SENSOR_TYPE",
      "ROWS",
      "COLS",
      "SECONDS_PER_FRAME",
      "START_FRAME",
      "END_FRAME",
      "UNITS",
      "ASCII_DATA",
    ]);
    let size = 0;
    while (true) {
      const line = await reader.next();
      if (line === undefined) throw new TekscanError("format", reader.line);
      size += bytes(line);
      if (size > maxHeader) throw new TekscanError("capacity", reader.line);
      rawLines.push(line);
      const m = /^([A-Z][A-Z0-9_]*)[ \t]+(.*)$/.exec(line);
      if (m) {
        const [, key, value] = m;
        fields.push(Object.freeze({ key, value }));
        if (names.has(key)) {
          if (critical.has(key)) throw new TekscanError("format", reader.line);
          critical.set(key, value);
        }
      }
      if (m?.[1] === "ASCII_DATA") {
        if (m[2] !== "@@") throw new TekscanError("format", reader.line);
        break;
      }
    }
    for (const k of names)
      if (!critical.has(k)) throw new TekscanError("format", reader.line);
    if (
      critical.get("DATA_TYPE") !== "MOVIE" ||
      critical.get("VERSION") !== pins.version ||
      critical.get("HARDWARE") !== pins.hardware ||
      critical.get("SENSOR_TYPE") !== pins.sensorType
    )
      throw new TekscanError("format", reader.line);
    const rows = frameInteger(critical.get("ROWS")!, reader.line),
      columns = frameInteger(critical.get("COLS")!, reader.line),
      startFrame = frameInteger(critical.get("START_FRAME")!, reader.line),
      endFrame = frameInteger(critical.get("END_FRAME")!, reader.line),
      period = numeric(critical.get("SECONDS_PER_FRAME")!, reader.line),
      unit = critical.get("UNITS")!;
    if (
      rows < 1 ||
      columns < 1 ||
      rows > 4096 ||
      columns > 4096 ||
      rows * columns > maxCells ||
      endFrame < startFrame ||
      endFrame - startFrame + 1 > maxFrames
    )
      throw new TekscanError("capacity", reader.line);
    if (period <= 0 || !unit.length || unit.length > 256)
      throw new TekscanError("format", reader.line);
    header = Object.freeze({
      format: "tekscan-movie-ascii",
      version: pins.version,
      hardware: pins.hardware,
      sensorType: pins.sensorType,
      rows,
      columns,
      unit,
      startFrame,
      endFrame,
      secondsPerFrame: period,
      rawLines: Object.freeze(rawLines),
      fields: Object.freeze(fields),
    });
    number = startFrame;
  } catch (e) {
    await reader.close();
    throw e instanceof TekscanError
      ? e
      : new TekscanError("format", reader.line);
  }
  async function nonempty() {
    let size = 0;
    while (true) {
      const s = await reader.next();
      if (s === undefined) return;
      size += bytes(s);
      if (size > maxFrame) throw new TekscanError("capacity", reader.line);
      if (s !== "") return s;
    }
  }
  return Object.freeze({
    source,
    get closed() {
      return reader.closed;
    },
    metadata() {
      return header;
    },
    close: reader.close,
    async read(): Promise<TekscanMovieReading | null> {
      reader.check();
      if (busy) throw new TekscanError("busy", reader.line);
      if (finished) return null;
      busy = true;
      try {
        const rawHeader = pending ?? (await nonempty());
        pending = undefined;
        if (rawHeader === undefined)
          throw new TekscanError("format", reader.line);
        if (bytes(rawHeader) > maxFrame)
          throw new TekscanError("capacity", reader.line);
        const parts = rawHeader.split(",", 1025),
          match = /^Frame (\d+)$/.exec(parts[0]);
        if (parts.length > 1024)
          throw new TekscanError("capacity", reader.line);
        if (!match || frameInteger(match[1], reader.line) !== number)
          throw new TekscanError("format", reader.line);
        const elapsed = parts[1]?.trim(),
          elapsedSeconds = elapsed ? numeric(elapsed, reader.line) : undefined;
        let size = bytes(rawHeader);
        const rawRows: string[] = [],
          cells: TekscanCell[] = [];
        for (let row = 0; row < header.rows; row++) {
          const s = await reader.next();
          if (s === undefined) throw new TekscanError("format", reader.line);
          size += bytes(s);
          if (size > maxFrame) throw new TekscanError("capacity", reader.line);
          const tokens = s.split(",", header.columns + 1);
          if (tokens.length !== header.columns)
            throw new TekscanError("format", reader.line);
          for (const token of tokens)
            cells.push(cell(token, maxToken, reader.line));
          rawRows.push(s);
        }
        const next = await nonempty();
        if (next === "@@") {
          if (number !== header.endFrame)
            throw new TekscanError("format", reader.line);
          let tailBytes = 0;
          while (true) {
            const tail = await reader.next();
            if (tail === undefined) break;
            tailBytes += bytes(tail);
            if (tailBytes > maxHeader)
              throw new TekscanError("capacity", reader.line);
            if (tail !== "") throw new TekscanError("format", reader.line);
          }
          finished = true;
        } else {
          if (
            next === undefined ||
            number === header.endFrame ||
            !/^Frame \d+(?:,|$)/.test(next)
          )
            throw new TekscanError("format", reader.line);
          pending = next;
        }
        const result: TekscanMovieReading = {
          source,
          header,
          frame: Object.freeze({
            number,
            rawHeader,
            headerFields: Object.freeze(parts.slice(1)),
            ...(elapsedSeconds === undefined ? {} : { elapsedSeconds }),
            shape: Object.freeze([header.rows, header.columns]) as readonly [
              number,
              number,
            ],
            cells: Object.freeze(cells),
            rawRows: Object.freeze(rawRows),
          }),
          done: finished,
        };
        number++;
        return result;
      } catch (e) {
        await reader.close();
        throw e instanceof TekscanError
          ? e
          : new TekscanError("format", reader.line);
      } finally {
        busy = false;
      }
    },
  });
}
