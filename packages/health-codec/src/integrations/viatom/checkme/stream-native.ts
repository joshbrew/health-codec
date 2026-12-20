import {openCommandGatt,type CommandGattLink}from"../../../transports/bluetooth/command-gatt.js";
import {ViatomError,viatomGatt}from"../types.js";
import {viatomBound}from"../codec.js";
import {viatomLinkOwners as owners}from"../ownership.js";
import {createCheckme43Decoder}from"./stream-codec.js";
import type {ViatomCheckmeStreamPortOptions,ViatomCheckmeStreamClose}from"./stream-types.js";
/** Private bounded acquisition engine;family wrappers snapshot policy and expose only their established controls. */
export function createCheckme43Stream<const P extends string,const R extends number,const C extends string,const K extends string,D>(
 input:ViatomCheckmeStreamPortOptions&{readonly profile:P;readonly sampleRateHz:R;readonly calibration:C;readonly headerByte3:"preserve"|number;readonly startup:"passive"|"request-byte01"},kind:K,decode:(raw:Uint8Array)=>D,
){
  const o = input,
    timeout = viatomBound(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = viatomBound(o.closeTimeoutMs ?? 2000, 1, 30000),
    max = viatomBound(o.maxBufferedFrames ?? 8, 1, 64),
    decoder = createCheckme43Decoder(o),
    life = new AbortController(),
    pending = new Set<Promise<unknown>>();
  if (o.signal?.aborted) throw new ViatomError("aborted");
  let link: CommandGattLink | undefined,
    owned = false,
    closed = false,
    readyDone = false,
    writing = false,
    failure: ViatomError | undefined,
    closing: Promise<ViatomCheckmeStreamClose> | undefined,
    received = 0,
    delivered = 0,
    writes = 0,
    discarded = 0,
    discardedPartial = 0;
  const queue: { raw: Uint8Array; receivedTimeMs: number }[] = [];
  const normalize = (e: unknown) =>
      e instanceof ViatomError ? e : new ViatomError("transport"),
    check = () => {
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
    void close();
  }
  async function bounded<T>(fn: () => T | Promise<T>) {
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
      const frames = decoder.push(bytes);
      received += frames.length;
      if (frames.length > max - queue.length) throw new ViatomError("capacity");
      for (const raw of frames) queue.push({ raw, receivedTimeMs });
    } catch (e) {
      fail(e);
    }
  }
  async function writeRequest() {
    if (writing) throw new ViatomError("busy");
    writing = true;
    try {
      check();
      const raw = Uint8Array.of(1);
      await bounded(() => link!.write(raw.slice()));
      check();
      writes++;
      return { raw, acknowledgement: "transport-write-only" as const };
    } catch (e) {
      fail(e);
      throw failure ?? normalize(e);
    } finally {
      writing = false;
    }
  }
  function close(): Promise<ViatomCheckmeStreamClose> {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    discarded += queue.length;
    discardedPartial = decoder.stats().pendingBytes;
    queue.length = 0;
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced: boolean, linkClosed: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({ forced, linkClosed, nativeAcquisitionStopped: false });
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
    if (o.startup === "request-byte01") await writeRequest();
    check();
    readyDone = true;
  })().catch((e) => {
    fail(e);
    throw failure ?? normalize(e);
  });
  void ready.catch(() => {});
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    async read() {
      await ready;
      check();
      const next = queue.shift();
      if (!next) return null;
      try {
        const data = decode(next.raw);
        return {
          kind,
          source: structuredClone(o.source),
          index: delivered++,
          receivedTimeMs: next.receivedTimeMs,
          data,
        };
      } catch (e) {
        fail(e);
        throw normalize(e);
      }
    },
    async requestStream() {
      await ready;
      check();
      return writeRequest();
    },
    metadata() {
      if (!readyDone) throw new ViatomError("closed");
      return structuredClone({
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        source: o.source,
        headerByte3: o.headerByte3,
        calibration: o.calibration,
        identity: "selected-device-only" as const,
        frameIntegrity: "not-established" as const,
        documentedSampleRateHz: o.sampleRateHz,
        startup: o.startup,
        readyScope:
          o.startup === "passive"
            ? ("subscribed" as const)
            : ("request-byte01-written" as const),
        failureCode: failure?.code ?? null,
      });
    },
    stats: () => ({
      receivedFrames: received,
      deliveredFrames: delivered,
      bufferedFrames: queue.length,
      pendingBytes: decoder.stats().pendingBytes,
      requestWrites: writes,
      discardedFrames: discarded,
      discardedPartialBytes: discardedPartial,
    }),
    close,
  });
}
