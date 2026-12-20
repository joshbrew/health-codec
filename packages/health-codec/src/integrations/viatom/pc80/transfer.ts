import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { openViatomPc80Recording, viatomPc80ScpBytes } from "./recording.js";
import type { ViatomPc80Frame } from "./types.js";
import type {
  ViatomPc80RecordingTransferOptions,
  ViatomPc80RecordingDownload,
  ViatomPc80RecordingProgress,
} from "./native-types.js";

/** Internal one-transfer coordinator. Wire validation/identity/write ownership remain in the native client. */
export function pc80RecordingTransfer(
  input: ViatomPc80RecordingTransferOptions,
  ops: {
    check(): void;
    fail(e: unknown): void;
    ack(sequence: number): Promise<void>;
    bounded<T>(fn: () => T | Promise<T>): Promise<T>;
    track<T>(p: Promise<T>): Promise<T>;
  },
) {
  if (
    !input ||
    input.profile !== "pc80b-scp-fixed-9796-v1" ||
    input.waveCodec !== "raw12le-centered2048" ||
    input.checksum !== "require" ||
    (input.onChunk !== undefined && typeof input.onChunk !== "function")
  )
    throw new ViatomError("input");
  const o = { ...input },
    timeout = viatomBound(o.transferTimeoutMs ?? 120000, 1, 3600000),
    maxChunks = viatomBound(o.maxChunks ?? 1024, 1, 65536),
    maxPending = viatomBound(o.maxPendingChunks ?? 8, 1, 64);
  let phase: ViatomPc80RecordingProgress["phase"] = "armed",
    bytes: Uint8Array | undefined,
    download: ViatomPc80RecordingDownload | undefined,
    receivedBytes = 0,
    chunks = 0,
    queued = 0,
    closed = false,
    transfer: ViatomPc80Frame | undefined,
    timer: ReturnType<typeof setTimeout> | undefined,
    tail: Promise<void> = Promise.resolve(),
    resolve!: () => void,
    reject!: (e: unknown) => void;
  const done = new Promise<void>((a, b) => {
    resolve = a;
    reject = b;
  });
  void done.catch(() => {});
  const fail = (e: unknown) => {
    clearTimeout(timer);
    reject(e);
    ops.fail(e);
  };
  function queue(fn: () => Promise<void>) {
    if (queued >= maxPending) throw new ViatomError("capacity");
    queued++;
    const job = tail.then(async () => {
      ops.check();
      if (closed) throw new ViatomError("closed");
      await fn();
    });
    tail = job.catch(fail).finally(() => {
      queued--;
    });
    void ops.track(tail);
  }
  return {
    start(frame: ViatomPc80Frame) {
      ops.check();
      if (phase !== "armed") throw new ViatomError("busy");
      bytes = new Uint8Array(viatomPc80ScpBytes);
      transfer = structuredClone(frame);
      phase = "receiving";
      timer = setTimeout(() => fail(new ViatomError("deadline")), timeout);
    },
    push(frame: ViatomPc80Frame, receivedTimeMs: number) {
      ops.check();
      if (phase !== "receiving" || !bytes || !frame.payload.length)
        throw new ViatomError("format");
      const sequence = frame.payload[0],
        data = frame.payload.subarray(1);
      if (!data.length) {
        if (receivedBytes !== viatomPc80ScpBytes)
          throw new ViatomError("format");
        phase = "finishing";
        const end = structuredClone(frame);
        queue(async () => {
          const reader = openViatomPc80Recording(bytes!, o);
          let metadata;
          try {
            metadata = reader.metadata();
          } finally {
            reader.close();
          }
          if (
            !metadata.integrity.verified ||
            metadata.integrity.policy !== "require"
          )
            throw new ViatomError("format");
          await ops.ack(sequence);
          ops.check();
          download = {
            bytes: bytes!,
            metadata: {
              ...metadata,
              integrity: {
                ...metadata.integrity,
                verified: true,
                policy: "require",
              },
            },
            transportComplete: true,
            chunks,
            transfer: transfer!,
            end,
          };
          phase = "complete";
          clearTimeout(timer);
          resolve();
        });
        return;
      }
      if (
        chunks >= maxChunks ||
        receivedBytes + data.length > viatomPc80ScpBytes
      )
        throw new ViatomError("capacity");
      if (queued >= maxPending) throw new ViatomError("capacity");
      const offset = receivedBytes,
        index = chunks;
      bytes.set(data, offset);
      receivedBytes += data.length;
      chunks++;
      const event = {
        offset,
        index,
        total: viatomPc80ScpBytes,
        sequence,
        bytes: data.slice(),
        receivedTimeMs,
        frame: structuredClone(frame),
      };
      queue(async () => {
        if (o.onChunk) await ops.bounded(() => o.onChunk!(event));
        await ops.ack(sequence);
      });
    },
    progress(): ViatomPc80RecordingProgress {
      return {
        phase,
        receivedBytes,
        chunks,
        pendingChunks: queued,
        total: viatomPc80ScpBytes,
      };
    },
    async read(signal?: AbortSignal): Promise<ViatomPc80RecordingDownload> {
      ops.check();
      if (signal?.aborted) {
        const e = new ViatomError("aborted");
        fail(e);
        throw e;
      }
      let readTimer: ReturnType<typeof setTimeout> | undefined,
        abort: (() => void) | undefined;
      try {
        await Promise.race([
          done,
          new Promise<void>((_, r) => {
            readTimer = setTimeout(() => {
              const e = new ViatomError("deadline");
              fail(e);
              r(e);
            }, timeout);
            abort = () => {
              const e = new ViatomError("aborted");
              fail(e);
              r(e);
            };
            signal?.addEventListener("abort", abort, { once: true });
          }),
        ]);
        ops.check();
        if (!download) throw new ViatomError("closed");
        return structuredClone(download);
      } finally {
        clearTimeout(readTimer);
        if (abort) signal?.removeEventListener("abort", abort);
      }
    },
    close(error: unknown) {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      if (phase !== "complete") phase = "closed";
      reject(error);
      bytes = undefined;
      download = undefined;
    },
  };
}
