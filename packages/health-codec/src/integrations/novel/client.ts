import { createSource } from "../../core/index.js";
import { textFileLines } from "../../files/text-lines.js";
import {
  NovelError,
  type NovelInput,
  type NovelProfile,
  type NovelOptions,
  type NovelHeader,
  type NovelConnection,
  type NovelReading,
} from "./types.js";
import {
  novelBound,
  loadsolColumns,
  parseNovelHeader,
  novelRows,
} from "./codec.js";
/** Independent bounded ASCII export reader. Never opens or modifies a physical device. */
export async function openNovelAscii<const P extends NovelProfile>(
  profile: P,
  input: NovelInput,
  options: NovelOptions<P>,
): Promise<NovelConnection<P>> {
  if (!["pedar-asc-99", "loadsol-ios-ascii"].includes(profile))
    throw new NovelError("input");
  const o = { ...options },
    source = createSource(o.source),
    batchRows = novelBound(o.batchRows ?? 128, 1, 1024),
    maxHeader = novelBound(o.maxHeaderBytes ?? 65536, 32, 1048576),
    declared =
      profile === "loadsol-ios-ascii" ? loadsolColumns(o.columns!) : undefined;
  if (profile === "pedar-asc-99" && o.columns !== undefined)
    throw new NovelError("input");
  const reader = textFileLines(input, o, NovelError);
  let header: NovelHeader<P>,
    pending: string | undefined,
    row = 0,
    busy = false;
  try {
    const lines: string[] = [];
    let bytes = 0;
    while (true) {
      const s = await reader.next();
      if (s === undefined) throw new NovelError("format", reader.line);
      bytes += new TextEncoder().encode(s).length + 1;
      if (bytes > maxHeader || lines.length >= 256)
        throw new NovelError("capacity", reader.line);
      lines.push(s);
      if (
        profile === "loadsol-ios-ascii"
          ? lines.length === 4
          : s.trimStart().startsWith("time[secs]")
      )
        break;
    }
    header = parseNovelHeader(profile, lines, declared) as NovelHeader<P>;
  } catch (e) {
    await reader.close();
    throw e instanceof NovelError ? e : new NovelError("format", reader.line);
  }
  return Object.freeze({
    get closed() {
      return reader.closed;
    },
    metadata: () => header,
    close: reader.close,
    async read(): Promise<NovelReading<P>> {
      reader.check();
      if (busy) throw new NovelError("busy");
      busy = true;
      try {
        const rows: string[] = [];
        while (rows.length < batchRows) {
          const s = pending ?? (await reader.next());
          pending = undefined;
          if (s === undefined) break;
          if (s.trim() === "") continue;
          rows.push(s);
        }
        while (pending === undefined) {
          const s = await reader.next();
          if (s === undefined) break;
          if (s.trim() === "") continue;
          pending = s;
          break;
        }
        const batch = novelRows(header, rows, row, pending === undefined);
        row += rows.length;
        return { source, batch };
      } catch (e) {
        await reader.close();
        throw e instanceof NovelError
          ? e
          : new NovelError("format", reader.line);
      } finally {
        busy = false;
      }
    },
  });
}
