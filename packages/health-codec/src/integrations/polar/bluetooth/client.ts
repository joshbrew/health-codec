import { createSource, type SourceIdentity } from "../../../core/index.js";
import { finite, integer } from "../../../processing/filters.js";
import type { SignalBlock } from "../../../processing/processor.js";
import {
  decodePolarFeatures,
  decodePolarPacket,
  decodePolarPpiPacket,
  decodePolarPpgMetadata,
  decodePolarResponse,
  decodePolarSettings,
  encodePolarStart,
  measurementId,
  polarMeasurements,
  polarUuids,
  type PolarFeatures,
  type PolarMeasurement,
  type PolarStreamSettings,
  type PolarPpiPacket,
  type PolarPpgMetadataPacket,
} from "./protocol.js";

/** Structural GATT boundary, also implementable by an explicit native/Node transport. */
export interface PolarCharacteristic extends EventTarget {
  readonly value?: DataView;
  readValue(): Promise<DataView>;
  writeValueWithResponse(value: Uint8Array): Promise<void>;
  startNotifications(): Promise<unknown>;
}
export interface PolarGatt {
  readonly connected: boolean;
  connect(): Promise<PolarGatt>;
  disconnect(): void;
  getPrimaryService(
    uuid: string,
  ): Promise<{ getCharacteristic(uuid: string): Promise<PolarCharacteristic> }>;
}
export interface PolarDevice extends EventTarget {
  readonly id: string;
  readonly name?: string;
  readonly gatt?: PolarGatt;
}
export interface PolarBluetooth {
  requestDevice(options: {
    filters: { namePrefix: string }[];
    optionalServices: string[];
  }): Promise<PolarDevice>;
}
export interface PolarSignalBlock extends SignalBlock {
  polar: {
    measurement: PolarMeasurement;
    frameType: number;
    compressed: boolean;
    deviceTimeNs: bigint;
    clockOriginNs: bigint;
    receivedTimeMs: number;
    timing: "nominal-rate-ending-at-device-timestamp";
  };
}
export interface PolarPpiBlock extends PolarPpiPacket {
  readonly source: Readonly<SourceIdentity>;
  readonly streamId: "polar:ppi";
  readonly sequence: number;
  readonly receivedTimeMs: number;
  readonly clockId: string;
  readonly timing: "native-intervals-ending-at-device-timestamp-or-unavailable";
}
export interface PolarPpgMetadataBlock extends PolarPpgMetadataPacket {
  readonly source: Readonly<SourceIdentity>;
  readonly receivedTimeMs: number;
  readonly sequence: number;
}
export interface PolarConnectionOptions {
  targetUserId: string;
  connectionId: string;
  onBlock(block: PolarSignalBlock): void | Promise<void>;
  /** Required before startPpi. Irregular intervals have no invented sample rate or receipt-time sample clock. */
  onPpi?(block: PolarPpiBlock): void | Promise<void>;
  /** Optional complete PPG metadata observer. Without it, only the latest frame per metadata type is retained on the connection. */
  onPpgMetadata?(block: PolarPpgMetadataBlock): void | Promise<void>;
  onError?(error: unknown): void;
  onDisconnect?(reason: "requested" | "aborted" | "device" | "error"): void;
  device?: PolarDevice;
  bluetooth?: PolarBluetooth;
  signal?: AbortSignal;
  clock?: () => number;
  /** Applies to GATT setup and each complete control response, default 10 seconds. */
  operationTimeoutMs?: number;
  /** Shared queue for slow consumers and start responses not yet acknowledged, default 4. Overflow closes the link. */
  maxPendingBlocks?: number;
  maxSamplesPerPacket?: number;
  /** Source transport label for an injected implementation; default web-bluetooth. */
  transport?: string;
}
export class PolarBusyError extends Error {
  constructor() {
    super(
      "A Polar control operation is pending; await it before another command",
    );
    this.name = "PolarBusyError";
  }
}
interface Stream {
  settings: Readonly<PolarStreamSettings>;
  factor: number;
  confirmed: boolean;
  early: { view: DataView; receivedTimeMs: number }[];
  lastTime?: bigint;
  generation: number;
}
interface PpiStream {
  confirmed: boolean;
  early: { view: DataView; receivedTimeMs: number }[];
  generation: number;
  lastTime?: bigint;
}
interface Response {
  opcode: number;
  measurement: number;
  bytes: number[];
  chunks: number;
  resolve(payload: DataView): void;
  reject(error: unknown): void;
}

/** No stream starts on connection. Chooser must be invoked directly from a user gesture. */
export async function connectPolar(options: PolarConnectionOptions) {
  options = {
    ...options,
    transport:
      options.transport ??
      (options.bluetooth as PolarBluetooth & { transport?: string })
        ?.transport ??
      (options.device as PolarDevice & { transport?: string })?.transport,
  };
  const { signal, onBlock, onPpi, onPpgMetadata, onError, onDisconnect } =
      options,
    clock = options.clock ?? Date.now;
  // Validate before opening a chooser; createSource also snapshots participant routing.
  createSource({
    ...options,
    deviceId: "pending",
    transport: options.transport ?? "web-bluetooth",
  });
  if (typeof onBlock !== "function") throw new TypeError("onBlock is required");
  if (
    (onPpi !== undefined && typeof onPpi !== "function") ||
    (onPpgMetadata !== undefined && typeof onPpgMetadata !== "function")
  )
    throw new TypeError("Invalid Polar event callback");
  const timeout = integer(
    options.operationTimeoutMs ?? 10000,
    1,
    60000,
    "operationTimeoutMs",
  );
  const maxPending = integer(
      options.maxPendingBlocks ?? 4,
      1,
      64,
      "maxPendingBlocks",
    ),
    maxSamples = integer(
      options.maxSamplesPerPacket ?? 4096,
      1,
      65536,
      "maxSamplesPerPacket",
    );
  const routing = {
    targetUserId: options.targetUserId,
    connectionId: options.connectionId,
    transport: options.transport ?? "web-bluetooth",
  };
  const cancelled = () =>
    new DOMException("Polar connection closed", "AbortError");
  if (signal?.aborted) throw cancelled();
  const bluetooth =
    options.bluetooth ??
    (typeof navigator === "undefined"
      ? undefined
      : (navigator as Navigator & { bluetooth?: PolarBluetooth }).bluetooth);
  if (
    !options.device &&
    (!bluetooth || (!options.bluetooth && globalThis.isSecureContext !== true))
  )
    throw new Error(
      "Polar acquisition needs Web Bluetooth in a secure context, or an explicit transport",
    );
  let device: PolarDevice | undefined,
    control: PolarCharacteristic | undefined,
    data: PolarCharacteristic | undefined,
    source: Readonly<SourceIdentity>,
    features: PolarFeatures;
  let closed = false,
    owned = false,
    busy = false,
    pending: Response | undefined,
    clockOrigin: bigint | undefined,
    generation = 0;
  let consumerBusy = false;
  const streams = new Map<PolarMeasurement, Stream>(),
    sequences = new Map<PolarMeasurement, number>(),
    queue: Array<() => void | Promise<void>> = [];
  let ppiStream: PpiStream | undefined,
    ppiSequence = 0,
    metadataSequence = 0;
  let sdkModeState: "unknown" | "enabled" | "disabled" = "unknown";
  const ppgMetadata = new Map<number, PolarPpgMetadataBlock>();
  const waits = new Set<(error: unknown) => void>();
  const report = (error: unknown) => {
    try {
      onError?.(error);
    } catch {
      /* Observers cannot interrupt cleanup. */
    }
  };
  const countPending = () => {
    let count = queue.length + (ppiStream?.early.length ?? 0);
    for (const stream of streams.values()) count += stream.early.length;
    return count;
  };
  function close(
    reason: "requested" | "aborted" | "device" | "error" = "requested",
    error: unknown = cancelled(),
  ) {
    if (closed) return;
    closed = true;
    signal?.removeEventListener("abort", abort);
    device?.removeEventListener("gattserverdisconnected", disconnected);
    control?.removeEventListener("characteristicvaluechanged", response);
    data?.removeEventListener("characteristicvaluechanged", notification);
    pending?.reject(error);
    pending = undefined;
    for (const reject of [...waits]) reject(error);
    waits.clear();
    for (const stream of streams.values()) stream.early.length = 0;
    streams.clear();
    queue.length = 0;
    if (ppiStream) ppiStream.early.length = 0;
    ppiStream = undefined;
    ppgMetadata.clear();
    try {
      if (owned && device?.gatt?.connected) device.gatt.disconnect();
    } catch (error) {
      report(error);
    }
    try {
      onDisconnect?.(reason);
    } catch (error) {
      report(error);
    }
  }
  function abort() {
    close("aborted");
  }
  function disconnected() {
    close("device");
  }
  function fatal(error: unknown) {
    if (closed) return;
    report(error);
    close("error", error);
  }
  const assertOpen = () => {
    if (closed || signal?.aborted) throw cancelled();
  };
  function bounded<T>(
    promise: Promise<T>,
    label: string,
    deadline: number | null = timeout,
  ): Promise<T> {
    if (closed) {
      void promise.catch(() => {});
      return Promise.reject(cancelled());
    }
    return new Promise<T>((resolve, reject) => {
      let done = false;
      const finish = (error?: unknown, value?: T) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        waits.delete(fail);
        if (error) reject(error);
        else resolve(value as T);
      };
      const fail = (error: unknown) => finish(error);
      const timer =
        deadline === null
          ? undefined
          : setTimeout(() => {
              const error = new Error(
                `Polar ${label} timed out; reconnect before retrying`,
              );
              finish(error);
              fatal(error);
            }, deadline);
      waits.add(fail);
      promise.then((value) => finish(undefined, value), fail);
    });
  }
  function response() {
    if (closed || !control?.value || !pending) return;
    try {
      const input = control.value;
      // There are no transaction IDs. Any response mismatch makes command ownership ambiguous.
      if (
        input.byteLength < 4 ||
        input.getUint8(1) !== pending.opcode ||
        input.getUint8(2) !== pending.measurement
      )
        throw new Error(
          "Unexpected Polar control response; reconnect required",
        );
      const part = decodePolarResponse(input);
      if (
        ++pending.chunks > 64 ||
        pending.bytes.length + part.payload.length > 4096
      )
        throw new RangeError("Polar control response budget exceeded");
      for (const byte of part.payload) pending.bytes.push(byte);
      if (!part.more) {
        const current = pending;
        pending = undefined;
        current.resolve(new DataView(Uint8Array.from(current.bytes).buffer));
      }
    } catch (error) {
      const current = pending;
      pending = undefined;
      current?.reject(error);
      // A device error is an acknowledged rejection; malformed framing is unsafe to retry.
      if (!(error instanceof Error && error.name === "PolarCommandError"))
        fatal(error);
    }
  }
  async function command(bytes: Uint8Array): Promise<DataView> {
    assertOpen();
    if (pending) throw new PolarBusyError();
    let transaction!: Response;
    const reply = new Promise<DataView>((resolve, reject) => {
      pending = transaction = {
        opcode: bytes[0],
        measurement: bytes[1],
        bytes: [],
        chunks: 0,
        resolve,
        reject,
      };
    });
    try {
      // Listener/pending slot precedes the write: some hosts deliver indications before write completion.
      const write = Promise.resolve().then(() => {
        assertOpen();
        return control!.writeValueWithResponse(bytes);
      });
      const [, result] = await bounded(Promise.all([write, reply]), "command");
      assertOpen();
      return result;
    } catch (error) {
      transaction.reject(error);
      if (pending === transaction) pending = undefined;
      if (
        !(error instanceof Error && error.name === "PolarCommandError") &&
        !closed
      )
        fatal(error);
      throw error;
    }
  }
  async function exclusive<T>(work: () => Promise<T>) {
    assertOpen();
    if (busy) throw new PolarBusyError();
    busy = true;
    try {
      return await work();
    } finally {
      busy = false;
    }
  }
  function pump(deliver?: () => void | Promise<void>) {
    if (closed) return;
    if (deliver) {
      if (countPending() >= maxPending) {
        fatal(
          new RangeError(
            "Polar consumer queue full; acquisition closed without silently dropping data",
          ),
        );
        return;
      }
      queue.push(deliver);
    }
    if (consumerBusy) return;
    while (!closed && queue.length) {
      try {
        const result = queue.shift()!();
        if (result && typeof result.then === "function") {
          consumerBusy = true;
          void Promise.resolve(result).then(
            () => {
              consumerBusy = false;
              pump();
            },
            (error) => {
              consumerBusy = false;
              fatal(error);
            },
          );
          return;
        }
      } catch (error) {
        fatal(error);
      }
    }
  }
  function notification() {
    if (closed || !data?.value || data.value.byteLength < 1) return;
    const view = data.value;
    if (view.getUint8(0) === 3) {
      const stream = ppiStream;
      if (!stream) return;
      try {
        const receivedTimeMs = finite(clock(), "receipt time");
        if (!stream.confirmed) {
          if (countPending() >= maxPending || view.byteLength > 4096)
            throw new RangeError("Polar PPI start queue full");
          const copy = Uint8Array.from(
            new Uint8Array(view.buffer, view.byteOffset, view.byteLength),
          );
          stream.early.push({
            view: new DataView(copy.buffer),
            receivedTimeMs,
          });
        } else emitPpi(stream, view, receivedTimeMs);
      } catch (error) {
        fatal(error);
      }
      return;
    }
    const measurement = (
      Object.keys(polarMeasurements) as PolarMeasurement[]
    ).find((m) => polarMeasurements[m] === view.getUint8(0));
    const stream = measurement && streams.get(measurement);
    if (!stream) return;
    try {
      const receivedTimeMs = finite(clock(), "receipt time");
      // Before start acknowledgement, retain bounded raw bytes because FACTOR may arrive in that acknowledgement.
      if (!stream.confirmed) {
        if (countPending() >= maxPending || view.byteLength > 4096)
          throw new RangeError("Polar start response queue full");
        const copy = new Uint8Array(view.byteLength);
        copy.set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
        stream.early.push({ view: new DataView(copy.buffer), receivedTimeMs });
        return;
      }
      emitPacket(stream, view, receivedTimeMs);
    } catch (error) {
      fatal(error);
    }
  }
  function emitPacket(stream: Stream, view: DataView, receivedTimeMs: number) {
    if (
      view.byteLength >= 10 &&
      stream.settings.measurement === "ppg" &&
      [4, 5, 6, 9, 14].includes(view.getUint8(9))
    ) {
      const block: PolarPpgMetadataBlock = {
        ...decodePolarPpgMetadata(view, { maxSamples }),
        source,
        receivedTimeMs,
        sequence: metadataSequence++,
      };
      ppgMetadata.set(block.frameType, block);
      if (onPpgMetadata) pump(() => onPpgMetadata(block));
      return;
    }
    const packet = decodePolarPacket(view, {
      factor: stream.factor,
      maxSamples,
    });
    if (stream.lastTime !== undefined && packet.deviceTimeNs <= stream.lastTime)
      throw new RangeError(
        "Polar device timestamp did not increase; reconnect after a clock reset",
      );
    stream.lastTime = packet.deviceTimeNs;
    clockOrigin ??= packet.deviceTimeNs;
    const offset = packet.deviceTimeNs - clockOrigin;
    // Subtract in bigint first; never round an epoch-size nanosecond value through Number.
    if (
      offset > BigInt(Number.MAX_SAFE_INTEGER) ||
      offset < BigInt(-Number.MAX_SAFE_INTEGER)
    )
      throw new RangeError(
        "Polar clock discontinuity exceeds this session range",
      );
    const sampleRateHz = stream.settings.sampleRateHz,
      sequence = sequences.get(packet.measurement) ?? 0;
    sequences.set(packet.measurement, sequence + 1);
    const block: PolarSignalBlock = {
      source,
      streamId: `polar:${packet.measurement}`,
      sequence,
      sampleRateHz,
      clockId: `polar-device:${source.connectionId}:${stream.generation}`,
      startTimeMs:
        Number(offset) / 1e6 - ((packet.sampleCount - 1) * 1000) / sampleRateHz,
      channels: packet.channels,
      polar: {
        measurement: packet.measurement,
        frameType: packet.frameType,
        compressed: packet.compressed,
        deviceTimeNs: packet.deviceTimeNs,
        clockOriginNs: clockOrigin,
        receivedTimeMs,
        timing: "nominal-rate-ending-at-device-timestamp",
      },
    };
    pump(() => onBlock(block));
  }
  function emitPpi(stream: PpiStream, view: DataView, receivedTimeMs: number) {
    const packet = decodePolarPpiPacket(view, { maxSamples });
    if (packet.deviceTimeNs !== 0n) {
      if (
        stream.lastTime !== undefined &&
        packet.deviceTimeNs <= stream.lastTime
      )
        throw new RangeError("Polar PPI clock reset; reconnect required");
      stream.lastTime = packet.deviceTimeNs;
    }
    const block: PolarPpiBlock = {
      ...packet,
      source,
      streamId: "polar:ppi",
      sequence: ppiSequence++,
      receivedTimeMs,
      clockId: `polar-device:${source.connectionId}:ppi:${stream.generation}`,
      timing: "native-intervals-ending-at-device-timestamp-or-unavailable",
    };
    pump(() => onPpi!(block));
  }
  function supported(measurement: PolarMeasurement) {
    measurementId(measurement);
    if (!features.measurements.includes(measurement))
      throw new Error("Polar measurement is not advertised by this device");
  }
  async function settings(measurement: PolarMeasurement) {
    supported(measurement);
    return decodePolarSettings(
      await command(Uint8Array.of(1, measurementId(measurement))),
    );
  }
  signal?.addEventListener("abort", abort, { once: true });
  try {
    // Keep chooser activation synchronous; a pending chooser has no acquired device to release.
    device =
      options.device ??
      (await bounded(
        bluetooth!.requestDevice({
          filters: [{ namePrefix: "Polar" }],
          optionalServices: [polarUuids.service],
        }),
        "device chooser",
        null,
      ));
    assertOpen();
    if (!device.id || !device.gatt)
      throw new Error("Polar device has no accessible GATT server");
    if (device.gatt.connected)
      throw new Error(
        "Polar GATT is already connected; close its existing session first",
      );
    source = createSource({ ...routing, deviceId: device.id });
    device.addEventListener("gattserverdisconnected", disconnected);
    owned = true;
    const connection = device.gatt.connect();
    void connection.then(
      () => {
        if (closed && device?.gatt?.connected) device.gatt.disconnect();
      },
      () => {},
    );
    const server = await bounded(connection, "connect");
    assertOpen();
    const service = await bounded(
      server.getPrimaryService(polarUuids.service),
      "service discovery",
    );
    assertOpen();
    control = await bounded(
      service.getCharacteristic(polarUuids.control),
      "control discovery",
    );
    assertOpen();
    data = await bounded(
      service.getCharacteristic(polarUuids.data),
      "data discovery",
    );
    assertOpen();
    features = decodePolarFeatures(
      await bounded(control.readValue(), "features"),
    );
    assertOpen();
    control.addEventListener("characteristicvaluechanged", response);
    data.addEventListener("characteristicvaluechanged", notification);
    await bounded(control.startNotifications(), "control notifications");
    assertOpen();
    await bounded(data.startNotifications(), "data notifications");
    assertOpen();
    return Object.freeze({
      source,
      features,
      deviceName: device.name,
      get closed() {
        return closed;
      },
      get activeStreams() {
        return Object.freeze(
          [...streams.values()]
            .filter((s) => s.confirmed)
            .map((s) => s.settings),
        );
      },
      get ppiActive() {
        return ppiStream?.confirmed === true;
      },
      get sdkModeState() {
        return sdkModeState;
      },
      /** Explicit global mode change. Stop all streams first; never turns SDK mode on implicitly. */
      setSdkMode: (enabled: boolean) =>
        exclusive(async () => {
          if (typeof enabled !== "boolean")
            throw new TypeError("SDK mode must be boolean");
          if (!features.sdkModeSupported)
            throw new Error("Polar SDK mode is not advertised");
          if (streams.size || ppiStream) throw new PolarBusyError();
          await command(Uint8Array.of(enabled ? 2 : 3, 9));
          sdkModeState = enabled ? "enabled" : "disabled";
          ppgMetadata.clear();
        }),
      get latestPpgMetadata() {
        return Object.freeze([...ppgMetadata.values()]);
      },
      get pendingBlocks() {
        return countPending() + (consumerBusy ? 1 : 0);
      },
      settings: (measurement: PolarMeasurement) =>
        exclusive(() => settings(measurement)),
      start(input: PolarStreamSettings) {
        const selected = Object.freeze({ ...input });
        return exclusive(async () => {
          supported(selected.measurement);
          if (streams.has(selected.measurement))
            throw new Error("Polar stream already started");
          const advertised = await settings(selected.measurement),
            bytes = encodePolarStart(selected, advertised);
          const stream: Stream = {
            settings: selected,
            factor: 1,
            confirmed: false,
            early: [],
            generation: ++generation,
          };
          streams.set(selected.measurement, stream);
          if (selected.measurement === "ppg") ppgMetadata.clear();
          try {
            const response = decodePolarSettings(await command(bytes));
            for (const [key, values] of Object.entries(response))
              if (
                values.length !== 1 ||
                (key !== "factor" && values[0] !== (selected as any)[key])
              )
                throw new Error(
                  "Polar start response changed selected settings",
                );
            stream.factor = response.factor?.[0] ?? 1;
            stream.confirmed = true;
            const saved = stream.early.splice(0);
            for (const entry of saved) {
              if (!closed) emitPacket(stream, entry.view, entry.receivedTimeMs);
            }
            assertOpen();
            return selected;
          } catch (error) {
            streams.delete(selected.measurement);
            stream.early.length = 0;
            // An acknowledged command rejection did not start a stream. Invalid successful replies are ambiguous.
            if (
              !(error instanceof Error && error.name === "PolarCommandError") &&
              !closed
            )
              fatal(error);
            throw error;
          }
        });
      },
      stop: (measurement: PolarMeasurement) =>
        exclusive(async () => {
          supported(measurement);
          if (!streams.has(measurement)) return;
          await command(Uint8Array.of(3, measurementId(measurement)));
          streams.delete(measurement);
        }),
      startPpi: () =>
        exclusive(async () => {
          if (!features.ppiSupported)
            throw new Error("Polar PPI is not advertised");
          if (!onPpi)
            throw new TypeError(
              "onPpi is required for irregular interval acquisition",
            );
          if (ppiStream) throw new Error("Polar PPI already started");
          const stream: PpiStream = {
            confirmed: false,
            early: [],
            generation: ++generation,
          };
          ppiStream = stream;
          try {
            decodePolarSettings(await command(Uint8Array.of(2, 3)));
            stream.confirmed = true;
            for (const entry of stream.early.splice(0))
              if (!closed) emitPpi(stream, entry.view, entry.receivedTimeMs);
            assertOpen();
          } catch (error) {
            ppiStream = undefined;
            stream.early.length = 0;
            if (
              !(error instanceof Error && error.name === "PolarCommandError") &&
              !closed
            )
              fatal(error);
            throw error;
          }
        }),
      stopPpi: () =>
        exclusive(async () => {
          if (!ppiStream) return;
          await command(Uint8Array.of(3, 3));
          ppiStream.early.length = 0;
          ppiStream = undefined;
        }),
      async close() {
        close();
      },
    });
  } catch (error) {
    close(signal?.aborted ? "aborted" : "error");
    throw error;
  }
}
export type PolarConnection = Awaited<ReturnType<typeof connectPolar>>;
