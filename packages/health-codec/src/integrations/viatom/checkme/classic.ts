import { createSource } from "../../../core/index.js";
import {
  openCommandGatt,
  type CommandGattLink,
} from "../../../transports/bluetooth/command-gatt.js";
import { ViatomError, viatomGatt, type ViatomFrame } from "../types.js";
import {
  createViatomDecoder,
  encodeViatomRequest,
  decodeViatomInfo,
  viatomBound,
} from "../codec.js";
import { encodeViatomFileName } from "../files.js";
import { viatomLinkOwners as owners } from "../ownership.js";

import type {
  ViatomCheckmeLeNativeOptions,
  ViatomCheckmeLeInfo,
  ViatomCheckmeLeInfoPins,
  ViatomCheckmeLeDownloadOptions,
  ViatomCheckmeLeDownload,
  ViatomCheckmeLeClose,
  ViatomCheckmeLeCalendarInput,
} from "../checkme-le/native-types.js";

export type ClassicCheckmeProfile =
  | "checkme-le-classic-v1"
  | "checkme-pod-classic-v1"
  | "checkme-pro-classic-v1"
  | "pulsebit-classic-sdk139";
type Pins = ViatomCheckmeLeInfoPins & { readonly BranchCode?: string };
export type ClassicCheckmeOptions<
  P extends ClassicCheckmeProfile,
  I extends Pins,
> = Omit<ViatomCheckmeLeNativeOptions, "profile" | "expectedInfo"> & {
  readonly profile: P;
  readonly expectedInfo: I;
};
const keys = (profile: ClassicCheckmeProfile): readonly (keyof Pins)[] =>
  profile === "checkme-pod-classic-v1" ||
  profile === "checkme-pro-classic-v1" ||
  profile === "pulsebit-classic-sdk139"
    ? ["SN", "Model", "SoftwareVer", "FileVer", "SPCPVer", "BranchCode"]
    : ["SN", "Model", "SoftwareVer", "FileVer", "SPCPVer"];
function text(input: unknown): input is string {
  return (
    typeof input === "string" &&
    input.length > 0 &&
    input.length <= 128 &&
    /^[\x20-\x7e]+$/.test(input)
  );
}
/** Copy/validate pins before any I/O;also used by compact common acquisition definitions. */
export function snapshotCheckmeClassic<
  P extends ClassicCheckmeProfile,
  I extends Pins,
>(input: ClassicCheckmeOptions<P, I>, profile: P): ClassicCheckmeOptions<P, I> {
  const pinKeys = keys(profile);
  if (
    !input ||
    input.profile !== profile ||
    ![
      "checkme-le-classic-v1",
      "checkme-pod-classic-v1",
      "checkme-pro-classic-v1",
      "pulsebit-classic-sdk139",
    ].includes(profile) ||
    !text(input.expectedDeviceId) ||
    !input.expectedInfo ||
    pinKeys.some((k) => !text(input.expectedInfo[k])) ||
    !["preserve", "echo-request"].includes(input.responseCounter) ||
    input.sizeReplyBytes !== 4 ||
    [input.device, input.openLink].filter(Boolean).length !== 1
  )
    throw new ViatomError("input");
  return {
    ...input,
    expectedInfo: Object.fromEntries(
      pinKeys.map((k) => [k, input.expectedInfo[k]]),
    ) as unknown as I,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
function calendarText(input: ViatomCheckmeLeCalendarInput) {
  if (!input || typeof input !== "object") throw new ViatomError("input");
  const c = { ...input };
  for (const [n, min, max] of [
    [c.year, 1, 9999],
    [c.month, 1, 12],
    [c.day, 1, 31],
    [c.hour, 0, 23],
    [c.minute, 0, 59],
    [c.second, 0, 59],
  ])
    viatomBound(n, min, max);
  const d = new Date(0);
  d.setUTCFullYear(c.year, c.month - 1, c.day);
  d.setUTCHours(c.hour, c.minute, c.second, 0);
  if (
    d.getUTCFullYear() !== c.year ||
    d.getUTCMonth() !== c.month - 1 ||
    d.getUTCDate() !== c.day
  )
    throw new ViatomError("input");
  const pad = (n: number, width = 2) => String(n).padStart(width, "0");
  return {
    calendar: c,
    text: `${pad(c.year, 4)}-${pad(c.month)}-${pad(c.day)},${pad(c.hour)}:${pad(c.minute)}:${pad(c.second)}`,
  };
}
/** Selected read-only/demand native file session. One request,one source owner;no retry,scan,background polling,automatic clock or measurement control. */
export function createClassicCheckme<
  P extends ClassicCheckmeProfile,
  I extends Pins,
>(input: ClassicCheckmeOptions<P, I>) {
  const pinKeys = keys(input.profile);
  const o = snapshotCheckmeClassic(input, input.profile),
    timeout = viatomBound(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = viatomBound(o.closeTimeoutMs ?? 2000, 1, 30000),
    decoder = createViatomDecoder("oxy", o.maxPayloadBytes ?? 8192),
    life = new AbortController(),
    pending = new Set<Promise<unknown>>();
  if (o.signal?.aborted) throw new ViatomError("aborted");
  let link: CommandGattLink | undefined,
    owned = false,
    closed = false,
    busy = false,
    readyDone = false,
    closing: Promise<ViatomCheckmeLeClose> | undefined,
    failure: ViatomError | undefined,
    info: (ViatomCheckmeLeInfo & I) | undefined,
    infoResponse: ViatomFrame | undefined,
    fileState: "none" | "possibly-open" | "closed" = "none",
    frames = 0,
    requests = 0,
    chunks = 0,
    downloads = 0,
    discardedPartialBytes = 0;
  let request:
    | {
        counter: number;
        resolve: (r: ViatomFrame) => void;
        reject: (e: ViatomError) => void;
      }
    | undefined;
  const normalize = (e: unknown) =>
    e instanceof ViatomError ? e : new ViatomError("transport");
  const check = () => {
    if (closed || life.signal.aborted)
      throw (
        failure ?? new ViatomError(o.signal?.aborted ? "aborted" : "closed")
      );
  };
  function track<T>(p: Promise<T>) {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  }
  function fail(e?: unknown) {
    failure ??= normalize(e);
    request?.reject(failure);
    void close();
  }
  async function bounded<T>(fn: () => T | Promise<T>): Promise<T> {
    check();
    let timer: ReturnType<typeof setTimeout> | undefined,
      abort: (() => void) | undefined;
    try {
      return await Promise.race([
        track(
          Promise.resolve().then(() => {
            check();
            return fn();
          }),
        ),
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => {
            const e = new ViatomError("deadline");
            fail(e);
            reject(e);
          }, timeout);
          abort = () =>
            reject(
              failure ??
                new ViatomError(o.signal?.aborted ? "aborted" : "closed"),
            );
          life.signal.addEventListener("abort", abort, { once: true });
          if (life.signal.aborted) abort();
        }),
      ]);
    } finally {
      clearTimeout(timer);
      if (abort) life.signal.removeEventListener("abort", abort);
    }
  }
  function receive(bytes: Uint8Array) {
    if (closed) return;
    const receivedTimeMs = Date.now();
    try {
      for (const f of decoder.push(bytes)) {
        frames++;
        const r = request;
        if (
          !r ||
          (o.responseCounter === "echo-request" && f.sequence !== r.counter)
        )
          throw new ViatomError("ownership");
        if (f.status !== 0) throw new ViatomError("device", f.status);
        request = undefined;
        r.resolve({ ...f, receivedTimeMs });
      }
    } catch (e) {
      fail(e);
    }
  }
  async function exchange(
    command: number,
    body: Uint8Array = new Uint8Array(0),
    counter = 0,
  ): Promise<ViatomFrame> {
    check();
    if (request || decoder.bufferedBytes) throw new ViatomError("ownership");
    const bytes = encodeViatomRequest("oxy", command, counter, body);
    let resolve!: (r: ViatomFrame) => void, reject!: (e: ViatomError) => void;
    const reply = new Promise<ViatomFrame>((a, b) => {
      resolve = a;
      reject = b;
    });
    void reply.catch(() => {});
    const slot = { counter, resolve, reject };
    request = slot;
    requests++;
    try {
      const frame = await bounded(async () => {
        const limit = Math.min(20, link!.maxWriteBytes);
        for (let p = 0; p < bytes.length; p += limit) {
          check();
          await track(link!.write(bytes.slice(p, p + limit)));
        }
        return reply;
      });
      check();
      if (decoder.bufferedBytes) throw new ViatomError("format");
      return frame;
    } finally {
      if (request === slot) request = undefined;
    }
  }
  function pin(frame: ViatomFrame) {
    const decoded = decodeViatomInfo("oxy", frame.payload);
    if (decoded.family !== "oxy") throw new ViatomError("format");
    const json = decoded.json;
    for (const k of pinKeys)
      if (!text(json[k]) || json[k] !== o.expectedInfo[k])
        throw new ViatomError("ownership");
    const extras: Partial<
      Record<
        | "HardwareVer"
        | "Region"
        | "LanguageVer"
        | "CurLanguage"
        | "Application",
        string
      >
    > = {};
    for (const k of [
      "HardwareVer",
      "Region",
      "LanguageVer",
      "CurLanguage",
      "Application",
    ] as const)
      if (Object.hasOwn(json, k)) {
        if (typeof json[k] !== "string" || json[k].length > 1024)
          throw new ViatomError("format");
        extras[k] = json[k];
      }
    info = {
      ...o.expectedInfo,
      ...extras,
      json: structuredClone(json),
      raw: frame.payload.slice(),
    };
    infoResponse = structuredClone(frame);
    return structuredClone(info);
  }
  const abort = () => {
    failure ??= new ViatomError("aborted");
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded(async () => {
      const candidate = await (o.openLink
        ? o.openLink(life.signal, fail)
        : openCommandGatt(
            {
              device: o.device,
              expectedDeviceId: o.expectedDeviceId,
              protocol: viatomGatt.oxy,
              Error: ViatomError,
            },
            life.signal,
            fail,
          ));
      if (closed) {
        if (!owners.has(candidate)) await candidate.close();
        throw new ViatomError("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners.has(link))
      throw new ViatomError("ownership");
    owners.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded(() => link!.ready);
    await bounded(() => link!.subscribe(receive));
    pin(await exchange(20));
    check();
    readyDone = true;
  })().catch((e) => {
    fail(e);
    throw normalize(e);
  });
  void ready.catch(() => {});
  function close(): Promise<ViatomCheckmeLeClose> {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    request?.reject(failure ?? new ViatomError("closed"));
    request = undefined;
    discardedPartialBytes = decoder.bufferedBytes;
    closing = new Promise((resolve) => {
      let done = false;
      const receipt = (
        forced: boolean,
        linkClosed: boolean,
      ): ViatomCheckmeLeClose => ({
        forced,
        linkClosed,
        fileReadClosed: fileState === "none" ? null : fileState === "closed",
        nativeAcquisitionStopped: false,
      });
      const finish = (forced: boolean, linkClosed: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(receipt(forced, linkClosed));
      };
      const timer = setTimeout(() => {
        if (owned || !link) life.abort();
        finish(true, false);
      }, closeTimeout);
      void Promise.resolve()
        .then(async () => {
          if (owned || !link) life.abort();
          let forced = false,
            linkClosed = false;
          if (owned && link) {
            try {
              const r = await link.close();
              forced = r.forced;
              linkClosed = !r.forced && link.closed;
            } catch {
              forced = true;
            }
          }
          await Promise.allSettled([...pending]);
          if (!done && owned && linkClosed) owners.delete(link!);
          if (owned && !linkClosed) forced = true;
          finish(forced, linkClosed);
        })
        .catch(() => finish(true, false));
    });
    return closing;
  }
  async function operation<T>(
    fn: () => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    check();
    if (busy) throw new ViatomError("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError("aborted"));
    signal?.addEventListener("abort", cancelled, { once: true });
    try {
      if (signal?.aborted) cancelled();
      await ready;
      check();
      return await fn();
    } catch (e) {
      failure ??= normalize(e);
      void close();
      throw failure;
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  function readFile(
    name: string,
    input: ViatomCheckmeLeDownloadOptions = {},
  ): Promise<ViatomCheckmeLeDownload> {
    const body = encodeViatomFileName("oxy", name),
      p = { ...input },
      max = viatomBound(p.maxBytes ?? 4194304, 0, 67108864),
      maxChunks = viatomBound(p.maxChunks ?? 8192, 1, 65536),
      duration = viatomBound(p.timeoutMs ?? 120000, 1, 3600000);
    if (p.onChunk !== undefined && typeof p.onChunk !== "function")
      throw new ViatomError("input");
    return operation(async () => {
      const timer = setTimeout(
        () => fail(new ViatomError("deadline")),
        duration,
      );
      let end: ViatomFrame | undefined;
      try {
        fileState = "possibly-open";
        const start = await exchange(3, body);
        if (start.payload.length !== 4) throw new ViatomError("format");
        const size = new DataView(
          start.payload.buffer,
          start.payload.byteOffset,
          4,
        ).getUint32(0, true);
        if (size > max) throw new ViatomError("capacity");
        const bytes = new Uint8Array(size);
        let offset = 0,
          index = 0;
        while (offset < size) {
          if (index >= maxChunks) throw new ViatomError("capacity");
          const raw = await exchange(4, undefined, index),
            n = raw.payload.length;
          if (!n || n > size - offset) throw new ViatomError("format");
          bytes.set(raw.payload, offset);
          if (p.onChunk)
            await bounded(() =>
              p.onChunk!({
                source: structuredClone(o.source),
                name,
                offset,
                total: size,
                index,
                requestCounter: index,
                done: offset + n === size,
                raw: structuredClone(raw),
              }),
            );
          offset += n;
          index++;
          chunks++;
        }
        end = await exchange(5);
        fileState = "closed";
        downloads++;
        return {
          source: structuredClone(o.source),
          name,
          bytes,
          declaredBytes: size,
          chunks: index,
          start,
          end,
          complete: true,
          integrity: "unverified",
        };
      } finally {
        try {
          if (!end && !closed && !request && !decoder.bufferedBytes) {
            await exchange(5);
            fileState = "closed";
          }
        } finally {
          clearTimeout(timer);
        }
      }
    }, p.signal);
  }
  const tools = {
    ready,
    get closed() {
      return closed;
    },
    getInfo: () => operation(async () => pin(await exchange(20))),
    readFile,
    syncTime(input: ViatomCheckmeLeCalendarInput) {
      const c = calendarText(input);
      return operation(async () => {
        const response = await exchange(
          22,
          new TextEncoder().encode(JSON.stringify({ SetTIME: c.text })),
        );
        return { ...c, response, acknowledgement: "status-zero" as const };
      });
    },
    metadata() {
      if (!readyDone) throw new ViatomError("closed");
      return structuredClone({
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        source: o.source,
        info: info!,
        infoResponse: infoResponse!,
        responseCounter: o.responseCounter,
        sizeReplyBytes: 4 as const,
        startup: "info-only" as const,
        fileState,
      });
    },
    stats: () => ({
      frames,
      requests,
      chunks,
      downloads,
      discardedPartialBytes,
    }),
    close,
  };
  return {
    tools,
    poll: () => {
      if (o.profile !== "checkme-pod-classic-v1")
        throw new ViatomError("unsupported");
      return operation(() => exchange(32));
    },
  };
}
