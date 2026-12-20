import {
  openCommandGatt,
  type CommandGattLink,
} from "../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../transports/bluetooth/types.js";
import { ViatomError, viatomGatt } from "./types.js";
import { viatomBound } from "./codec.js";
import { viatomLinkOwners as owners } from "./ownership.js";
import { createViatomQueue } from "./bounded-queue.js";

export interface ViatomCommandFrame {
  readonly command?: number;
  readonly receivedTimeMs?: number;
  readonly raw?: Uint8Array;
  readonly payload?: Uint8Array;
}
type Exchange<F> = (
  command: number,
  body?: Uint8Array,
  sequence?: number,
) => Promise<F>;
/** Internal owned command/push lifecycle. Protocol facades own wire encoding,matching and payload/status policy.
 * One pending request and one public operation;push acceptance is explicit and bounded by the facade.
 */
export function createViatomCommandSession<
  F extends ViatomCommandFrame,
>(input: {
  readonly decoder: {
    push(bytes: Uint8Array, channel?: string): readonly F[];
    readonly bufferedBytes: number;
    readonly reset?: () => void;
  };
  readonly encode: (
    command: number,
    sequence: number,
    body: Uint8Array,
  ) => Uint8Array | Promise<Uint8Array>;
  /** Optional ordered async frame transform;plaintext callers retain the synchronous receive path. */
  readonly transformFrame?: (frame: F) => F | Promise<F>;
  readonly frameBytes?: (frame: F) => number;
  readonly maxPendingFrames?: number;
  readonly maxPendingBytes?: number;
  readonly sensitiveCommands?: readonly number[];
  /** Returns false when owned backend disposal was not acknowledged. Covered by the close deadline. */
  readonly dispose?: () => Promise<boolean>;
  readonly matches: (frame: F, sequence: number) => boolean;
  readonly validate: (frame: F) => void;
  readonly onUnsolicited?: (frame: F) => boolean;
  readonly rejectPartialWithoutRequest?: boolean;
  readonly expectedDeviceId: string;
  /** Optional family-specific GATT;facades pin their reviewed protocol instead of accepting caller overrides. */
  readonly protocol?: Parameters<typeof openCommandGatt>[0]["protocol"];
  readonly device?: DeviceHandle;
  readonly openLink?: (
    signal: AbortSignal,
    fail: (error?: unknown) => void,
  ) => CommandGattLink | Promise<CommandGattLink>;
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly writePauseMs?: number;
  readonly initialSequence?: number;
  readonly initialize: (exchange: Exchange<F>) => Promise<void>;
}) {
  const o = {
    ...input,
    protocol: input.protocol ? { ...input.protocol } : viatomGatt.oxy,
  };
  if (
    typeof o.expectedDeviceId !== "string" ||
    !o.expectedDeviceId ||
    o.expectedDeviceId.length > 256 ||
    [o.device, o.openLink].filter(Boolean).length !== 1 ||
    typeof o.initialize !== "function" ||
    (o.openLink !== undefined && typeof o.openLink !== "function") ||
    typeof o.encode !== "function" ||
    typeof o.matches !== "function" ||
    typeof o.validate !== "function" ||
    !o.decoder ||
    typeof o.decoder.push !== "function" ||
    (o.onUnsolicited !== undefined && typeof o.onUnsolicited !== "function")
  )
    throw new ViatomError("input");
  const timeout = viatomBound(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = viatomBound(o.closeTimeoutMs ?? 2000, 1, 30000),
    pause = viatomBound(o.writePauseMs ?? 0, 0, 1000),
    decoder = o.decoder,
    life = new AbortController(),
    pending = new Set<Promise<unknown>>(),
    transformCapacity = viatomBound(o.maxPendingFrames ?? 32, 1, 4096),
    transformBudget = viatomBound(o.maxPendingBytes ?? 1048576, 1, 67108864),
    transforms = o.transformFrame
      ? createViatomQueue<{ frame: F; bytes: number }>(transformCapacity)
      : undefined,
    sensitive = new Set(o.sensitiveCommands ?? []);
  if (
    (o.transformFrame !== undefined &&
      (typeof o.transformFrame !== "function" ||
        typeof o.frameBytes !== "function")) ||
    (o.dispose !== undefined && typeof o.dispose !== "function") ||
    [...sensitive].some((n) => !Number.isInteger(n) || n < 0 || n > 255)
  )
    throw new ViatomError("input");
  let transforming = false,
    inFlightBytes = 0,
    pendingTransformFrames = 0,
    pendingTransformBytes = 0;
  if (o.signal?.aborted) throw new ViatomError("aborted");
  let sequence = viatomBound(o.initialSequence ?? 0, 0, 254),
    link: CommandGattLink | undefined,
    owned = false,
    closed = false,
    busy = false,
    frames = 0,
    failure: ViatomError | undefined,
    closing: Promise<{ forced: boolean; linkClosed: boolean }> | undefined,
    request:
      | {
          command: number;
          sequence: number;
          resolve: (frame: F) => void;
          reject: (error: ViatomError) => void;
        }
      | undefined;
  const normalize = (e: unknown) =>
    e instanceof ViatomError ? e : new ViatomError("transport");
  const check = () => {
    if (closed)
      throw (
        failure ?? new ViatomError(o.signal?.aborted ? "aborted" : "closed")
      );
  };
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const fail = (e?: unknown) => {
    failure ??= e ? normalize(e) : new ViatomError("transport");
    request?.reject(failure);
    void close();
  };
  async function bounded<T>(fn: () => Promise<T>, ms = timeout): Promise<T> {
    check();
    let timer: ReturnType<typeof setTimeout> | undefined,
      cancelled: (() => void) | undefined;
    try {
      return await Promise.race([
        track(
          Promise.resolve().then(() => {
            check();
            return fn();
          }),
        ),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            failure ??= new ViatomError("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise<never>((_, reject) => {
          cancelled = () =>
            reject(
              failure ??
                new ViatomError(o.signal?.aborted ? "aborted" : "closed"),
            );
          life.signal.addEventListener("abort", cancelled, { once: true });
          if (life.signal.aborted) cancelled();
        }),
      ]);
    } finally {
      clearTimeout(timer);
      if (cancelled) life.signal.removeEventListener("abort", cancelled);
    }
  }
  const eraseSensitive = (frame: F) => {
    if (sensitive.has(frame.command ?? -1)) {
      frame.payload?.fill(0);
      frame.raw?.fill(0);
    }
  };
  function deliver(stamped: F) {
    check();
    const r = request;
    if (r && stamped.command === r.command) {
      if (!o.matches(stamped, r.sequence)) throw new ViatomError("ownership");
      o.validate(stamped);
      request = undefined;
      r.resolve(stamped);
    } else if (!o.onUnsolicited?.(stamped)) throw new ViatomError("ownership");
  }
  /** One drain promise,not a promise per incoming notification;in-flight frames count against admission bounds. */
  async function drainTransforms() {
    if (transforming || closed) return;
    transforming = true;
    try {
      while (!closed) {
        const slot = transforms!.shift();
        if (!slot) break;
        inFlightBytes = slot.bytes;
        try {
          const frame = await bounded(async () =>
            o.transformFrame!(slot.frame),
          );
          check();
          deliver(frame);
        } catch (e) {
          eraseSensitive(slot.frame);
          throw e;
        } finally {
          pendingTransformFrames--;
          pendingTransformBytes -= slot.bytes;
          inFlightBytes = 0;
        }
      }
    } catch (e) {
      fail(e);
    } finally {
      transforming = false;
    }
  }
  function receive(
    bytes: Uint8Array,
    nativeReceiptTimeMs?: number,
    channel?: string,
  ) {
    if (closed) return;
    const receivedTimeMs = nativeReceiptTimeMs ?? Date.now();
    let parsed: readonly F[] = [];
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError("input");
      parsed = decoder.push(bytes, channel);
      for (const frame of parsed) {
        frames++;
        const stamped = { ...frame, receivedTimeMs };
        if (transforms) {
          const charge = o.frameBytes!(stamped);
          if (!Number.isSafeInteger(charge) || charge < 1)
            throw new ViatomError("input");
          if (
            pendingTransformFrames >= transformCapacity ||
            charge > transformBudget - pendingTransformBytes
          )
            throw new ViatomError("capacity");
          transforms.push({ frame: stamped, bytes: charge });
          pendingTransformFrames++;
          pendingTransformBytes += charge;
        } else deliver(stamped);
      }
      if (transforms) void drainTransforms();
      if (
        (o.rejectPartialWithoutRequest ?? true) &&
        !request &&
        decoder.bufferedBytes
      )
        throw new ViatomError("ownership");
    } catch (e) {
      for (const frame of parsed) eraseSensitive(frame);
      fail(e);
    }
  }
  function waitPause() {
    return track(
      new Promise<void>((resolve, reject) => {
        const finish = () => {
            clearTimeout(timer);
            life.signal.removeEventListener("abort", abort);
            resolve();
          },
          abort = () => {
            clearTimeout(timer);
            life.signal.removeEventListener("abort", abort);
            reject(failure ?? new ViatomError("closed"));
          },
          timer = setTimeout(finish, pause);
        life.signal.addEventListener("abort", abort, { once: true });
        if (life.signal.aborted) abort();
      }),
    );
  }
  async function writePacket(bytes: Uint8Array, sensitive = false) {
    const width = Math.min(20, link!.maxWriteBytes);
    for (let p = 0; p < bytes.length; p += width) {
      check();
      const part = bytes.slice(p, p + width);
      try {
        await track(link!.write(part));
      } finally {
        if (sensitive) part.fill(0);
      }
      if (p + width < bytes.length && pause) await waitPause();
    }
  }
  /** Internal send for protocols whose response is a bounded multi-frame stream,not one reply. */
  async function send(command: number, body = new Uint8Array()) {
    check();
    if (request) throw new ViatomError("busy");
    const seq = sequence;
    sequence = (sequence + 1) % 255;
    let bytes: Uint8Array | undefined;
    try {
      await bounded(async () => {
        try {
          bytes = await o.encode(command, seq, body);
          await writePacket(bytes, sensitive.has(command));
        } finally {
          if (sensitive.has(command)) bytes?.fill(0);
        }
      });
    } finally {
      if (sensitive.has(command)) bytes?.fill(0);
    }
    check();
    return { raw: bytes!, acknowledgement: "transport-write-only" as const };
  }
  const exchange: Exchange<F> = async (
    command,
    body = new Uint8Array(),
    override,
  ) => {
    check();
    if (request) throw new ViatomError("busy");
    const seq =
      override === undefined ? sequence : viatomBound(override, 0, 255);
    if (override === undefined) sequence = (sequence + 1) % 255;
    let bytes: Uint8Array | undefined;
    const result = await bounded(async () => {
      try {
        bytes = await o.encode(command, seq, body);
        check();
        let resolve!: (frame: F) => void, reject!: (error: ViatomError) => void;
        const reply = new Promise<F>((a, b) => {
          resolve = a;
          reject = b;
        });
        void reply.catch(() => {});
        request = { command, sequence: seq, resolve, reject };
        await writePacket(bytes, sensitive.has(command));
        return await reply;
      } finally {
        request = undefined;
        if (sensitive.has(command)) bytes?.fill(0);
      }
    });
    check();
    return result;
  };
  const abort = () => {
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
              protocol: o.protocol,
              Error: ViatomError,
            },
            life.signal,
            fail,
          ));
      if (closed) {
        if (
          candidate &&
          typeof candidate.close === "function" &&
          !owners.has(candidate)
        )
          await candidate.close();
        throw new ViatomError("closed");
      }
      return candidate;
    });
    if (!link || typeof link !== "object" || typeof link.close !== "function")
      throw new ViatomError("input");
    if (owners.has(link)) throw new ViatomError("ownership");
    owners.add(link);
    owned = true;
    if (
      typeof link.subscribe !== "function" ||
      typeof link.write !== "function" ||
      typeof link.closed !== "boolean"
    )
      throw new ViatomError("input");
    if (link.closed) throw new ViatomError("ownership");
    if (link.id !== o.expectedDeviceId) throw new ViatomError("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded(() => link!.ready);
    await bounded(() => link!.subscribe(receive));
    await o.initialize(exchange);
    check();
  })().catch((e) => {
    throw normalize(e);
  });
  void ready.catch(fail);
  function close() {
    if (closing) return closing;
    closed = true;
    decoder.reset?.();
    if (transforms) {
      let slot;
      while ((slot = transforms.shift())) eraseSensitive(slot.frame);
      pendingTransformFrames = inFlightBytes ? 1 : 0;
      pendingTransformBytes = inFlightBytes;
    }
    o.signal?.removeEventListener("abort", abort);
    request?.reject(
      failure ?? new ViatomError(o.signal?.aborted ? "aborted" : "closed"),
    );
    request = undefined;
    closing = new Promise<{ forced: boolean; linkClosed: boolean }>(
      (resolve) => {
        let done = false;
        const finish = (forced: boolean, linkClosed: boolean) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve({ forced, linkClosed });
          },
          timer = setTimeout(() => {
            if (owned || !link) life.abort();
            void Promise.resolve()
              .then(() => o.dispose?.())
              .catch(() => {});
            if (owned) void link?.close().catch(() => {});
            finish(true, false);
          }, closeTimeout);
        void Promise.resolve()
          .then(async () => {
            if (owned || !link) life.abort();
            const disposal = o.dispose
              ? Promise.resolve()
                  .then(() => o.dispose!())
                  .catch(() => false)
              : undefined;
            let forced = false,
              linkClosed = false;
            if (owned && link) {
              try {
                const r = await link.close();
                forced = r.forced !== false;
                linkClosed = !forced && link.closed;
              } catch {
                forced = true;
              }
            }
            if (linkClosed) {
              await Promise.allSettled([...pending]);
              if (!done) owners.delete(link!);
            } else if (!link && pending.size) forced = true;
            if (disposal && !(await disposal)) forced = true;
            finish(forced, linkClosed);
          })
          .catch(() => finish(true, false));
      },
    );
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
      const result = await fn();
      check();
      return result;
    } catch (e) {
      void close();
      throw normalize(e);
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    exchange,
    send,
    signal: life.signal,
    operation,
    bounded,
    fail,
    check,
    close,
    stats: () => ({
      frames,
      ...(transforms ? { pendingTransformFrames, pendingTransformBytes } : {}),
    }),
  });
}
