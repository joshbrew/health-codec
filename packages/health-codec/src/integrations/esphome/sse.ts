import { EsphomeWebError as E } from "./web-types.js";
import { integer } from "./web-codec.js";
import type { EsphomeSseFrame } from "./event-types.js";
/** Stateful WHATWG-style UTF8 SSE decoder. One active push iterator;raw bytes/comments/line endings remain owned and exact. EOF discards an unterminated event. No retry/reconnect/network behavior is installed. */
export function createEsphomeSseDecoder(maxFrameBytes = 65536) {
  const maximum = integer(maxFrameBytes, 1, 1048576),
    decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let buffer = new Uint8Array(0),
    used = 0,
    start = 0,
    cr = false,
    first = true,
    active = false,
    ended = false,
    lastId = "",
    id: string | undefined,
    retry: string | undefined,
    event = "",
    data: string[] = [],
    hasData = false;
  const append = (b: number) => {
    if (used === maximum) throw new E("capacity");
    if (used === buffer.length) {
      const grown = new Uint8Array(
        Math.min(maximum, Math.max(used + 1, buffer.length * 2, 1024)),
      );
      grown.set(buffer);
      buffer = grown;
    }
    buffer[used++] = b;
  };
  const line = (end: number): EsphomeSseFrame | undefined => {
    let s: string;
    try {
      s = decoder.decode(buffer.subarray(start, end));
    } catch {
      throw new E("protocol");
    }
    if (first) {
      first = false;
      if (s.startsWith("\uFEFF")) s = s.slice(1);
    }
    start = used;
    if (s === "") {
      let result: EsphomeSseFrame | undefined;
      if (hasData) {
        const bytes = buffer.slice(0, used),
          text = decoder.decode(bytes),
          body = data.join("\n"),
          retryMs =
            retry !== undefined &&
            /^\d+$/.test(retry) &&
            Number.isSafeInteger(Number(retry))
              ? Number(retry)
              : undefined;
        result = Object.freeze({
          bytes,
          text,
          event: event || "message",
          data: body,
          id,
          lastEventId: lastId,
          retryText: retry,
          retryMs,
          retainedBytes:
            bytes.length +
            text.length * 2 +
            body.length * 2 +
            lastId.length * 2 +
            1024,
        });
      }
      used = 0;
      start = 0;
      event = "";
      data = [];
      hasData = false;
      id = undefined;
      retry = undefined;
      return result;
    }
    if (s.startsWith(":")) return;
    const colon = s.indexOf(":"),
      field = colon < 0 ? s : s.slice(0, colon);
    let value = colon < 0 ? "" : s.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") {
      hasData = true;
      data.push(value);
    } else if (field === "event") event = value;
    else if (field === "id" && !value.includes("\0")) {
      id = value;
      lastId = value;
    } else if (field === "retry" && /^\d+$/.test(value)) retry = value;
  };
  return Object.freeze({
    *push(chunk: Uint8Array): Generator<EsphomeSseFrame> {
      if (ended || active || !(chunk instanceof Uint8Array))
        throw new E("input");
      active = true;
      try {
        for (const b of chunk) {
          if (cr) {
            cr = false;
            if (b === 10) {
              append(b);
              const f = line(used - 2);
              if (f) yield f;
              continue;
            }
            const f = line(used - 1);
            if (f) yield f;
          }
          append(b);
          if (b === 13) cr = true;
          else if (b === 10) {
            const f = line(used - 1);
            if (f) yield f;
          }
        }
      } finally {
        active = false;
      }
    },
    finish(): readonly EsphomeSseFrame[] {
      if (active) throw new E("input");
      if (ended) return [];
      const f = cr ? line(used - 1) : undefined;
      ended = true;
      buffer = new Uint8Array(0);
      used = start = 0;
      data = [];
      return f ? [f] : [];
    },
  });
}
