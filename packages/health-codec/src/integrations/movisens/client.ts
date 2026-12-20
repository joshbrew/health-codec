import { createSource } from "../../core/index.js";
import {
  decodeMovisens,
  encodeMovisens,
  movisensBytes,
  movisensInteger,
  movisensSpec,
} from "./codec.js";
import { movisensGattLink } from "./gatt.js";
import {
  MovisensError,
  type MovisensOptions,
  type MovisensKey,
  type MovisensLink,
  type MovisensReading,
  type MovisensConnection,
  type MovisensReadableKey,
  type MovisensWritableKey,
  type MovisensValues,
  type MovisensCloseReport,
  type MovisensStreamKey,
} from "./types.js";
const owners = new WeakSet<MovisensLink>();
/** Immediate owned connection with explicit readiness;allows the common coordinator to cancel setup while native I/O is pending. */
export function createMovisens<const W extends boolean = false>(
  input: MovisensOptions<W>,
): MovisensConnection<W> {
  const options = {
      ...input,
      subscriptions: [...input.subscriptions],
      source: createSource(input.source),
    },
    source = options.source;
  if (
    !["docs-1.15", "gattlib-5"].includes(options.protocol) ||
    typeof options.expectedDeviceId !== "string" ||
    !options.expectedDeviceId.length ||
    options.expectedDeviceId.length > 256 ||
    options.subscriptions.length > 32 ||
    new Set(options.subscriptions).size !== options.subscriptions.length ||
    (options.allowWrites !== undefined &&
      typeof options.allowWrites !== "boolean") ||
    !!options.openLink === !!options.device
  )
    throw new MovisensError("input");
  if (options.openLink && typeof options.openLink !== "function")
    throw new MovisensError("input");
  const specs = options.subscriptions.map((k) => {
    const s = movisensSpec(k, options.protocol);
    if (
      !(s.permissions as readonly string[]).some(
        (p) => p === "notify" || p === "indicate",
      )
    )
      throw new MovisensError("input");
    return s;
  });
  if (
    specs.some((s) => "periodSeconds" in s) &&
    !["new-measurement", "resume-same-set"].includes(
      options.bufferedHistory ?? "",
    )
  )
    throw new MovisensError("input");
  const timeout = movisensInteger(options.timeoutMs ?? 10000, 1, 300000),
    closeTimeout = movisensInteger(options.closeTimeoutMs ?? 2000, 1, 30000),
    maxCount = movisensInteger(options.maxQueuedReadings ?? 256, 1, 1024),
    maxBytes = movisensInteger(
      options.maxQueuedBytes ?? 8388608,
      1024,
      67108864,
    ),
    maxPacket = movisensInteger(options.maxPacketBytes ?? 4096, 1, 65536),
    life = new AbortController();
  let closed = false,
    busy = false,
    initialized = false,
    link: MovisensLink | undefined,
    claimed = false,
    closing: Promise<MovisensCloseReport> | undefined,
    failure: MovisensError | undefined,
    sequence = 0,
    queuedBytes = 0,
    notifications = 0,
    reads = 0;
  let linkClosing: Promise<unknown> | undefined,
    waiter:
      | {
          resolve: (r: MovisensReading) => void;
          reject: (e: MovisensError) => void;
        }
      | undefined;
  const release = () =>
    link && claimed
      ? (linkClosing ??= Promise.resolve().then(() => link!.close()))
      : Promise.resolve();
  const queue: { reading: MovisensReading; bytes: number }[] = [],
    expected = new Map<MovisensKey, number>(),
    pending = new Set<Promise<unknown>>();
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const close = (error?: MovisensError): Promise<MovisensCloseReport> => {
    if (closing) return closing;
    if (error) failure ??= error;
    closed = true;
    waiter?.reject(failure ?? new MovisensError("closed"));
    waiter = undefined;
    life.abort();
    options.signal?.removeEventListener("abort", aborted);
    queue.length = 0;
    queuedBytes = 0;
    const cleanup = (async () => {
      let forced = false;
      if (link && claimed) {
        try {
          const r = await release();
          if (r && typeof r === "object" && "forced" in r && r.forced === true)
            forced = true;
        } catch {
          forced = true;
          failure ??= new MovisensError("transport");
        }
      }
      await Promise.allSettled([...pending]);
      if (link && claimed) {
        try {
          const r = await release();
          if (r && typeof r === "object" && "forced" in r && r.forced === true)
            forced = true;
        } catch {
          forced = true;
        }
        // A returned callback alone does not confirm that the native session closed.
        if (link.closed !== true) forced = true;
        if (!forced) owners.delete(link);
      }
      return { forced, ...(failure ? { failure: failure.code } : {}) };
    })();
    closing = new Promise((resolve) => {
      const t = setTimeout(
        () =>
          resolve({
            forced: true,
            ...(failure ? { failure: failure.code } : {}),
          }),
        closeTimeout,
      );
      cleanup.then(
        (r) => {
          clearTimeout(t);
          resolve(r);
        },
        () => {
          clearTimeout(t);
          resolve({ forced: true, failure: "transport" });
        },
      );
    });
    return closing;
  };
  const aborted = () => {
    void close(new MovisensError("aborted"));
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new MovisensError("closed");
  };
  const call = async <T>(fn: () => Promise<T>, write = false): Promise<T> => {
    check();
    if (busy) throw new MovisensError("busy");
    busy = true;
    let timer: ReturnType<typeof setTimeout> | undefined,
      stop: () => void = () => {},
      dispatched = false;
    const until = performance.now() + timeout;
    const stopped = new Promise<never>((_, reject) => {
      stop = () =>
        reject(
          failure ??
            new MovisensError(
              "closed",
              write && dispatched ? "unknown" : undefined,
            ),
        );
      life.signal.addEventListener("abort", stop, { once: true });
      timer = setTimeout(() => {
        const e = new MovisensError(
          "deadline",
          write && dispatched ? "unknown" : undefined,
        );
        failure ??= e;
        void close(e);
        reject(e);
      }, timeout);
    });
    const work = track(
      Promise.resolve().then(async () => {
        check();
        dispatched = true;
        const value = await fn();
        check();
        if (performance.now() >= until)
          throw new MovisensError("deadline", write ? "unknown" : undefined);
        return value;
      }),
    );
    try {
      return await Promise.race([work, stopped]);
    } catch (e) {
      const original =
          e instanceof MovisensError ? e : new MovisensError("transport"),
        clean =
          write && dispatched
            ? new MovisensError(original.code, "unknown")
            : original;
      void close(clean);
      throw clean;
    } finally {
      if (timer) clearTimeout(timer);
      life.signal.removeEventListener("abort", stop);
      work.then(
        () => {
          busy = false;
        },
        () => {
          busy = false;
        },
      );
    }
  };
  const reading = <K extends MovisensKey>(
    key: K,
    bytes: Uint8Array,
    method: MovisensReading["method"],
  ): MovisensReading<K> => {
    check();
    const decoded = decodeMovisens(
        key,
        movisensBytes(bytes, maxPacket),
        options.protocol,
      ),
      first = decoded.timestamp0Seconds,
      period = decoded.periodSeconds,
      prior = expected.get(key);
    let continuity: MovisensReading["continuity"] = { kind: "clockless" };
    if (first !== undefined && period !== undefined && decoded.samples.length) {
      continuity =
        prior === undefined
          ? { kind: "first" }
          : {
              kind:
                first === prior
                  ? "contiguous"
                  : first > prior
                    ? "gap"
                    : "overlap",
              expectedSeconds: prior,
              deltaSeconds: first - prior,
            };
      expected.set(
        key,
        Math.max(prior ?? 0, first + decoded.samples.length * period),
      );
    }
    return {
      source,
      sequence: sequence++,
      key,
      method,
      receivedTimeMs: Date.now(),
      decoded,
      continuity,
    };
  };
  const receive = (key: MovisensStreamKey, bytes: Uint8Array) => {
    if (closed) return;
    try {
      const r = reading(
          key,
          bytes,
          "periodSeconds" in movisensSpec(key, options.protocol)
            ? "indication"
            : "notification",
        ),
        size =
          r.decoded.raw.length +
          r.decoded.samples.length *
            (128 + movisensSpec(key, options.protocol).fields.length * 64) +
          1024;
      if (waiter) {
        const w = waiter;
        waiter = undefined;
        notifications++;
        w.resolve(r);
        return;
      }
      if (queue.length >= maxCount || queuedBytes + size > maxBytes)
        throw new MovisensError("capacity");
      queue.push({ reading: r, bytes: size });
      queuedBytes += size;
      notifications++;
    } catch (e) {
      void close(
        e instanceof MovisensError ? e : new MovisensError("transport"),
      );
    }
  };
  const ready = call(async () => {
    link = await (options.openLink
      ? options.openLink(life.signal, (e) => {
          void close(
            e instanceof MovisensError ? e : new MovisensError("transport"),
          );
        })
      : movisensGattLink(options, life.signal, (e) => {
          void close(
            e instanceof MovisensError ? e : new MovisensError("transport"),
          );
        }));
    if (owners.has(link)) throw new MovisensError("ownership");
    owners.add(link);
    claimed = true;
    if (closed) {
      await release();
      throw failure ?? new MovisensError("closed");
    }
    if (
      link.id !== options.expectedDeviceId ||
      !["unprotected", "host-authenticated"].includes(link.security) ||
      (options.protocol === "gattlib-5" &&
        link.security !== "host-authenticated") ||
      link.closed ||
      typeof link.read !== "function" ||
      typeof link.subscribe !== "function" ||
      typeof link.close !== "function"
    )
      throw new MovisensError("security");
    movisensInteger(link.maxWriteBytes, 1, 65536);
    await link.ready;
    check();
    for (let i = 0; i < options.subscriptions.length; i++) {
      check();
      const key = options.subscriptions[i],
        spec = specs[i];
      await link.subscribe(
        spec,
        "periodSeconds" in spec ? "indicate" : "notify",
        (bytes) => receive(key, bytes),
      );
    }
    initialized = true;
  });
  void ready.catch(() => {});
  const session = {
    source,
    protocol: options.protocol,
    subscriptions: Object.freeze([...options.subscriptions]),
    ready,
    get closed() {
      return closed;
    },
    async read<K extends MovisensReadableKey>(
      key: K,
    ): Promise<MovisensReading<K>> {
      const s = movisensSpec(key, options.protocol);
      if (!(s.permissions as readonly string[]).includes("read"))
        throw new MovisensError("unsupported");
      if (!initialized) {
        check();
        throw new MovisensError("busy");
      }
      return call(async () => {
        const bytes = await link!.read(s);
        reads++;
        return reading(key, bytes, "read");
      });
    },
    async next() {
      check();
      if (!initialized || waiter) throw new MovisensError("busy");
      const item = queue.shift();
      if (item) {
        queuedBytes -= item.bytes;
        return item.reading;
      }
      return new Promise<MovisensReading>((resolve, reject) => {
        waiter = { resolve, reject };
      });
    },
    async pull() {
      check();
      if (!initialized || waiter) throw new MovisensError("busy");
      const item = queue.shift();
      if (!item) return null;
      queuedBytes -= item.bytes;
      return item.reading;
    },
    stats: () => ({
      queuedReadings: queue.length,
      queuedBytes,
      notifications,
      reads,
      ...(failure ? { failure: failure.code } : {}),
    }),
    close: () => close(),
  };
  if (options.signal?.aborted) aborted();
  if (options.allowWrites === true)
    return Object.defineProperty(session, "write", {
      value: <K extends MovisensWritableKey>(
        key: K,
        values: MovisensValues<K>,
      ) => {
        const bytes = encodeMovisens(key, values, options.protocol),
          spec = movisensSpec(key, options.protocol);
        if (!initialized) {
          check();
          throw new MovisensError("busy");
        }
        if (bytes.length > link!.maxWriteBytes)
          throw new MovisensError("capacity");
        return call(async () => {
          await link!.write(spec, bytes);
          return {
            key,
            raw: bytes,
            transportAccepted: true as const,
            sensorOutcome: "not-confirmed" as const,
          };
        }, true);
      },
    }) as unknown as MovisensConnection<W>;
  return session as MovisensConnection<W>;
}
/** Explicit native setup;no measurement/time/delete/security writes are performed automatically. */
export async function openMovisens<const W extends boolean = false>(
  options: MovisensOptions<W>,
) {
  const c = createMovisens(options);
  try {
    await c.ready;
    return c;
  } catch (e) {
    await c.close();
    throw e;
  }
}
