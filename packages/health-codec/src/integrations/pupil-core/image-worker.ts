import { coreFrames, coreInteger } from "./codec.js";
import { PupilCoreError, type PupilCoreMessage } from "./models.js";
import {
  coreImageOptions,
  type PupilCoreImageOptions,
  type PupilCoreRgbaReading,
} from "./media.js";
import {
  createPupilCoreImageDecoder,
  type PupilCoreImageDecoder,
} from "./image-decoder.js";

export interface PupilCoreImageWorkerLike {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
  terminate(): unknown;
}
export interface PupilCoreImageWorkerOptions extends PupilCoreImageOptions {
  /** Startup plus decode deadline,default15s,max120s. Timeout/cancel terminates this worker. */ readonly timeoutMs?: number;
  /** Optional host-owned Node/browser worker adapter. Called lazily,once,not once per frame. */ readonly workerFactory?: () => PupilCoreImageWorkerLike;
}
export interface PupilCoreImageWorker {
  readonly closed: boolean;
  /** Exclusive demand: busy rejects,no queue. Default copies before transfer and preserves the caller's bytes.
   * transferInput=true explicitly detaches complete owned raw frame buffers; pooled/subview/shared buffers reject.
   */
  decode(
    message: PupilCoreMessage<"frame">,
    options?: {
      readonly signal?: AbortSignal;
      readonly transferInput?: boolean;
    },
  ): Promise<PupilCoreRgbaReading>;
  close(): void;
}
const codes = new Set([
  "input",
  "format",
  "capacity",
  "unsupported",
  "ownership",
  "transport",
  "closed",
  "busy",
  "aborted",
  "deadline",
  "upstream",
  "dependency",
]);
/** Reusable optional module worker for raw expansion/WebCodecs JPEG. No imports/open/network/download at construction.
 * Output is the existing data/raw payload with transferable pixel and original multipart buffers.
 */
export function createPupilCoreImageWorker(
  input: PupilCoreImageWorkerOptions = {},
): PupilCoreImageWorker {
  const options = { ...input },
    limits = coreImageOptions(options),
    timeout = coreInteger(options.timeoutMs ?? 15000, 1, 120000);
  let closed = false,
    worker: PupilCoreImageWorkerLike | undefined,
    sequence = 0;
  let pending:
    | {
        id: number;
        resolve: (result: PupilCoreRgbaReading) => void;
        reject: (error: unknown) => void;
        clean: () => void;
      }
    | undefined;
  function finish(error?: PupilCoreError, result?: PupilCoreRgbaReading) {
    const current = pending;
    pending = undefined;
    current?.clean();
    if (error) current?.reject(error);
    else if (result) current?.resolve(result);
  }
  function shutdown(error: PupilCoreError) {
    if (closed) return;
    closed = true;
    finish(error);
    if (worker) {
      worker.removeEventListener("message", message);
      worker.removeEventListener("error", failed);
      worker.removeEventListener("messageerror", failed);
      try {
        worker.terminate();
      } catch {}
      worker = undefined;
    }
  }
  const failed: EventListener = () => shutdown(new PupilCoreError("transport"));
  const message: EventListener = (event) => {
    const value = (event as MessageEvent).data;
    if (closed) return;
    if (!pending || value?.id !== pending.id) {
      shutdown(new PupilCoreError("format"));
      return;
    }
    if (value.type === "error") {
      shutdown(
        new PupilCoreError(codes.has(value.code) ? value.code : "transport"),
      );
      return;
    }
    if (
      value.type !== "result" ||
      value.reading?.data?.format !== "rgba8" ||
      !(value.reading.data.pixels instanceof Uint8Array) ||
      value.reading.data.pixels.byteLength > limits.maxOutputBytes ||
      value.reading.raw?.kind !== "frame"
    ) {
      shutdown(new PupilCoreError("format"));
      return;
    }
    finish(undefined, value.reading);
  };
  return Object.freeze({
    get closed() {
      return closed;
    },
    close() {
      shutdown(new PupilCoreError("closed"));
    },
    async decode(
      frame: PupilCoreMessage<"frame">,
      request: {
        readonly signal?: AbortSignal;
        readonly transferInput?: boolean;
      } = {},
    ) {
      if (closed) throw new PupilCoreError("closed");
      if (pending) throw new PupilCoreError("busy");
      if (request.signal?.aborted) throw new PupilCoreError("aborted");
      if (
        frame?.kind !== "frame" ||
        !Number.isFinite(frame.receivedTimeMs) ||
        (request.transferInput !== undefined &&
          typeof request.transferInput !== "boolean")
      )
        throw new PupilCoreError("input");
      let raw: readonly Uint8Array[];
      if (request.transferInput) {
        if (
          !Array.isArray(frame.raw) ||
          frame.raw.length < 2 ||
          frame.raw.length > 64
        )
          throw new PupilCoreError("input");
        let bytes = 0;
        for (const part of frame.raw) {
          if (
            !(part instanceof Uint8Array) ||
            !(part.buffer instanceof ArrayBuffer) ||
            part.byteOffset !== 0 ||
            part.byteLength !== part.buffer.byteLength
          )
            throw new PupilCoreError("ownership");
          bytes += part.byteLength;
        }
        if (bytes > limits.maxMessageBytes)
          throw new PupilCoreError("capacity");
        raw = frame.raw;
      } else raw = coreFrames(frame.raw, limits.maxMessageBytes);
      if (!worker) {
        try {
          worker =
            options.workerFactory?.() ??
            new Worker(
              new URL(
                "../workers/pupil-core-image-browser.js",
                import.meta.url,
              ),
              { type: "module" },
            );
          worker.addEventListener("message", message);
          worker.addEventListener("error", failed);
          worker.addEventListener("messageerror", failed);
        } catch {
          shutdown(new PupilCoreError("dependency"));
          throw new PupilCoreError("dependency");
        }
      }
      const id = ++sequence;
      return await new Promise<PupilCoreRgbaReading>((resolve, reject) => {
        const abort = () => shutdown(new PupilCoreError("aborted")),
          timer = setTimeout(
            () => shutdown(new PupilCoreError("deadline")),
            timeout,
          );
        pending = {
          id,
          resolve,
          reject,
          clean: () => {
            clearTimeout(timer);
            request.signal?.removeEventListener("abort", abort);
          },
        };
        request.signal?.addEventListener("abort", abort, { once: true });
        if (request.signal?.aborted) {
          abort();
          return;
        }
        try {
          worker!.postMessage(
            {
              type: "decode",
              id,
              raw,
              receivedTimeMs: frame.receivedTimeMs,
              source: frame.source,
              options: { ...limits, timeoutMs: timeout },
            },
            [...new Set(raw.map((part) => part.buffer as ArrayBuffer))],
          );
        } catch {
          shutdown(new PupilCoreError("transport"));
        }
      });
    },
  });
}
export interface PupilCoreImageWorkerPort {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  onMessage(listener: (message: unknown) => void): void;
}
/** Runtime for an explicit browser/Node worker. The host owns this isolated worker.
 * One in-flight job and no frame queue; decoded native bytes are authoritative inside the image decoder.
 */
export function startPupilCoreImageWorker(
  port: PupilCoreImageWorkerPort,
): void {
  let decoder: PupilCoreImageDecoder | undefined,
    busy = false,
    closed = false;
  port.onMessage((message) => {
    if (closed) return;
    const request = message as {
      type?: unknown;
      id?: unknown;
      raw?: unknown;
      receivedTimeMs?: unknown;
      source?: unknown;
      options?: unknown;
    };
    const fail = (code: string) => {
      closed = true;
      decoder?.close();
      port.postMessage({ type: "error", id: request?.id, code });
    };
    if (
      !request ||
      request.type !== "decode" ||
      !Number.isSafeInteger(request.id) ||
      (request.id as number) < 1 ||
      busy
    ) {
      fail("format");
      return;
    }
    busy = true;
    void (async () => {
      try {
        const options = request.options as PupilCoreImageOptions;
        // A fresh coordinator per job binds the requested caps; native resources are per-image.
        decoder = createPupilCoreImageDecoder(options);
        const frame = {
          kind: "frame",
          raw: request.raw,
          receivedTimeMs: request.receivedTimeMs,
          source: request.source,
        } as PupilCoreMessage<"frame">;
        const reading = await decoder.decode(frame);
        if (closed) return;
        const buffers = new Set<ArrayBuffer>([
          reading.data.pixels.buffer as ArrayBuffer,
          ...reading.raw.raw.map((b) => b.buffer as ArrayBuffer),
        ]);
        port.postMessage({ type: "result", id: request.id, reading }, [
          ...buffers,
        ]);
      } catch (error) {
        if (!closed)
          fail(error instanceof PupilCoreError ? error.code : "transport");
      } finally {
        decoder?.close();
        decoder = undefined;
        busy = false;
      }
    })();
  });
}
