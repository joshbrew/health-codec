import { createSource } from "../../core/index.js";
import { openCommandGatt } from "../../transports/bluetooth/command-gatt.js";
import type { DeviceBluetooth } from "../../transports/bluetooth/types.js";
import {
  MetaWearError,
  type MetaWearOptions,
  type MetaWearConnection,
  type MetaWearLink,
  type MetaWearReading,
  type MetaWearContext,
  type MetaWearModule,
  type MetaWearCloseReport,
  type MetaWearTemperature,
  type MetaWearBattery,
} from "./types.js";
import {
  decodeMetaWearPacket,
  encodeMetaWearRegister,
  metaWearDiscovery,
  metaWearInteger,
  metaWearProtocol,
} from "./codec.js";
import {
  snapshotMetaWearAcquisition,
  createMetaWearPlan,
  type MetaWearPlan,
} from "./plan.js";
const owners = new WeakSet<MetaWearLink>();
/** Call inside a browser/native user gesture. Secure context and platform Bluetooth permission are required. Chooser is never run implicitly during setup. */
export function requestMetaWearDevice(bluetooth?: DeviceBluetooth) {
  const api =
    bluetooth ??
    (typeof navigator === "undefined"
      ? undefined
      : (navigator as Navigator & { bluetooth?: DeviceBluetooth }).bluetooth);
  if (!api) throw new MetaWearError("unsupported");
  return api.requestDevice({
    filters: [{ services: [metaWearProtocol.service] }],
    optionalServices: [
      metaWearProtocol.service,
      "0000180a-0000-1000-8000-00805f9b34fb",
    ],
  });
}
/** Independent protocol session. No vendor SDK,workers,backend or timer is loaded at import. One bounded register transaction and one demand reader;no reconnect/retry. */
export function createMetaWear(input: MetaWearOptions): MetaWearConnection {
  if (
    !input ||
    input.profile !== "metawear-1" ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId.length ||
    input.expectedDeviceId.length > 256 ||
    [input.openLink, input.device].filter(Boolean).length !== 1 ||
    (input.openLink && typeof input.openLink !== "function")
  )
    throw new MetaWearError("input");
  const options = {
      ...input,
      source: createSource(input.source),
      acquisition: snapshotMetaWearAcquisition(input.acquisition),
    },
    timeout = metaWearInteger(options.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = metaWearInteger(options.closeTimeoutMs ?? 2000, 1, 30000),
    capacity = metaWearInteger(options.maxQueuedPackets ?? 128, 1, 4096),
    life = new AbortController();
  if (options.source.deviceId !== options.expectedDeviceId)
    throw new MetaWearError("ownership");
  const ring: (MetaWearReading | undefined)[] = new Array(capacity),
    pending = new Set<Promise<unknown>>();
  let link: MetaWearLink | undefined,
    claimed = false,
    closed = false,
    initialized = false,
    commandBusy = false,
    readerBusy = false,
    started = false,
    manualWrites = false,
    sequence = 0,
    receivedPackets = 0,
    unsolicitedReads = 0,
    head = 0,
    size = 0,
    context: MetaWearContext = {},
    modules: MetaWearModule[] = [],
    plan: MetaWearPlan | undefined,
    failure: MetaWearError | undefined,
    closing: Promise<MetaWearCloseReport> | undefined;
  let waiter:
    | { resolve: (r: MetaWearReading) => void; reject: (e: unknown) => void }
    | undefined;
  let request:
    | {
        module: number;
        register: number;
        id?: number;
        resolve: (r: MetaWearReading) => void;
        reject: (e: unknown) => void;
      }
    | undefined;
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new MetaWearError("closed");
  };
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const limit = <T>(p: Promise<T>): Promise<T> =>
    new Promise((resolve, reject) => {
      const fail = (e: unknown) => {
        clearTimeout(timer);
        life.signal.removeEventListener("abort", abort);
        reject(e);
      };
      const abort = () => fail(failure ?? new MetaWearError("closed"));
      const timer = setTimeout(() => {
        const e = new MetaWearError("deadline");
        fail(e);
        void close(e);
      }, timeout);
      life.signal.addEventListener("abort", abort, { once: true });
      p.then((v) => {
        clearTimeout(timer);
        life.signal.removeEventListener("abort", abort);
        resolve(v);
      }, fail);
      if (life.signal.aborted) abort();
    });
  const receive = (raw: Uint8Array) => {
    if (closed) return;
    try {
      const reading: MetaWearReading = {
        source: options.source,
        sequence: sequence++,
        receivedTimeMs: Date.now(),
        clock: { kind: "unspecified" },
        packet: decodeMetaWearPacket(raw, context),
      };
      receivedPackets++;
      const p = reading.packet;
      if (
        request &&
        p.module === request.module &&
        p.register === request.register &&
        (request.id === undefined || p.raw[2] === request.id)
      ) {
        const r = request;
        request = undefined;
        r.resolve(reading);
        return;
      }
      if (p.register & 128) unsolicitedReads++;
      if (waiter) {
        const w = waiter;
        waiter = undefined;
        w.resolve(reading);
        return;
      }
      if (size === capacity) throw new MetaWearError("capacity");
      ring[(head + size) % capacity] = reading;
      size++;
    } catch (e) {
      void close(e instanceof MetaWearError ? e : new MetaWearError("format"));
    }
  };
  const send = async (bytes: Uint8Array) => {
    check();
    await limit(
      track(
        Promise.resolve().then(() => {
          check();
          return link!.write(bytes);
        }),
      ),
    );
    check();
  };
  const transact = async (
    module: number,
    register: number,
    data: Uint8Array = new Uint8Array(),
  ): Promise<MetaWearReading> => {
    check();
    const bytes = encodeMetaWearRegister(module, register, data);
    if (request) throw new MetaWearError("busy");
    let resolve!: (r: MetaWearReading) => void, reject!: (e: unknown) => void;
    const reply = new Promise<MetaWearReading>((a, b) => {
      resolve = a;
      reject = b;
    });
    request = {
      module,
      register,
      id: module === 4 && (register & 63) === 1 ? data[0] : undefined,
      resolve,
      reject,
    };
    void reply.catch(() => {});
    try {
      await send(bytes);
      return await limit(reply);
    } finally {
      if (request?.resolve === resolve) request = undefined;
    }
  };
  const serialized = async <T>(work: () => Promise<T>) => {
    await ready;
    check();
    if (commandBusy) throw new MetaWearError("busy");
    commandBusy = true;
    try {
      return await work();
    } catch (e) {
      if (
        e instanceof MetaWearError &&
        ["input", "busy", "unsupported"].includes(e.code)
      )
        throw e;
      const f = e instanceof MetaWearError ? e : new MetaWearError("transport");
      void close(f);
      throw f;
    } finally {
      commandBusy = false;
    }
  };
  async function close(error?: MetaWearError): Promise<MetaWearCloseReport> {
    if (closing) return closing;
    closed = true;
    failure = error ?? failure;
    options.signal?.removeEventListener("abort", abort);
    waiter?.reject(failure ?? new MetaWearError("closed"));
    waiter = undefined;
    request?.reject(failure ?? new MetaWearError("closed"));
    request = undefined;
    ring.fill(undefined);
    size = 0;
    closing = (async () => {
      let finished = false,
        forced = false,
        timedOut = false,
        stop: MetaWearCloseReport["stop"] =
          started || manualWrites ? "unknown" : "not-started",
        pendingOperations = 0;
      const cleanup = (async () => {
        try {
          await Promise.allSettled([...pending]);
          if (link && claimed && !link.closed && started && plan) {
            for (const bytes of plan.stop) await link.write(bytes);
            stop = "unacknowledged";
          }
        } catch {
          forced = true;
        } finally {
          life.abort();
          if (link && claimed) {
            try {
              const r = await link.close();
              forced ||= !!r?.forced || !link.closed;
            } catch {
              forced = true;
            }
          }
          if (link && claimed && !forced && !pending.size) owners.delete(link);
          finished = true;
        }
      })();
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([
        cleanup,
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, closeTimeout);
        }),
      ]);
      clearTimeout(timer);
      if (!finished) {
        timedOut = true;
        pendingOperations = pending.size;
        life.abort();
        if (link && claimed)
          void Promise.resolve()
            .then(() => link!.close())
            .catch(() => {});
      }
      return { forced: forced || timedOut, pendingOperations, stop };
    })();
    return closing;
  }
  const abort = () => {
    void close(new MetaWearError("aborted"));
  };
  options.signal?.addEventListener("abort", abort, { once: true });
  const ready = Promise.resolve()
    .then(async () => {
      if (options.signal?.aborted) throw new MetaWearError("aborted");
      check();
      const opening = track(
        Promise.resolve().then(() =>
          options.openLink
            ? options.openLink(
                life.signal,
                (e) =>
                  void close(
                    e instanceof MetaWearError
                      ? e
                      : new MetaWearError("transport"),
                  ),
              )
            : openCommandGatt(
                {
                  ...options,
                  protocol: metaWearProtocol,
                  Error: MetaWearError,
                },
                life.signal,
                (e) =>
                  void close(
                    e instanceof MetaWearError
                      ? e
                      : new MetaWearError("transport"),
                  ),
              ),
        ),
      );
      void opening
        .then(async (late) => {
          if (closed && !owners.has(late)) await late.close();
        })
        .catch(() => {});
      link = await limit(opening);
      check();
      if (!link || owners.has(link)) throw new MetaWearError("ownership");
      if (
        link.id !== options.expectedDeviceId ||
        link.closed ||
        !Number.isSafeInteger(link.maxWriteBytes) ||
        link.maxWriteBytes < 20 ||
        typeof link.subscribe !== "function" ||
        typeof link.write !== "function" ||
        typeof link.close !== "function"
      ) {
        if (typeof link.close === "function")
          void Promise.resolve()
            .then(() => link!.close())
            .catch(() => {});
        throw new MetaWearError("ownership");
      }
      owners.add(link);
      claimed = true;
      if (link.ready) await limit(track(link.ready));
      check();
      await limit(track(Promise.resolve(link.subscribe(receive))));
      check();
      for (const module of metaWearDiscovery) {
        const r = await transact(module, 128);
        if (r.packet.kind !== "module") throw new MetaWearError("format");
        modules.push(r.packet);
      }
      plan = createMetaWearPlan(options.acquisition, modules);
      // No acquisition interpretation before every selected configuration is read back.
      for (const bytes of plan.configure) await send(bytes);
      for (const expected of plan.verify) {
        const r = await transact(expected.module, expected.register | 128);
        const bytes = r.packet.raw.subarray(2);
        if (
          bytes.length !== expected.payload.length ||
          bytes.some((v, i) => v !== expected.payload[i])
        )
          throw new MetaWearError("device");
      }
      context = plan.context;
      head = 0;
      size = 0;
      ring.fill(undefined);
      started = plan.start.length > 0;
      for (const bytes of plan.start) await send(bytes);
      initialized = true;
    })
    .catch(async (e) => {
      const f = e instanceof MetaWearError ? e : new MetaWearError("transport");
      void close(f);
      throw f;
    });
  void ready.catch(() => {});
  return {
    source: options.source,
    ready,
    get closed() {
      return closed;
    },
    async next() {
      await ready;
      check();
      if (readerBusy) throw new MetaWearError("busy");
      readerBusy = true;
      try {
        if (size) {
          const r = ring[head]!;
          ring[head] = undefined;
          head = (head + 1) % capacity;
          size--;
          return r;
        }
        return await limit(
          new Promise<MetaWearReading>((resolve, reject) => {
            waiter = { resolve, reject };
          }),
        );
      } finally {
        readerBusy = false;
      }
    },
    metadata() {
      check();
      if (!initialized) throw new MetaWearError("busy");
      return structuredClone({
        modules,
        context,
        acquisition: options.acquisition,
      });
    },
    readRegister(module, register, data) {
      metaWearInteger(module, 1);
      metaWearInteger(register, 0, 63);
      const copy = encodeMetaWearRegister(
        module,
        register | 128,
        data,
      ).subarray(2);
      return serialized(() => transact(module, register | 128, copy));
    },
    readTemperature(channel) {
      metaWearInteger(channel);
      return serialized(async () => {
        if (
          !context.temperatureDrivers ||
          channel >= context.temperatureDrivers.length
        )
          throw new MetaWearError("unsupported");
        const r = await transact(4, 129, Uint8Array.of(channel));
        if (r.packet.kind !== "scalar" || r.packet.sensor !== "temperature")
          throw new MetaWearError("format");
        return r as MetaWearReading & { packet: MetaWearTemperature };
      });
    },
    readBattery() {
      return serialized(async () => {
        const settings = modules.find((m) => m.module === 17);
        if (!settings?.present || settings.revision! < 3)
          throw new MetaWearError("unsupported");
        const r = await transact(17, 140);
        if (r.packet.kind !== "battery") throw new MetaWearError("format");
        return r as MetaWearReading & { packet: MetaWearBattery };
      });
    },
    writeRegister(module, register, data) {
      const bytes = encodeMetaWearRegister(module, register, data);
      if (register & 192) throw new MetaWearError("input");
      return serialized(async () => {
        if (started) throw new MetaWearError("busy");
        context = { temperatureDrivers: context.temperatureDrivers };
        manualWrites = true;
        await send(bytes);
        return { outcome: "unacknowledged" as const };
      });
    },
    readIdentity(field) {
      const uuid = {
        firmware: "2a26",
        model: "2a24",
        hardware: "2a27",
        manufacturer: "2a29",
        serial: "2a25",
      }[field];
      if (typeof uuid !== "string") throw new MetaWearError("input");
      return serialized(async () => {
        if (!link!.read) throw new MetaWearError("unsupported");
        const bytes = await limit(
          track(
            link!.read(
              "0000180a-0000-1000-8000-00805f9b34fb",
              `0000${uuid}-0000-1000-8000-00805f9b34fb`,
            ),
          ),
        );
        if (!(bytes instanceof Uint8Array) || bytes.length > 512)
          throw new MetaWearError("format");
        const copy = bytes.slice();
        return { bytes: copy, text: new TextDecoder().decode(copy) };
      });
    },
    stats: () => ({ receivedPackets, queuedPackets: size, unsolicitedReads }),
    close: () => close(),
  };
}
