import { createSource } from "../../core/index.js";
import {
  GoDirectError,
  type GoDirectOptions,
  type GoDirectConnection,
  type GoDirectLink,
  type GoDirectCommand,
  type GoDirectCommands,
  type GoDirectReply,
  type GoDirectFrame,
  type GoDirectPacket,
  type GoDirectReading,
  type GoDirectCloseReport,
} from "./types.js";
import {
  goDirectInteger,
  goDirectMask,
  goDirectBytes,
  goDirectCommands,
  encodeGoDirectCommand,
  decodeGoDirectReply,
  createGoDirectDecoder,
} from "./codec.js";
import { openGoDirectTransport } from "./transport.js";
const owners = new WeakSet<GoDirectLink>();
/** Independent event-driven session. Discovery reads every available channel;acquisition is opt-in and carries no inferred hardware clock. */
export function createGoDirect(input: GoDirectOptions): GoDirectConnection {
  if (!input || typeof input !== "object") throw new GoDirectError("input");
  const options = {
    ...input,
    source: createSource(input.source),
    acquisition: input.acquisition
      ? { ...input.acquisition, channels: [...input.acquisition.channels] }
      : undefined,
    hid: input.hid ? { ...input.hid } : undefined,
  };
  if (
    typeof options.expectedDeviceId !== "string" ||
    !options.expectedDeviceId.length ||
    options.expectedDeviceId.length > 256 ||
    [options.openLink, options.device, options.hid].filter(Boolean).length !==
      1 ||
    (options.openLink && typeof options.openLink !== "function")
  )
    throw new GoDirectError("input");
  if (options.acquisition) {
    goDirectMask(options.acquisition.channels);
    goDirectInteger(options.acquisition.periodUs, 1);
  }
  const timeout = goDirectInteger(options.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = goDirectInteger(options.closeTimeoutMs ?? 2000, 1, 30000),
    capacity = goDirectInteger(options.maxQueuedPackets ?? 128, 1, 4096),
    byteCapacity = goDirectInteger(
      options.maxQueuedBytes ?? 1048576,
      1024,
      67108864,
    ),
    life = new AbortController(),
    decoder = createGoDirectDecoder();
  let link: GoDirectLink | undefined,
    claimed = false,
    closed = false,
    busy = false,
    initialized = false,
    counter = 255,
    sequence = 0,
    queuedBytes = 0,
    receivedPackets = 0,
    unsolicitedResponses = 0,
    collecting = false,
    mayBeCollecting = false,
    everStarted = false,
    period: number | undefined,
    failure: GoDirectError | undefined,
    closing: Promise<GoDirectCloseReport> | undefined,
    linkClosing: Promise<unknown> | undefined;
  let metadata: ReturnType<GoDirectConnection["metadata"]> | undefined,
    request:
      | {
          key: GoDirectCommand;
          counter: number;
          resolve: (f: GoDirectFrame) => void;
          reject: (e: GoDirectError) => void;
        }
      | undefined,
    waiter:
      | {
          resolve: (r: GoDirectReading) => void;
          reject: (e: GoDirectError) => void;
        }
      | undefined;
  const queue: { reading: GoDirectReading; size: number }[] = [],
    pending = new Set<Promise<unknown>>();
  const cancelRequest = () => {
    const r = request;
    request = undefined;
    r?.reject(failure ?? new GoDirectError("closed"));
  };
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const release = () =>
    link && claimed
      ? (linkClosing ??= Promise.resolve().then(() => link!.close()))
      : Promise.resolve();
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new GoDirectError("closed");
  };
  const fault = (e?: unknown) => {
    void close(e instanceof GoDirectError ? e : new GoDirectError("transport"));
  };
  const receive = (bytes: Uint8Array) => {
    if (closed && !request) return;
    try {
      decoder.feed(bytes, (packet) => {
        if (
          packet.kind === "response" &&
          request &&
          packet.command === goDirectCommands[request.key] &&
          packet.counter === request.counter
        ) {
          const r = request;
          request = undefined;
          r.resolve(packet);
          return;
        }
        if (closed) return;
        if (packet.kind === "response") unsolicitedResponses++;
        const reading: GoDirectReading = {
            source: options.source,
            sequence: sequence++,
            receivedTimeMs: Date.now(),
            packet,
          },
          size =
            packet.raw.length * 2 +
            1024 +
            (packet.kind === "measurements"
              ? packet.channels.reduce(
                  (n, c) => n + c.values.byteLength + 128,
                  0,
                )
              : 0);
        receivedPackets++;
        if (waiter) {
          const w = waiter;
          waiter = undefined;
          w.resolve(reading);
          return;
        }
        if (queue.length >= capacity || queuedBytes + size > byteCapacity)
          throw new GoDirectError("capacity");
        queue.push({ reading, size });
        queuedBytes += size;
      });
    } catch (e) {
      fault(e);
    }
  };
  async function wire<K extends GoDirectCommand>(
    key: K,
    args: GoDirectCommands[K],
  ): Promise<GoDirectReply<K>> {
    if (request) throw new GoDirectError("busy");
    counter = (counter - 1) & 255;
    const bytes = encodeGoDirectCommand(key, args, counter);
    let resolve!: (f: GoDirectFrame) => void,
      reject!: (e: GoDirectError) => void;
    const reply = new Promise<GoDirectFrame>((r, j) => {
      resolve = r;
      reject = j;
    });
    void reply.catch(() => {});
    request = { key, counter, resolve, reject };
    try {
      for (let at = 0; at < bytes.length; at += link!.maxWriteBytes) {
        if (life.signal.aborted) throw failure ?? new GoDirectError("closed");
        await link!.write(bytes.slice(at, at + link!.maxWriteBytes));
      }
      const frame = await reply;
      return decodeGoDirectReply(key, frame);
    } catch (e) {
      request?.reject(
        e instanceof GoDirectError ? e : new GoDirectError("transport"),
      );
      request = undefined;
      throw e;
    }
  }
  async function run<T>(work: () => Promise<T>, mutation = false): Promise<T> {
    check();
    if (busy) throw new GoDirectError("busy");
    busy = true;
    let dispatched = false,
      timer: ReturnType<typeof setTimeout> | undefined;
    let abort: () => void = () => {};
    const uncertain = () =>
      (mutation && dispatched) || (!initialized && mayBeCollecting);
    const stop = new Promise<never>((_, reject) => {
      abort = () =>
        reject(
          failure ??
            new GoDirectError("closed", uncertain() ? "unknown" : undefined),
        );
      life.signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => {
        const e = new GoDirectError(
          "deadline",
          uncertain() ? "unknown" : undefined,
        );
        fault(e);
        reject(e);
      }, timeout);
    });
    const task = track(
      Promise.resolve().then(() => {
        check();
        dispatched = true;
        return work();
      }),
    );
    try {
      return await Promise.race([task, stop]);
    } catch (e) {
      const original =
        e instanceof GoDirectError ? e : new GoDirectError("transport");
      const error = uncertain()
        ? new GoDirectError(original.code, "unknown")
        : original;
      fault(error);
      throw error;
    } finally {
      if (timer) clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
      void task.then(
        () => {
          busy = false;
        },
        () => {
          busy = false;
        },
      );
    }
  }
  function validateSelection(channels: readonly number[], periodUs: number) {
    const mask = goDirectMask(channels);
    goDirectInteger(periodUs, 1);
    if (!metadata) throw new GoDirectError("busy");
    for (const channel of channels) {
      const s = metadata.sensors.find((r) => r.data.channel === channel)?.data;
      if (
        !s ||
        !s.sensorId ||
        ![0, 1].includes(s.numericType) ||
        ![0, 1].includes(s.samplingMode)
      )
        throw new GoDirectError("unsupported");
      if (
        (s.mutualExclusionMask & mask & ~(2 ** channel)) !== 0 ||
        periodUs < s.minPeriodUs ||
        BigInt(periodUs) > s.maxPeriodUs
      )
        throw new GoDirectError("input");
    }
  }
  function update<K extends GoDirectCommand>(
    key: K,
    args: GoDirectCommands[K],
    reply: GoDirectReply<K>,
  ) {
    if (key === "setPeriod")
      period = (args as GoDirectCommands["setPeriod"]).periodUs;
    if (key === "startMeasurements" || key === "stopMeasurements") {
      const status = (reply.data as { status: number }).status;
      if (status !== 0) throw new GoDirectError("device");
      collecting = key === "startMeasurements";
      mayBeCollecting = collecting;
    }
    if (key === "initialize") {
      period = undefined;
      collecting = false;
    }
  }
  async function start(selection: {
    readonly channels: readonly number[];
    readonly periodUs: number;
  }) {
    const pinned = { ...selection, channels: [...selection.channels] };
    validateSelection(pinned.channels, pinned.periodUs);
    if (collecting) throw new GoDirectError("busy");
    return run(async () => {
      const set = await wire("setPeriod", { periodUs: pinned.periodUs });
      update("setPeriod", { periodUs: pinned.periodUs }, set);
      mayBeCollecting = true;
      everStarted = true;
      const r = await wire("startMeasurements", { channels: pinned.channels });
      update("startMeasurements", { channels: pinned.channels }, r);
      return r;
    }, true);
  }
  function close(error?: GoDirectError): Promise<GoDirectCloseReport> {
    if (closing) return closing;
    if (error) failure ??= error;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    waiter?.reject(failure ?? new GoDirectError("closed"));
    waiter = undefined;
    queue.length = 0;
    queuedBytes = 0;
    const hadPending = !!request || busy;
    request?.reject(failure ?? new GoDirectError("closed"));
    request = undefined;
    const cleanup = Promise.resolve().then(async () => {
      let stopped = false,
        forced = false;
      if (
        mayBeCollecting &&
        link &&
        claimed &&
        !hadPending &&
        !link.closed &&
        !decoder.pendingBytes
      ) {
        let t: ReturnType<typeof setTimeout> | undefined;
        try {
          const stop = wire("stopMeasurements", {});
          const r = await Promise.race([
            stop,
            new Promise<never>((_, reject) => {
              t = setTimeout(
                () => reject(new GoDirectError("deadline")),
                Math.min(1000, Math.max(1, Math.floor(closeTimeout / 2))),
              );
            }),
          ]);
          stopped = r.data.status === 0;
          if (stopped) {
            collecting = false;
            mayBeCollecting = false;
          }
        } catch {
        } finally {
          if (t) clearTimeout(t);
        }
      }
      life.abort();
      cancelRequest();
      try {
        const result = await release();
        if (
          result &&
          typeof result === "object" &&
          "forced" in result &&
          result.forced === true
        )
          forced = true;
      } catch {
        forced = true;
      }
      await Promise.allSettled([...pending]);
      if (link && claimed) {
        try {
          const result = await release();
          if (
            result &&
            typeof result === "object" &&
            "forced" in result &&
            result.forced === true
          )
            forced = true;
        } catch {
          forced = true;
        }
        if (link.closed !== true) forced = true;
        if (!forced) owners.delete(link);
      }
      return {
        partialFrame: decoder.pendingFrame(),
        forced,
        ...(failure ? { failure: failure.code } : {}),
        acquisitionOutcome: mayBeCollecting
          ? "unknown"
          : everStarted
            ? "stopped"
            : "not-started",
      } as GoDirectCloseReport;
    });
    closing = new Promise((resolve) => {
      const t = setTimeout(() => {
        life.abort();
        request?.reject(failure ?? new GoDirectError("closed"));
        request = undefined;
        void release().catch(() => {});
        resolve({
          partialFrame: decoder.pendingFrame(),
          forced: true,
          ...(failure ? { failure: failure.code } : {}),
          acquisitionOutcome: mayBeCollecting
            ? "unknown"
            : everStarted
              ? "stopped"
              : "not-started",
        });
      }, closeTimeout);
      void cleanup.then(
        (r) => {
          clearTimeout(t);
          resolve(r);
        },
        () => {
          clearTimeout(t);
          resolve({
            partialFrame: decoder.pendingFrame(),
            forced: true,
            failure: "transport",
            acquisitionOutcome: mayBeCollecting
              ? "unknown"
              : everStarted
                ? "stopped"
                : "not-started",
          });
        },
      );
    });
    return closing;
  }
  const aborted = () => fault(new GoDirectError("aborted"));
  options.signal?.addEventListener("abort", aborted, { once: true });
  const ready = run(async () => {
    link = await (options.openLink
      ? options.openLink(life.signal, fault)
      : openGoDirectTransport(options, life.signal, fault));
    if (owners.has(link)) throw new GoDirectError("ownership");
    owners.add(link);
    claimed = true;
    if (closed) {
      await release();
      throw failure ?? new GoDirectError("closed");
    }
    if (
      link.id !== options.expectedDeviceId ||
      link.closed ||
      typeof link.subscribe !== "function" ||
      typeof link.write !== "function" ||
      typeof link.close !== "function"
    )
      throw new GoDirectError("ownership");
    goDirectInteger(link.maxWriteBytes, 1, 63);
    await link.ready;
    check();
    await link.subscribe(receive);
    check();
    await wire("initialize", {});
    const status = await wire("getStatus", {}),
      info = await wire("getInfo", {}),
      available = await wire("getAvailableSensors", {}),
      defaults = await wire("getDefaultSensors", {});
    const sensors: GoDirectReply<"getSensorInfo">[] = [];
    for (const channel of available.data.channels) {
      check();
      const r = await wire("getSensorInfo", { channel });
      if (r.data.channel !== channel) throw new GoDirectError("format");
      sensors.push(r);
    }
    metadata = { status, info, available, defaults, sensors };
    if (options.acquisition) {
      validateSelection(
        options.acquisition.channels,
        options.acquisition.periodUs,
      );
      const p = await wire("setPeriod", {
        periodUs: options.acquisition.periodUs,
      });
      update("setPeriod", { periodUs: options.acquisition.periodUs }, p);
      mayBeCollecting = true;
      everStarted = true;
      const s = await wire("startMeasurements", {
        channels: options.acquisition.channels,
      });
      update(
        "startMeasurements",
        { channels: options.acquisition.channels },
        s,
      );
    }
    initialized = true;
  });
  void ready.catch(() => {});
  if (options.signal?.aborted) aborted();
  return {
    ready,
    source: options.source,
    get closed() {
      return closed;
    },
    metadata() {
      check();
      if (!metadata || !initialized) throw new GoDirectError("busy");
      return structuredClone(metadata);
    },
    command<K extends GoDirectCommand>(key: K, args: GoDirectCommands[K]) {
      check();
      if (!initialized) throw new GoDirectError("busy");
      const captured = structuredClone(args);
      encodeGoDirectCommand(key, captured, 0);
      const mutation = ![
        "getStatus",
        "getInfo",
        "getAvailableSensors",
        "getDefaultSensors",
        "getSensorInfo",
      ].includes(key);
      if (
        mutation &&
        collecting &&
        key !== "stopMeasurements" &&
        key !== "disconnect"
      )
        throw new GoDirectError("busy");
      if (key === "startMeasurements") {
        if (period === undefined) throw new GoDirectError("input");
        validateSelection(
          (captured as GoDirectCommands["startMeasurements"]).channels,
          period,
        );
      }
      return run(async () => {
        if (key === "startMeasurements") {
          mayBeCollecting = true;
          everStarted = true;
        }
        if (key === "initialize") counter = 255;
        const r = await wire(key, captured);
        update(key, captured, r);
        return r;
      }, mutation);
    },
    start,
    async next() {
      check();
      if (!initialized || waiter) throw new GoDirectError("busy");
      const item = queue.shift();
      if (item) {
        queuedBytes -= item.size;
        return item.reading;
      }
      return new Promise<GoDirectReading>((resolve, reject) => {
        waiter = { resolve, reject };
      });
    },
    stats: () => ({
      pendingFrameBytes: decoder.pendingBytes,
      queuedPackets: queue.length,
      queuedBytes,
      collecting,
      receivedPackets,
      unsolicitedResponses,
      ...(failure ? { failure: failure.code } : {}),
    }),
    close: () => close(),
  };
}
/** Await discovery;failure closes only the owned transport and returns a sanitized GoDirectError. */
export async function openGoDirect(options: GoDirectOptions) {
  const c = createGoDirect(options);
  try {
    await c.ready;
    return c;
  } catch (e) {
    await c.close();
    throw e;
  }
}
