import { createSource } from "../../core/index.js";
import { openCommandGattChannels } from "../../transports/bluetooth/command-gatt.js";
import type { CommandGattChannelLink } from "../../transports/bluetooth/command-gatt.js";
import { decodeMendiMessage } from "./codec.js";
import { encodeMendiCommand } from "./commands.js";
import { mendiProtocol } from "./protocol.js";
import { MendiError } from "./types.js";
import type { MendiMessageKind } from "./types.js";
import type {
  MendiOptions,
  MendiConnection,
  MendiReading,
  MendiIdentityReport,
  MendiStopReceipt,
  MendiCloseReceipt,
  MendiWriteReceipt,
  MendiBluetooth,
} from "./session-types.js";
const kinds = Object.keys(mendiProtocol.characteristics) as MendiMessageKind[];
const leases = new WeakSet<object>();
const infoService = "0000180a-0000-1000-8000-00805f9b34fb";
const firmwareCharacteristic = "00002a26-0000-1000-8000-00805f9b34fb",
  hardwareCharacteristic = "00002a27-0000-1000-8000-00805f9b34fb";
const integer = (v: number, min: number, max: number) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new MendiError("input");
  return v;
};
const text = (v: unknown, max = 256) => {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f]/.test(v)
  )
    throw new MendiError("input");
  return v;
};
export function validateMendiOptions(input: MendiOptions) {
  if (
    !input ||
    !input.device ||
    !input.expected ||
    typeof input.onReading !== "function" ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    (input.clock !== undefined && typeof input.clock !== "function") ||
    (input.enableOpticalOnStart !== undefined &&
      typeof input.enableOpticalOnStart !== "boolean")
  )
    throw new MendiError("input");
  const expected = Object.freeze({
    deviceId: text(input.expected.deviceId),
    firmware: text(input.expected.firmware, 128),
    hardware: text(input.expected.hardware, 128),
  });
  if (input.device.id !== expected.deviceId) throw new MendiError("ownership");
  const source = createSource({
    targetUserId: text(input.source?.targetUserId),
    connectionId: text(input.source?.connectionId),
    deviceId: expected.deviceId,
    transport: text(input.device.transport ?? "web-bluetooth", 64),
  });
  if (
    (input.notifications !== undefined &&
      (!Array.isArray(input.notifications) ||
        input.notifications.length > 6)) ||
    (input.controls !== undefined &&
      (!Array.isArray(input.controls) || input.controls.length > 4))
  )
    throw new MendiError("input");
  const notifications = [...(input.notifications ?? ["frame"])],
    controls = [...(input.controls ?? [])];
  if (
    !notifications.length ||
    notifications.length > 6 ||
    new Set(notifications).size !== notifications.length ||
    notifications.some((k) => !kinds.includes(k)) ||
    new Set(controls).size !== controls.length ||
    controls.some(
      (k) => !["sensor", "imu", "calibration", "optical"].includes(k),
    )
  )
    throw new MendiError("input");
  if (input.enableOpticalOnStart && !controls.includes("optical"))
    throw new MendiError("ownership");
  return {
    ...input,
    expected,
    source,
    notifications,
    controls,
    maxBytes: integer(input.maxBytes ?? 512, 1, 65536),
    maxFields: integer(input.maxFields ?? 128, 1, 4096),
    maxWriteBytes: integer(input.maxWriteBytes ?? 20, 1, 512),
    timeoutMs: integer(input.timeoutMs ?? 10000, 1, 60000),
    closeTimeoutMs: integer(input.closeTimeoutMs ?? 2000, 1, 30000),
    maxPendingReadings: integer(input.maxPendingReadings ?? 4, 1, 64),
    maxRetainedBytes: integer(input.maxRetainedBytes ?? 262144, 1, 67108864),
  };
}
/** Explicit chooser,compatible with the existing browser or Capacitor structural facade. No discovery at import/construction. */
export async function requestMendiDevice(bluetooth?: MendiBluetooth) {
  const native =
    bluetooth ??
    (
      globalThis.navigator as
        (Navigator & { bluetooth?: MendiBluetooth }) | undefined
    )?.bluetooth;
  if (!native || (!bluetooth && !globalThis.isSecureContext))
    throw new MendiError("input");
  return native.requestDevice({
    filters: [{ services: [mendiProtocol.service] }],
    optionalServices: [infoService],
  });
}
/** Own a selected V4 link with exact identity pins,finite notification credit and explicit native controls.
 * Start/stop only the configured subscriptions. No retries,polling,reconnect,clock reconstruction or cloud fallback.
 */
export async function connectMendi(
  input: MendiOptions,
): Promise<MendiConnection> {
  const o = validateMendiOptions(input),
    life = new AbortController(),
    pending = new Set<Promise<unknown>>(),
    cancels = new Set<(e: MendiError) => void>();
  let link: CommandGattChannelLink | undefined,
    closed = false,
    active = false,
    busy = false,
    terminal: MendiError | undefined,
    closing: Promise<MendiCloseReceipt> | undefined,
    confirmedClose = false,
    opticalRequested = false;
  let received = 0,
    sequence = 0,
    pendingReadings = 0,
    retainedBytes = 0;
  const clock = o.clock ?? (() => performance.now()),
    normalize = (e: unknown) =>
      e instanceof MendiError ? e : new MendiError("transport");
  const release = () => {
    if (closed && confirmedClose && pending.size === 0 && link)
      leases.delete(link);
  };
  const track = <T>(promise: Promise<T>) => {
    pending.add(promise);
    void promise.then(
      () => {
        pending.delete(promise);
        release();
      },
      () => {
        pending.delete(promise);
        release();
      },
    );
    return promise;
  };
  const check = () => {
    if (terminal || closed || o.signal?.aborted)
      throw (
        terminal ?? new MendiError(o.signal?.aborted ? "aborted" : "closed")
      );
  };
  const timed = <T>(
    fn: () => Promise<T>,
    ms = o.timeoutMs,
    interrupt = true,
  ): Promise<T> =>
    new Promise((resolve, reject) => {
      let done = false;
      const finish = (error?: unknown, value?: T) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        error ? reject(error) : resolve(value as T);
      };
      const cancel = (e: MendiError) => finish(e),
        timer = setTimeout(() => finish(new MendiError("timeout")), ms);
      if (interrupt) cancels.add(cancel);
      try {
        const p = track(Promise.resolve().then(fn));
        void p.then(
          (v) => finish(undefined, v),
          (e) => finish(normalize(e)),
        );
      } catch (e) {
        finish(normalize(e));
      }
    });
  const rawWrite = async (
    kind: "sensor" | "imu" | "calibration",
    bytes: Uint8Array,
    cleanup = false,
  ): Promise<MendiWriteReceipt> => {
    if (!cleanup) check();
    if (bytes.length > o.maxWriteBytes) throw new MendiError("capacity");
    await link!.writeChannel(kind, bytes);
    if (!cleanup) check();
    return { kind, transportWriteCompleted: true, deviceStateConfirmed: false };
  };
  const shutdown = async (): Promise<MendiStopReceipt> => {
    let opticalDisableWriteCompleted = false,
      notificationsStopped = !active;
    if (opticalRequested) {
      await rawWrite(
        "sensor",
        encodeMendiCommand("sensor", { read: false, address: 0, data: 0 }),
        true,
      );
      opticalRequested = false;
      opticalDisableWriteCompleted = true;
    }
    if (active) {
      await link!.unsubscribe();
      active = false;
      notificationsStopped = true;
    }
    return {
      notificationsStopped,
      opticalDisableWriteCompleted,
      nativeAcquisitionStopped: false,
    };
  };
  const close = (): Promise<MendiCloseReceipt> => {
    if (closing) return closing;
    const deadline = performance.now() + o.closeTimeoutMs;
    const remaining = () =>
      Math.max(1, Math.ceil(deadline - performance.now()));
    closed = true;
    o.signal?.removeEventListener("abort", aborted);
    for (const cancel of [...cancels])
      cancel(terminal ?? new MendiError("closed"));
    return (closing = Promise.resolve().then(async () => {
      let forced = pending.size > 0,
        receipt: MendiStopReceipt = {
          notificationsStopped: !active,
          opticalDisableWriteCompleted: false,
          nativeAcquisitionStopped: false,
        };
      if (link && !forced) {
        try {
          receipt = await timed(shutdown, remaining(), false);
        } catch {
          forced = true;
        }
      }
      active = false;
      life.abort();
      if (link) {
        try {
          const result = await timed(
            async () => {
              const r = await link!.close();
              confirmedClose = !r.forced && link!.closed;
              release();
              return r;
            },
            remaining(),
            false,
          );
          forced ||= result.forced;
        } catch {
          forced = true;
        }
      }
      release();
      return {
        ...receipt,
        forced: forced || !confirmedClose || pending.size > 0,
        linkClosed: confirmedClose,
      };
    }));
  };
  const fatal = (e: unknown) => {
    terminal ??= normalize(e);
    try {
      o.onError?.(terminal);
    } catch {}
    void close();
  };
  function aborted() {
    terminal ??= new MendiError("aborted");
    fatal(terminal);
  }
  const operation = async <T>(fn: () => Promise<T>): Promise<T> => {
    check();
    if (busy) throw new MendiError("busy");
    busy = true;
    try {
      return await timed(async () => {
        check();
        const result = await fn();
        check();
        return result;
      });
    } catch (e) {
      fatal(e);
      throw normalize(e);
    } finally {
      busy = false;
    }
  };
  function reading<K extends MendiMessageKind>(
    kind: K,
    bytes: Uint8Array,
  ): MendiReading<K> {
    check();
    const packet = decodeMendiMessage(kind, bytes, o),
      time = clock();
    if (!Number.isFinite(time)) throw new MendiError("format");
    check();
    received++;
    // Conservative accounting,not a total engine heap bound. All typed views share the one raw copy.
    const fields =
      packet.fields.length +
      packet.nested.reduce((n, p) => n + p.fields.length, 0);
    return Object.freeze({
      source: o.source,
      sequence: sequence++,
      receivedTimeMs: time,
      clock: Object.freeze({
        kind: "host-receipt",
        unit: "ms",
        clockId: o.source.connectionId,
      }),
      packet,
      retainedBytes:
        packet.raw.buffer.byteLength +
        4096 +
        fields * 128 +
        packet.nested.length * 512,
    }) as MendiReading<K>;
  }
  const notification = (
    bytes: Uint8Array,
    _time?: number,
    channel?: string,
  ) => {
    if (closed || !active) return;
    try {
      if (!o.notifications.includes(channel as MendiMessageKind))
        throw new MendiError("format");
      const r = reading(channel as MendiMessageKind, bytes);
      if (
        pendingReadings >= o.maxPendingReadings ||
        retainedBytes + r.retainedBytes > o.maxRetainedBytes
      )
        throw new MendiError("capacity");
      pendingReadings++;
      retainedBytes += r.retainedBytes;
      let result: unknown;
      try {
        result = o.onReading(r);
      } catch (e) {
        pendingReadings--;
        retainedBytes -= r.retainedBytes;
        throw e;
      }
      void Promise.resolve(result).then(
        () => {
          pendingReadings--;
          retainedBytes -= r.retainedBytes;
        },
        (e) => {
          pendingReadings--;
          retainedBytes -= r.retainedBytes;
          fatal(e);
        },
      );
    } catch (e) {
      fatal(e);
    }
  };
  const grant = (name: "sensor" | "imu" | "calibration" | "optical") => {
    check();
    if (!o.controls.includes(name)) throw new MendiError("ownership");
  };
  const optical = async (enabled: boolean) => {
    const r = await rawWrite(
      "sensor",
      encodeMendiCommand("sensor", { read: enabled, address: 0, data: 0 }),
    );
    opticalRequested = enabled;
    return r;
  };
  if (o.signal?.aborted) throw new MendiError("aborted");
  o.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await timed(async () => {
      const candidate = await (o.openLink
        ? o.openLink(life.signal, fatal)
        : openCommandGattChannels(
            {
              device: o.device,
              expectedDeviceId: o.expected.deviceId,
              Error: MendiError,
              channels: kinds.map((kind) => ({
                id: kind,
                notify: o.notifications.includes(kind),
                allowEmptyNotifications: kind !== "frame",
                writeWithResponse: true,
                protocol: {
                  service: mendiProtocol.service,
                  command: mendiProtocol.characteristics[kind],
                  response: mendiProtocol.characteristics[kind],
                  maxWriteBytes: o.maxWriteBytes,
                  maxNotifyBytes: o.maxBytes,
                },
              })),
            },
            life.signal,
            fatal,
          ));
      if (leases.has(candidate)) throw new MendiError("ownership");
      if (candidate.closed) throw new MendiError("closed");
      link = candidate;
      leases.add(candidate);
      if (closed) {
        const r = await candidate.close();
        confirmedClose = !r.forced && candidate.closed;
        release();
        throw new MendiError("closed");
      }
      if (
        candidate.id !== o.expected.deviceId ||
        typeof candidate.unsubscribe !== "function" ||
        typeof candidate.writeChannel !== "function"
      )
        throw new MendiError("ownership");
      await candidate.ready;
      check();
    });
    const revision = async (characteristic: string) => {
      const bytes = await operation(() =>
        link!.read(infoService, characteristic, { maxBytes: 128 }),
      );
      let value: string;
      try {
        value = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch {
        throw new MendiError("identity");
      }
      return { bytes, value };
    };
    const firmware = await revision(firmwareCharacteristic),
      hardware = await revision(hardwareCharacteristic);
    if (
      firmware.value !== o.expected.firmware ||
      hardware.value !== o.expected.hardware
    )
      throw new MendiError("identity");
    const identity: MendiIdentityReport = Object.freeze({
      ...o.expected,
      firmwareBytes: firmware.bytes,
      hardwareBytes: hardware.bytes,
    });
    const c: MendiConnection = {
      source: o.source,
      identity,
      get closed() {
        return closed;
      },
      async start() {
        check();
        if (active) throw new MendiError("busy");
        return operation(async () => {
          active = true;
          await link!.subscribe(notification);
          check();
          if (o.enableOpticalOnStart) await optical(true);
        });
      },
      async stop() {
        return operation(shutdown);
      },
      close,
      async readMessage(kind) {
        if (!kinds.includes(kind)) throw new MendiError("input");
        return operation(async () => {
          const bytes = await link!.read(
            mendiProtocol.service,
            mendiProtocol.characteristics[kind],
            { maxBytes: o.maxBytes, allowEmpty: kind !== "frame" },
          );
          check();
          return reading(kind, bytes);
        });
      },
      sensor(request) {
        grant("sensor");
        const bytes = encodeMendiCommand("sensor", request);
        const { address, data, read } = decodeMendiMessage(
          "sensor",
          bytes,
        ).value;
        if (address === 0 && data === 0) grant("optical");
        return operation(async () => {
          const r = await rawWrite("sensor", bytes);
          if (address === 0 && data === 0) opticalRequested = read;
          return r;
        });
      },
      imu(request) {
        grant("imu");
        const bytes = encodeMendiCommand("imu", request);
        return operation(() => rawWrite("imu", bytes));
      },
      calibration(request) {
        grant("calibration");
        const bytes = encodeMendiCommand("calibration", request);
        return operation(() => rawWrite("calibration", bytes));
      },
      setOpticalEnabled(enabled) {
        grant("optical");
        if (typeof enabled !== "boolean") throw new MendiError("input");
        return operation(() => optical(enabled));
      },
      stats: () =>
        Object.freeze({
          received,
          pendingReadings,
          retainedBytes,
          active,
          terminalCode: terminal?.code,
        }),
    };
    return Object.freeze(c);
  } catch (e) {
    terminal ??= normalize(e);
    await close();
    throw terminal;
  }
}
