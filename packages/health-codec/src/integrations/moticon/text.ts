import { createSource } from "../../core/index.js";
import { textFileLines } from "../../files/text-lines.js";
import {
  MoticonError,
  type MoticonHeader,
  type MoticonTextInput,
  type MoticonTextOptions,
  type MoticonTextConnection,
  type MoticonReading,
} from "./types.js";
import { moticonBound, moticonRows, moticonTextHeader } from "./codec.js";
/** Incremental random-access file reader; no resampling,imputation or SDK dependency. */
export async function openMoticonText(
  input: MoticonTextInput,
  options: MoticonTextOptions,
): Promise<MoticonTextConnection> {
  const o = { ...options },
    source = createSource(o.source),
    maxHeader = moticonBound(o.maxHeaderBytes ?? 65536, 32, 1048576),
    maxColumns = moticonBound(o.maxColumns ?? 512, 2, 4096),
    batchRows = moticonBound(o.batchRows ?? 128, 1, 1024),
    reader = textFileLines(input, o, MoticonError),
    close = reader.close,
    check = reader.check;
  let header: MoticonHeader,
    pending: string | undefined,
    row = 0,
    busy = false;
  try {
    const headers: string[] = [];
    let bytes = 0;
    while (true) {
      const s = await reader.next();
      if (s === undefined) throw new MoticonError("format", reader.line);
      if (!s.startsWith("#")) {
        if (s === "") continue;
        pending = s;
        break;
      }
      bytes += new TextEncoder().encode(s).length + 1;
      if (bytes > maxHeader) throw new MoticonError("capacity", reader.line);
      headers.push(s);
    }
    header = moticonTextHeader(
      headers,
      `moticon:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId])}`,
      maxColumns,
    );
  } catch (e) {
    await close();
    throw e instanceof MoticonError
      ? e
      : new MoticonError("format", reader.line);
  }
  return Object.freeze({
    get closed() {
      return reader.closed;
    },
    metadata() {
      return header;
    },
    close,
    async read(): Promise<MoticonReading> {
      check();
      if (busy) throw new MoticonError("busy");
      busy = true;
      try {
        const lines: string[] = [];
        while (lines.length < batchRows) {
          const s = pending ?? (await reader.next());
          pending = undefined;
          if (s === undefined) break;
          if (s === "") continue;
          if (s.startsWith("#")) throw new MoticonError("format", reader.line);
          lines.push(s);
        }
        // One-line lookahead identifies finite completion without another empty acquisition.
        while (pending === undefined) {
          const s = await reader.next();
          if (s === undefined) break;
          if (s === "") continue;
          pending = s;
          break;
        }
        const batch = moticonRows(header, lines, row, pending === undefined);
        row += lines.length;
        return { source, batch };
      } catch (e) {
        await close();
        throw e instanceof MoticonError
          ? e
          : new MoticonError("format", reader.line);
      } finally {
        busy = false;
      }
    },
  });
}
