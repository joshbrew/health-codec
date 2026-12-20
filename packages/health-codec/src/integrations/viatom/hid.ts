import {
  openHidPort,
  BytePortError,
  type HidBytePort,
} from "../../local/ports.js";
import type { CommandGattLink } from "../../transports/bluetooth/command-gatt.js";
import {
  ViatomError,
  viatomHid,
  type ViatomHidSelection,
  type ViatomHidIdentity,
  type ViatomHidReport,
  type ViatomHidStats,
  type ViatomHidCollection,
} from "./types.js";
import { viatomBound, viatomBytes } from "./codec.js";
/** Exact64-byte report data;identifier stays separate. No clipping,padding repair or byte loss. */
export function decodeViatomHidReport(
  input: Uint8Array,
  reportId = 0,
): { readonly raw: Uint8Array; readonly bytes: Uint8Array } {
  if (reportId !== 0) throw new ViatomError("unsupported");
  if (input?.length !== 64) throw new ViatomError("format");
  const raw = viatomBytes(input, 64, 64),
    n = raw[0];
  if (n < 1 || n > 63 || raw.subarray(n + 1).some((b) => b !== 0))
    throw new ViatomError("format");
  return { raw, bytes: raw.slice(1, n + 1) };
}
export function encodeViatomHidReport(input: Uint8Array): Uint8Array {
  const bytes = viatomBytes(input, 1, 63),
    raw = new Uint8Array(64);
  raw[0] = bytes.length;
  raw.set(bytes, 1);
  return raw;
}
/** Validate identity/descriptors before opening. No chooser or first-matching-device fallback. */
export function validateViatomHid(
  s: ViatomHidSelection,
  id: string,
): ViatomHidIdentity {
  const d = s?.device;
  if (
    !d ||
    s.id !== id ||
    typeof s.id !== "string" ||
    !s.id.length ||
    s.id.length > 256
  )
    throw new ViatomError("ownership");
  if (d.vendorId !== viatomHid.vendorId || d.productId !== viatomHid.productId)
    throw new ViatomError("unsupported");
  if (
    typeof d.open !== "function" ||
    typeof d.close !== "function" ||
    typeof d.sendReport !== "function" ||
    typeof d.addEventListener !== "function" ||
    typeof d.removeEventListener !== "function"
  )
    throw new ViatomError("input");
  if (d.collections !== undefined) {
    let count = 0,
      input = false,
      output = false;
    const visit = (nodes: readonly ViatomHidCollection[], depth: number) => {
      if (!Array.isArray(nodes) || depth > 8 || nodes.length > 64)
        throw new ViatomError("capacity");
      for (const c of nodes) {
        if (!c || ++count > 64) throw new ViatomError("capacity");
        for (const direction of ["inputReports", "outputReports"] as const) {
          const reports = c[direction] ?? [];
          if (!Array.isArray(reports) || reports.length > 64)
            throw new ViatomError("capacity");
          for (const r of reports) {
            if (
              !r ||
              r.reportId !== 0 ||
              !Array.isArray(r.items) ||
              r.items.length > 128
            )
              throw new ViatomError("unsupported");
            let bits = 0;
            for (const item of r.items) {
              if (!item) throw new ViatomError("input");
              bits +=
                viatomBound(item.reportSize, 1, 65535) *
                viatomBound(item.reportCount, 1, 65535);
            }
            if (bits !== 512) throw new ViatomError("unsupported");
            if (direction === "inputReports") input = true;
            else output = true;
          }
        }
        if (c.children) visit(c.children, depth + 1);
      }
    };
    visit(d.collections, 0);
    if (!input || !output) throw new ViatomError("unsupported");
  }
  return { kind: "hid", deviceId: id, ...viatomHid };
}
export interface ViatomHidLink extends CommandGattLink {
  /** Input report host UTC receipt is preserved across trace backpressure. */
  subscribe(
    receive: (bytes: Uint8Array, receivedTimeMs?: number) => void,
  ): Promise<void>;
  identity(): ViatomHidIdentity;
  stats(): ViatomHidStats;
}
/** Owned HID event stream over the canonical bounded native-port lifecycle. Passive waits have no idle deadline. */
export function openViatomHidLink(
  selection: ViatomHidSelection,
  expectedDeviceId: string,
  options: {
    signal?: AbortSignal;
    timeoutMs?: number;
    closeTimeoutMs?: number;
    onError?: (error: ViatomError) => void;
  } = {},
): ViatomHidLink {
  const s = { ...selection },
    o = { ...options },
    identity = validateViatomHid(s, expectedDeviceId),
    timeout = viatomBound(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = viatomBound(o.closeTimeoutMs ?? 2000, 1, 30000),
    queue = viatomBound(s.maxQueuedReports ?? 64, 1, 4096);
  if (s.onReport !== undefined && typeof s.onReport !== "function")
    throw new ViatomError("input");
  if (o.signal?.aborted) throw new ViatomError("aborted");
  const life = new AbortController();
  let closed = false,
    subscribed = false,
    writing = false,
    closing: Promise<{ forced: boolean }> | undefined,
    receive: ((bytes: Uint8Array, receivedTimeMs?: number) => void) | undefined;
  let reason: ViatomError | undefined,
    receivedReports = 0,
    writtenReports = 0,
    receivedBytes = 0,
    writtenBytes = 0;
  const normalize = (e: unknown) =>
    e instanceof ViatomError
      ? e
      : e instanceof BytePortError
        ? new ViatomError(e.code)
        : new ViatomError("transport");
  let port: HidBytePort;
  try {
    port = openHidPort(s.device, {
      signal: life.signal,
      timeoutMs: timeout,
      closeTimeoutMs: closeTimeout,
      maxQueuedReports: queue,
      maxQueuedBytes: queue * 64,
      maxPacketBytes: 64,
      readTimeoutMs: null,
      onError: (failure) => fault(failure),
    });
  } catch (e) {
    throw normalize(e);
  }
  const events =
    s.events ??
    (typeof navigator === "undefined"
      ? undefined
      : (navigator as Navigator & { hid?: EventTarget }).hid);
  const abort = () => {
    reason ??= new ViatomError("aborted");
    void close();
  };
  const lost = (event: Event) => {
    if ((event as Event & { device?: unknown }).device === s.device)
      fault(new ViatomError("closed"));
  };
  function check() {
    if (closed || port.closed)
      throw (
        reason ??
        (port.error ? normalize(port.error) : new ViatomError("closed"))
      );
  }
  function fault(e: unknown) {
    if (closed) return;
    reason ??= normalize(e);
    try {
      o.onError?.(reason);
    } catch {}
    void close();
  }
  const calls = new Set<(error: ViatomError) => void>();
  async function bounded<T>(fn: () => Promise<T>): Promise<T> {
    check();
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error?: ViatomError, value?: T) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        calls.delete(cancel);
        if (error) reject(error);
        else resolve(value!);
      };
      const cancel = (e: ViatomError) => finish(e),
        timer = setTimeout(() => {
          const e = new ViatomError("deadline");
          finish(e);
          fault(e);
        }, timeout);
      calls.add(cancel);
      void Promise.resolve()
        .then(() => {
          check();
          return fn();
        })
        .then(
          (value) => {
            try {
              check();
              finish(undefined, value);
            } catch (e) {
              finish(normalize(e));
            }
          },
          (e) => {
            const failure = normalize(e);
            finish(failure);
            fault(failure);
          },
        );
    });
  }
  async function observe(report: ViatomHidReport) {
    if (s.onReport)
      await bounded(async () => {
        await s.onReport!({
          ...report,
          raw: report.raw.slice(),
          bytes: report.bytes.slice(),
        });
      });
  }
  function close(): Promise<{ forced: boolean }> {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    try {
      events?.removeEventListener("disconnect", lost);
    } catch {}
    for (const cancel of [...calls])
      cancel(reason ?? new ViatomError("closed"));
    life.abort();
    return (closing = port.close().catch(() => ({ forced: true })));
  }
  try {
    o.signal?.addEventListener("abort", abort, { once: true });
    events?.addEventListener("disconnect", lost);
  } catch {
    void close();
    throw new ViatomError("transport");
  }
  const ready = port.ready.catch((e) => {
    fault(e);
    throw normalize(e);
  });
  void ready.catch(() => {});
  return {
    id: expectedDeviceId,
    maxWriteBytes: 63,
    ready,
    get closed() {
      return closed || port.closed;
    },
    close,
    identity: () => ({ ...identity }),
    stats: () => ({
      receivedReports,
      writtenReports,
      receivedBytes,
      writtenBytes,
    }),
    async subscribe(fn) {
      await ready;
      check();
      if (subscribed) throw new ViatomError("busy");
      if (typeof fn !== "function") throw new ViatomError("input");
      subscribed = true;
      receive = fn;
      void (async () => {
        while (!closed) {
          const packet = await port.read({ signal: life.signal });
          check();
          const decoded = decodeViatomHidReport(packet.bytes, packet.reportId);
          receivedReports++;
          receivedBytes += decoded.bytes.length;
          await observe({
            direction: "received",
            reportId: 0,
            ...decoded,
            hostTimeMs: packet.receivedTimeMs,
          });
          check();
          receive!(decoded.bytes, packet.receivedTimeMs);
        }
      })().catch((e) => {
        if (!closed) fault(e);
      });
    },
    async write(input) {
      check();
      if (writing) throw new ViatomError("busy");
      const raw = encodeViatomHidReport(input),
        bytes = raw.slice(1, raw[0] + 1);
      writing = true;
      try {
        await bounded(async () => {
          await port.write(raw, { reportId: 0, signal: life.signal });
          writtenReports++;
          writtenBytes += bytes.length;
          await observe({
            direction: "written",
            reportId: 0,
            raw,
            bytes,
            hostTimeMs: Date.now(),
          });
        });
      } finally {
        writing = false;
      }
    },
    async read() {
      throw new ViatomError("unsupported");
    },
  };
}
