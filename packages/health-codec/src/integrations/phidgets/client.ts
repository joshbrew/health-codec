import { createSource } from "../../core/index.js";
import {
  PhidgetError,
  type PhidgetKind,
  type PhidgetSdk,
  type PhidgetOptions,
  type PhidgetSession,
  type PhidgetNativeChannel,
  type PhidgetTransport,
  type PhidgetEvent,
  type PhidgetBatch,
  type PhidgetMetadata,
  type PhidgetCloseReport,
} from "./types.js";
import {
  phidgetKinds,
  phidgetEvents,
  phidgetTriggers,
  phidgetInteger,
  snapshotPhidgetConfiguration,
  snapshotPhidgetEvent,
} from "./events.js";
const channels = new WeakSet<object>(),
  transports = new WeakSet<object>(),
  addresses = new Set<string>();
const text = (v: unknown, max = 256) =>
  typeof v === "string" && v.length <= max && !/[\x00-\x1f]/.test(v);
type Native = Record<string, unknown>;
/** Inert complete option snapshot. SDK and transports are constructed only by explicit native setup/common start. */
export function snapshotPhidgetOptions<
  K extends PhidgetKind,
  S extends PhidgetSdk<K>,
>(kind: K, input: PhidgetOptions<K, S>): PhidgetOptions<K, S> {
  if (
    !phidgetKinds.includes(kind) ||
    !input ||
    input.profile !== "phidget22-js-3.26.1" ||
    typeof input.sdk !== "function" ||
    !input.address ||
    typeof input.address.isHubPortDevice !== "boolean"
  )
    throw new PhidgetError("input");
  const address = { ...input.address };
  phidgetInteger(address.deviceSerialNumber, 1);
  phidgetInteger(address.hubPort, 0, 255);
  phidgetInteger(address.channel, 0, 255);
  if (
    Object.keys(address).some(
      (k) =>
        ![
          "deviceSerialNumber",
          "hubPort",
          "channel",
          "isHubPortDevice",
        ].includes(k),
    )
  )
    throw new PhidgetError("input");
  let connection = input.connection;
  if (connection?.kind === "network") {
    if (
      !text(connection.uri, 4096) ||
      !connection.uri.length ||
      (connection.passwd !== undefined && !text(connection.passwd, 4096))
    )
      throw new PhidgetError("input");
    let uri: URL;
    try {
      uri = new URL(connection.uri);
    } catch {
      throw new PhidgetError("input");
    }
    if (
      !["phid:", "ws:", "wss:"].includes(uri.protocol) ||
      !uri.hostname ||
      uri.username ||
      uri.password ||
      uri.hash ||
      uri.search
    )
      throw new PhidgetError("input");
    connection = { ...connection, uri: uri.href };
  } else if (
    connection?.kind === "usb" &&
    typeof connection.create === "function"
  )
    connection = { ...connection };
  else throw new PhidgetError("input");
  return {
    ...input,
    source: createSource(input.source),
    address,
    connection,
    configuration: snapshotPhidgetConfiguration(kind, input.configuration),
    timeoutMs: phidgetInteger(input.timeoutMs ?? 15000, 1, 300000),
    closeTimeoutMs: phidgetInteger(input.closeTimeoutMs ?? 2000, 1, 30000),
    maxQueuedEvents: phidgetInteger(input.maxQueuedEvents ?? 128, 1, 4096),
    batchEvents: phidgetInteger(input.batchEvents ?? 64, 1, 256),
  };
}
/** One SDK channel/transport,one constant-time bounded native-event ring,and one demand cursor. SDK callbacks never await a consumer or spawn per-sample workers. */
export function createPhidget<K extends PhidgetKind, S extends PhidgetSdk<K>>(
  kind: K,
  input: PhidgetOptions<K, S>,
): PhidgetSession<K, S> {
  const o = snapshotPhidgetOptions(kind, input),
    addressKey = JSON.stringify([
      o.connection.kind === "network" ? o.connection.uri : "usb",
      kind,
      o.address.deviceSerialNumber,
      o.address.hubPort,
      o.address.channel,
      o.address.isHubPortDevice,
    ]);
  if (o.signal?.aborted) throw new PhidgetError("aborted");
  if (addresses.has(addressKey)) throw new PhidgetError("ownership");
  addresses.add(addressKey);
  const ring: (PhidgetEvent | undefined)[] = new Array(o.maxQueuedEvents!),
    pending = new Set<Promise<unknown>>(),
    life = new AbortController(),
    installed = new Map<string, unknown>();
  let sdk: S | undefined,
    channel: PhidgetNativeChannel<K, S> | undefined,
    transport: PhidgetTransport | undefined,
    native: Native | undefined,
    claimedChannel = false,
    claimedTransport = false,
    closed = false,
    configured = false,
    reading = false,
    head = 0,
    size = 0,
    received = 0,
    delivered = 0,
    sequence = 0,
    error: PhidgetError | undefined,
    metadata: PhidgetMetadata | undefined,
    closing: Promise<PhidgetCloseReport> | undefined,
    lastNativeError: { code: number; description: string } | undefined,
    triggerName: string | undefined;
  let wake: { resolve: () => void; reject: (e: unknown) => void } | undefined;
  const check = () => {
    if (closed || life.signal.aborted)
      throw error ?? new PhidgetError("closed");
  };
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const bounded = <T>(p: Promise<T>): Promise<T> =>
    new Promise((resolve, reject) => {
      const fail = (e: unknown) => {
          clearTimeout(timer);
          life.signal.removeEventListener("abort", abort);
          reject(e);
        },
        abort = () => fail(error ?? new PhidgetError("closed"));
      const timer = setTimeout(() => {
        const e = new PhidgetError("deadline");
        fail(e);
        void close(e);
      }, o.timeoutMs);
      life.signal.addEventListener("abort", abort, { once: true });
      p.then((v) => {
        clearTimeout(timer);
        life.signal.removeEventListener("abort", abort);
        resolve(v);
      }, fail);
      if (life.signal.aborted) abort();
    });
  const fail = (e: unknown) => {
    void close(
      e instanceof PhidgetError
        ? e
        : new PhidgetError(
            "backend",
            Number.isInteger((e as { errorCode?: number })?.errorCode)
              ? (e as { errorCode: number }).errorCode
              : undefined,
          ),
    );
  };
  const identity = () => {
    if (
      !channel?.attached ||
      !channel.isOpen ||
      channel.connection !== transport ||
      !transport?.connected ||
      Object.entries(o.address).some(([key, value]) => native![key] !== value)
    )
      throw new PhidgetError("ownership");
    if (channel.channelClassName !== `Phidget${kind}`)
      throw new PhidgetError("unsupported");
  };
  const liveConfiguration = () => {
    if (!metadata) return;
    const r = metadata.readback;
    if (
      native!.dataInterval !== r.dataIntervalMs ||
      (r.bridgeEnabled !== undefined &&
        native!.bridgeEnabled !== r.bridgeEnabled) ||
      (r.bridgeGainEnum !== undefined &&
        native!.bridgeGain !== r.bridgeGainEnum) ||
      (r.sensorType !== undefined && native!.sensorType !== r.sensorType) ||
      (triggerName && native![triggerName] !== r.changeTrigger)
    )
      throw new PhidgetError("device");
  };
  const nativeError = (code: unknown, description: unknown) => {
    if (closed) return;
    if (
      !Number.isInteger(code) ||
      typeof description !== "string" ||
      description.length > 4096
    ) {
      fail(new PhidgetError("format"));
      return;
    }
    lastNativeError = { code: code as number, description };
    fail(new PhidgetError("device", code as number));
  };
  const receive = (event: PhidgetEvent["event"], args: readonly unknown[]) => {
    if (closed || !configured) return;
    try {
      identity();
      liveConfiguration();
      const value = snapshotPhidgetEvent(event, args, sequence++, Date.now());
      received++;
      if (size === ring.length) throw new PhidgetError("capacity");
      ring[(head + size) % ring.length] = value;
      size++;
      wake?.resolve();
      wake = undefined;
    } catch (e) {
      fail(e);
    }
  };
  const install = (key: string, value: unknown) => {
    if (native![key] != null) throw new PhidgetError("ownership");
    native![key] = value;
    installed.set(key, value);
  };
  const closeNativeTransport = async (value: PhidgetTransport) => {
    try {
      await value.close();
    } finally {
      value.delete();
    }
  };
  async function close(reason?: PhidgetError): Promise<PhidgetCloseReport> {
    if (closing) return closing;
    closed = true;
    error ??= reason;
    o.signal?.removeEventListener("abort", abort);
    life.abort();
    wake?.reject(error ?? new PhidgetError("closed"));
    wake = undefined;
    ring.fill(undefined);
    size = 0;
    if (native)
      for (const [key, handler] of installed)
        if (native[key] === handler) native[key] = null;
    closing = (async () => {
      let finished = false,
        failed = false,
        channelClosed = !claimedChannel,
        transportClosed = !claimedTransport;
      const clean = (async () => {
        // Close transport immediately to stop SDK reconnect. Pending opens may settle later;close again after they settle.
        await Promise.all([
          Promise.resolve().then(async () => {
            try {
              if (channel && claimedChannel) await channel.close();
            } catch {
              failed = true;
            }
          }),
          Promise.resolve().then(async () => {
            try {
              if (transport && claimedTransport)
                await closeNativeTransport(transport);
            } catch {
              failed = true;
            }
          }),
        ]);
        while (pending.size) await Promise.allSettled([...pending]);
        try {
          if (channel && claimedChannel) await channel.close();
        } catch {
          failed = true;
        }
        try {
          if (transport && claimedTransport)
            await closeNativeTransport(transport);
        } catch {
          failed = true;
        }
        channelClosed = !claimedChannel || !channel!.isOpen;
        transportClosed = !claimedTransport || !transport!.connected;
        if (!failed && channelClosed && transportClosed && !pending.size) {
          if (channel) channels.delete(channel);
          if (transport) transports.delete(transport);
          addresses.delete(addressKey);
        }
        finished = true;
      })();
      const safeClean = clean.catch(() => {
        failed = true;
        finished = true;
      });
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([
        safeClean,
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, o.closeTimeoutMs);
        }),
      ]);
      clearTimeout(timer);
      if (!finished && transport && claimedTransport)
        void closeNativeTransport(transport).catch(() => {});
      return {
        forced: !finished || failed || !channelClosed || !transportClosed,
        channelClosed,
        transportClosed,
        pendingOperations: pending.size,
      };
    })();
    return closing;
  }
  const abort = () => {
    void close(new PhidgetError("aborted"));
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = Promise.resolve()
    .then(async () => {
      check();
      sdk = await bounded(track(Promise.resolve().then(o.sdk)));
      check();
      if (!sdk || typeof sdk[kind] !== "function")
        throw new PhidgetError("unsupported");
      const Constructor = sdk[kind];
      channel = new Constructor() as PhidgetNativeChannel<K, S>;
      native = channel as unknown as Native;
      if (
        !channel ||
        channel.isOpen ||
        channels.has(channel) ||
        typeof channel.open !== "function" ||
        typeof channel.close !== "function"
      )
        throw new PhidgetError("ownership");
      channels.add(channel);
      claimedChannel = true;
      if (o.connection.kind === "network") {
        if (typeof sdk.NetworkConnection !== "function")
          throw new PhidgetError("unsupported");
        transport = new sdk.NetworkConnection(o.connection.uri, {
          name: `health-codec:${o.source.connectionId}`,
          passwd: o.connection.passwd,
        });
        if (transports.has(transport) || transport.connected)
          throw new PhidgetError("ownership");
        transports.add(transport);
        claimedTransport = true;
        const connectionNative = transport as unknown as Native;
        connectionNative.onError = nativeError;
        connectionNative.onDisconnect = () => {
          if (!closed) fail(new PhidgetError("closed"));
        };
        if (typeof transport.connect !== "function")
          throw new PhidgetError("unsupported");
        await bounded(track(transport.connect(false)));
        check();
      } else {
        const opening = track(Promise.resolve().then(o.connection.create));
        void opening
          .then(async (late) => {
            if (closed && !transports.has(late)) {
              transports.add(late);
              await track(closeNativeTransport(late));
              if (!late.connected) transports.delete(late);
            }
          })
          .catch(() => {});
        transport = await bounded(opening);
        check();
        if (
          !transport ||
          transports.has(transport) ||
          typeof transport.close !== "function" ||
          typeof transport.delete !== "function"
        )
          throw new PhidgetError("ownership");
        transports.add(transport);
        claimedTransport = true;
      }
      channel.setDeviceSerialNumber(o.address.deviceSerialNumber);
      channel.setHubPort(o.address.hubPort);
      channel.setChannel(o.address.channel);
      channel.setIsHubPortDevice(o.address.isHubPortDevice);
      install("onError", nativeError);
      install("onDetach", () => {
        if (!closed) fail(new PhidgetError("closed"));
      });
      for (const [handler, event] of Object.entries(phidgetEvents[kind]))
        install(handler, (...args: unknown[]) => receive(event, args));
      await bounded(track(channel.open(o.timeoutMs!)));
      check();
      identity();
      const config = o.configuration;
      const invoke = async (name: string, value: unknown) => {
        if (typeof native![name] !== "function")
          throw new PhidgetError("unsupported");
        await bounded(
          track(
            Promise.resolve(
              (native![name] as (value: unknown) => Promise<void>).call(
                channel,
                value,
              ),
            ),
          ),
        );
        check();
      };
      if (config.bridge) {
        if (native.channelSubclass !== 0x41)
          throw new PhidgetError("unsupported");
        await invoke(
          "setBridgeGain",
          [1, 2, 4, 8, 16, 32, 64, 128].indexOf(config.bridge.gain) + 1,
        );
        await invoke("setBridgeEnabled", config.bridge.enabled);
      }
      if (config.sensorType !== undefined)
        await invoke("setSensorType", config.sensorType);
      if (
        typeof native.minDataInterval !== "number" ||
        typeof native.maxDataInterval !== "number" ||
        config.dataIntervalMs < Number(native.minDataInterval) ||
        config.dataIntervalMs > Number(native.maxDataInterval)
      )
        throw new PhidgetError("input");
      await invoke("setDataInterval", config.dataIntervalMs);
      let trigger: string | undefined;
      if (config.changeTrigger !== undefined) {
        trigger = phidgetTriggers[kind as keyof typeof phidgetTriggers];
        if (
          ["VoltageInput", "VoltageRatioInput"].includes(kind) &&
          config.sensorType
        )
          trigger = "sensorValueChangeTrigger";
        triggerName = trigger;
        await invoke(
          "set" + trigger[0].toUpperCase() + trigger.slice(1),
          config.changeTrigger,
        );
      }
      const readback = {
        dataIntervalMs: native.dataInterval as number,
        minDataIntervalMs: native.minDataInterval as number,
        maxDataIntervalMs: native.maxDataInterval as number,
        ...(config.bridge
          ? {
              bridgeEnabled: native.bridgeEnabled as boolean,
              bridgeGainEnum: native.bridgeGain as number,
            }
          : {}),
        ...(["VoltageInput", "VoltageRatioInput"].includes(kind)
          ? { sensorType: native.sensorType as number }
          : {}),
        ...(trigger ? { changeTrigger: native[trigger] as number } : {}),
      };
      if (
        readback.dataIntervalMs !== config.dataIntervalMs ||
        (config.bridge &&
          (readback.bridgeEnabled !== config.bridge.enabled ||
            readback.bridgeGainEnum !==
              [1, 2, 4, 8, 16, 32, 64, 128].indexOf(config.bridge.gain) + 1)) ||
        (config.sensorType !== undefined &&
          readback.sensorType !== config.sensorType) ||
        (trigger && readback.changeTrigger !== config.changeTrigger)
      )
        throw new PhidgetError("device");
      if (
        ["VoltageInput", "VoltageRatioInput"].includes(kind) &&
        readback.sensorType !== (config.sensorType ?? 0)
      )
        throw new PhidgetError("device");
      if (
        !text(channel.deviceName) ||
        !text(channel.channelName) ||
        !Number.isInteger(channel.deviceID) ||
        !Number.isInteger(channel.deviceVersion)
      )
        throw new PhidgetError("format");
      metadata = {
        profile: o.profile,
        kind,
        address: { ...o.address },
        deviceID: channel.deviceID,
        deviceVersion: channel.deviceVersion,
        deviceName: channel.deviceName,
        channelName: channel.channelName,
        connectionName: transport!.name,
        configuration: structuredClone(config),
        readback,
      };
      configured = true;
    })
    .catch((e) => {
      const f = e instanceof PhidgetError ? e : new PhidgetError("backend");
      void close(f);
      throw f;
    });
  void ready.catch(() => {});
  return {
    source: o.source,
    ready,
    get closed() {
      return closed;
    },
    async read() {
      await ready;
      check();
      if (reading) throw new PhidgetError("busy");
      reading = true;
      try {
        identity();
        liveConfiguration();
        if (!size)
          await bounded(
            new Promise<void>((resolve, reject) => {
              wake = { resolve, reject };
            }),
          );
        check();
        const out: PhidgetEvent[] = [];
        while (size && out.length < o.batchEvents!) {
          out.push(ring[head]!);
          ring[head] = undefined;
          head = (head + 1) % ring.length;
          size--;
        }
        delivered += out.length;
        return { source: o.source, events: out };
      } catch (e) {
        fail(e);
        throw e;
      } finally {
        reading = false;
      }
    },
    metadata() {
      check();
      if (!metadata) throw new PhidgetError("busy");
      return structuredClone(metadata);
    },
    nativeChannel() {
      check();
      if (!configured) throw new PhidgetError("busy");
      return channel!;
    },
    nativeSdk() {
      check();
      if (!configured) throw new PhidgetError("busy");
      return sdk!;
    },
    nativeTransport() {
      check();
      if (!configured) throw new PhidgetError("busy");
      return transport!;
    },
    lastNativeError: () =>
      lastNativeError ? { ...lastNativeError } : undefined,
    stats: () => ({ received, queued: size, delivered }),
    close: () => close(),
  };
}
