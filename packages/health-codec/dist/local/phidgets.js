// src/integrations/phidgets/types.ts
var PhidgetError = class extends Error {
  constructor(code, sdkCode) {
    super(`Phidgets: ${code}`);
    this.code = code;
    this.sdkCode = sdkCode;
    this.name = "PhidgetError";
  }
  code;
  sdkCode;
};

// src/integrations/phidgets/events.ts
var phidgetKinds = Object.freeze([
  "VoltageRatioInput",
  "VoltageInput",
  "CurrentInput",
  "TemperatureSensor",
  "PressureSensor",
  "Accelerometer",
  "Gyroscope",
  "Magnetometer",
  "Spatial"
]);
var phidgetEvents = Object.freeze({
  VoltageRatioInput: {
    onVoltageRatioChange: "voltageRatio",
    onSensorChange: "sensorValue"
  },
  VoltageInput: { onVoltageChange: "voltage", onSensorChange: "sensorValue" },
  CurrentInput: { onCurrentChange: "current" },
  TemperatureSensor: { onTemperatureChange: "temperature" },
  PressureSensor: { onPressureChange: "pressure" },
  Accelerometer: { onAccelerationChange: "accelerometer" },
  Gyroscope: { onAngularRateUpdate: "gyroscope" },
  Magnetometer: { onMagneticFieldChange: "magnetometer" },
  Spatial: { onSpatialData: "spatial", onAlgorithmData: "quaternion" }
});
var phidgetTriggers = Object.freeze({
  VoltageRatioInput: "voltageRatioChangeTrigger",
  VoltageInput: "voltageChangeTrigger",
  CurrentInput: "currentChangeTrigger",
  TemperatureSensor: "temperatureChangeTrigger",
  PressureSensor: "pressureChangeTrigger",
  Accelerometer: "accelerationChangeTrigger",
  Magnetometer: "magneticFieldChangeTrigger"
});
function phidgetInteger(n, min = 0, max = 2147483647) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new PhidgetError("input");
  return n;
}
function snapshotPhidgetConfiguration(kind, input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some(
    (k) => !["dataIntervalMs", "bridge", "sensorType", "changeTrigger"].includes(
      k
    )
  ))
    throw new PhidgetError("input");
  const c = structuredClone(input);
  phidgetInteger(c.dataIntervalMs, 1, 6e4);
  if (c.bridge !== void 0) {
    if (!c.bridge || typeof c.bridge !== "object" || kind !== "VoltageRatioInput" || typeof c.bridge.enabled !== "boolean" || ![1, 2, 4, 8, 16, 32, 64, 128].includes(c.bridge.gain) || Object.keys(c.bridge).some((k) => !["enabled", "gain"].includes(k)))
      throw new PhidgetError("input");
  }
  if (c.sensorType !== void 0) {
    if (!["VoltageInput", "VoltageRatioInput"].includes(kind))
      throw new PhidgetError("input");
    phidgetInteger(c.sensorType);
  }
  if (c.changeTrigger !== void 0 && (!Object.hasOwn(phidgetTriggers, kind) || typeof c.changeTrigger !== "number" || !Number.isFinite(c.changeTrigger) || c.changeTrigger < 0))
    throw new PhidgetError("input");
  return c;
}
function snapshotPhidgetEvent(event, args, sequence, receivedTimeMs) {
  const num = (v) => {
    if (typeof v !== "number") throw new PhidgetError("format");
    return v;
  };
  const vector = (v, n) => {
    if (!Array.isArray(v) || v.length !== n) throw new PhidgetError("format");
    return v.map(num);
  };
  const stamp = (v) => {
    const t = num(v);
    if (!Number.isFinite(t)) throw new PhidgetError("format");
    return t;
  };
  let copied;
  if (["voltageRatio", "voltage", "current", "temperature", "pressure"].includes(
    event
  )) {
    if (args.length !== 1) throw new PhidgetError("format");
    copied = [num(args[0])];
  } else if (event === "sensorValue") {
    const unit = args[1];
    if (args.length !== 2 || !unit || !Number.isInteger(unit.unit) || typeof unit.name !== "string" || unit.name.length > 128 || typeof unit.symbol !== "string" || unit.symbol.length > 64)
      throw new PhidgetError("format");
    copied = [
      num(args[0]),
      { unit: unit.unit, name: unit.name, symbol: unit.symbol }
    ];
  } else if (event === "spatial") {
    if (args.length !== 4) throw new PhidgetError("format");
    copied = [
      vector(args[0], 3),
      vector(args[1], 3),
      vector(args[2], 3),
      stamp(args[3])
    ];
  } else if (["accelerometer", "gyroscope", "magnetometer", "quaternion"].includes(event)) {
    if (args.length !== 2) throw new PhidgetError("format");
    copied = [vector(args[0], event === "quaternion" ? 4 : 3), stamp(args[1])];
  } else throw new PhidgetError("unsupported");
  return {
    event,
    args: copied,
    sequence,
    receivedTimeMs
  };
}
function scalarEvents(kind, configuration) {
  if (kind === "VoltageRatioInput")
    return configuration.sensorType ? ["sensorValue"] : ["voltageRatio"];
  if (kind === "VoltageInput")
    return configuration.sensorType ? ["sensorValue"] : ["voltage"];
  return kind === "CurrentInput" ? ["current"] : kind === "TemperatureSensor" ? ["temperature"] : kind === "PressureSensor" ? ["pressure"] : [];
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/phidgets/client.ts
var channels = /* @__PURE__ */ new WeakSet();
var transports = /* @__PURE__ */ new WeakSet();
var addresses = /* @__PURE__ */ new Set();
var text = (v, max = 256) => typeof v === "string" && v.length <= max && !/[\x00-\x1f]/.test(v);
function snapshotPhidgetOptions(kind, input) {
  if (!phidgetKinds.includes(kind) || !input || input.profile !== "phidget22-js-3.26.1" || typeof input.sdk !== "function" || !input.address || typeof input.address.isHubPortDevice !== "boolean")
    throw new PhidgetError("input");
  const address = { ...input.address };
  phidgetInteger(address.deviceSerialNumber, 1);
  phidgetInteger(address.hubPort, 0, 255);
  phidgetInteger(address.channel, 0, 255);
  if (Object.keys(address).some(
    (k) => ![
      "deviceSerialNumber",
      "hubPort",
      "channel",
      "isHubPortDevice"
    ].includes(k)
  ))
    throw new PhidgetError("input");
  let connection = input.connection;
  if (connection?.kind === "network") {
    if (!text(connection.uri, 4096) || !connection.uri.length || connection.passwd !== void 0 && !text(connection.passwd, 4096))
      throw new PhidgetError("input");
    let uri;
    try {
      uri = new URL(connection.uri);
    } catch {
      throw new PhidgetError("input");
    }
    if (!["phid:", "ws:", "wss:"].includes(uri.protocol) || !uri.hostname || uri.username || uri.password || uri.hash || uri.search)
      throw new PhidgetError("input");
    connection = { ...connection, uri: uri.href };
  } else if (connection?.kind === "usb" && typeof connection.create === "function")
    connection = { ...connection };
  else throw new PhidgetError("input");
  return {
    ...input,
    source: createSource(input.source),
    address,
    connection,
    configuration: snapshotPhidgetConfiguration(kind, input.configuration),
    timeoutMs: phidgetInteger(input.timeoutMs ?? 15e3, 1, 3e5),
    closeTimeoutMs: phidgetInteger(input.closeTimeoutMs ?? 2e3, 1, 3e4),
    maxQueuedEvents: phidgetInteger(input.maxQueuedEvents ?? 128, 1, 4096),
    batchEvents: phidgetInteger(input.batchEvents ?? 64, 1, 256)
  };
}
function createPhidget(kind, input) {
  const o = snapshotPhidgetOptions(kind, input), addressKey = JSON.stringify([
    o.connection.kind === "network" ? o.connection.uri : "usb",
    kind,
    o.address.deviceSerialNumber,
    o.address.hubPort,
    o.address.channel,
    o.address.isHubPortDevice
  ]);
  if (o.signal?.aborted) throw new PhidgetError("aborted");
  if (addresses.has(addressKey)) throw new PhidgetError("ownership");
  addresses.add(addressKey);
  const ring = new Array(o.maxQueuedEvents), pending = /* @__PURE__ */ new Set(), life = new AbortController(), installed = /* @__PURE__ */ new Map();
  let sdk, channel, transport, native, claimedChannel = false, claimedTransport = false, closed = false, configured = false, reading = false, head = 0, size = 0, received = 0, delivered = 0, sequence = 0, error, metadata, closing, lastNativeError, triggerName;
  let wake;
  const check = () => {
    if (closed || life.signal.aborted)
      throw error ?? new PhidgetError("closed");
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const bounded2 = (p) => new Promise((resolve, reject) => {
    const fail2 = (e) => {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort2);
      reject(e);
    }, abort2 = () => fail2(error ?? new PhidgetError("closed"));
    const timer = setTimeout(() => {
      const e = new PhidgetError("deadline");
      fail2(e);
      void close(e);
    }, o.timeoutMs);
    life.signal.addEventListener("abort", abort2, { once: true });
    p.then((v) => {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort2);
      resolve(v);
    }, fail2);
    if (life.signal.aborted) abort2();
  });
  const fail = (e) => {
    void close(
      e instanceof PhidgetError ? e : new PhidgetError(
        "backend",
        Number.isInteger(e?.errorCode) ? e.errorCode : void 0
      )
    );
  };
  const identity = () => {
    if (!channel?.attached || !channel.isOpen || channel.connection !== transport || !transport?.connected || Object.entries(o.address).some(([key, value]) => native[key] !== value))
      throw new PhidgetError("ownership");
    if (channel.channelClassName !== `Phidget${kind}`)
      throw new PhidgetError("unsupported");
  };
  const liveConfiguration = () => {
    if (!metadata) return;
    const r = metadata.readback;
    if (native.dataInterval !== r.dataIntervalMs || r.bridgeEnabled !== void 0 && native.bridgeEnabled !== r.bridgeEnabled || r.bridgeGainEnum !== void 0 && native.bridgeGain !== r.bridgeGainEnum || r.sensorType !== void 0 && native.sensorType !== r.sensorType || triggerName && native[triggerName] !== r.changeTrigger)
      throw new PhidgetError("device");
  };
  const nativeError = (code, description) => {
    if (closed) return;
    if (!Number.isInteger(code) || typeof description !== "string" || description.length > 4096) {
      fail(new PhidgetError("format"));
      return;
    }
    lastNativeError = { code, description };
    fail(new PhidgetError("device", code));
  };
  const receive = (event, args) => {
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
      wake = void 0;
    } catch (e) {
      fail(e);
    }
  };
  const install = (key, value) => {
    if (native[key] != null) throw new PhidgetError("ownership");
    native[key] = value;
    installed.set(key, value);
  };
  const closeNativeTransport = async (value) => {
    try {
      await value.close();
    } finally {
      value.delete();
    }
  };
  async function close(reason) {
    if (closing) return closing;
    closed = true;
    error ??= reason;
    o.signal?.removeEventListener("abort", abort);
    life.abort();
    wake?.reject(error ?? new PhidgetError("closed"));
    wake = void 0;
    ring.fill(void 0);
    size = 0;
    if (native) {
      for (const [key, handler] of installed)
        if (native[key] === handler) native[key] = null;
    }
    closing = (async () => {
      let finished = false, failed = false, channelClosed = !claimedChannel, transportClosed = !claimedTransport;
      const clean = (async () => {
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
          })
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
        channelClosed = !claimedChannel || !channel.isOpen;
        transportClosed = !claimedTransport || !transport.connected;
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
      let timer;
      await Promise.race([
        safeClean,
        new Promise((resolve) => {
          timer = setTimeout(resolve, o.closeTimeoutMs);
        })
      ]);
      clearTimeout(timer);
      if (!finished && transport && claimedTransport)
        void closeNativeTransport(transport).catch(() => {
        });
      return {
        forced: !finished || failed || !channelClosed || !transportClosed,
        channelClosed,
        transportClosed,
        pendingOperations: pending.size
      };
    })();
    return closing;
  }
  const abort = () => {
    void close(new PhidgetError("aborted"));
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = Promise.resolve().then(async () => {
    check();
    sdk = await bounded2(track(Promise.resolve().then(o.sdk)));
    check();
    if (!sdk || typeof sdk[kind] !== "function")
      throw new PhidgetError("unsupported");
    const Constructor = sdk[kind];
    channel = new Constructor();
    native = channel;
    if (!channel || channel.isOpen || channels.has(channel) || typeof channel.open !== "function" || typeof channel.close !== "function")
      throw new PhidgetError("ownership");
    channels.add(channel);
    claimedChannel = true;
    if (o.connection.kind === "network") {
      if (typeof sdk.NetworkConnection !== "function")
        throw new PhidgetError("unsupported");
      transport = new sdk.NetworkConnection(o.connection.uri, {
        name: `health-codec:${o.source.connectionId}`,
        passwd: o.connection.passwd
      });
      if (transports.has(transport) || transport.connected)
        throw new PhidgetError("ownership");
      transports.add(transport);
      claimedTransport = true;
      const connectionNative = transport;
      connectionNative.onError = nativeError;
      connectionNative.onDisconnect = () => {
        if (!closed) fail(new PhidgetError("closed"));
      };
      if (typeof transport.connect !== "function")
        throw new PhidgetError("unsupported");
      await bounded2(track(transport.connect(false)));
      check();
    } else {
      const opening = track(Promise.resolve().then(o.connection.create));
      void opening.then(async (late) => {
        if (closed && !transports.has(late)) {
          transports.add(late);
          await track(closeNativeTransport(late));
          if (!late.connected) transports.delete(late);
        }
      }).catch(() => {
      });
      transport = await bounded2(opening);
      check();
      if (!transport || transports.has(transport) || typeof transport.close !== "function" || typeof transport.delete !== "function")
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
      install(handler, (...args) => receive(event, args));
    await bounded2(track(channel.open(o.timeoutMs)));
    check();
    identity();
    const config = o.configuration;
    const invoke = async (name, value) => {
      if (typeof native[name] !== "function")
        throw new PhidgetError("unsupported");
      await bounded2(
        track(
          Promise.resolve(
            native[name].call(
              channel,
              value
            )
          )
        )
      );
      check();
    };
    if (config.bridge) {
      if (native.channelSubclass !== 65)
        throw new PhidgetError("unsupported");
      await invoke(
        "setBridgeGain",
        [1, 2, 4, 8, 16, 32, 64, 128].indexOf(config.bridge.gain) + 1
      );
      await invoke("setBridgeEnabled", config.bridge.enabled);
    }
    if (config.sensorType !== void 0)
      await invoke("setSensorType", config.sensorType);
    if (typeof native.minDataInterval !== "number" || typeof native.maxDataInterval !== "number" || config.dataIntervalMs < Number(native.minDataInterval) || config.dataIntervalMs > Number(native.maxDataInterval))
      throw new PhidgetError("input");
    await invoke("setDataInterval", config.dataIntervalMs);
    let trigger;
    if (config.changeTrigger !== void 0) {
      trigger = phidgetTriggers[kind];
      if (["VoltageInput", "VoltageRatioInput"].includes(kind) && config.sensorType)
        trigger = "sensorValueChangeTrigger";
      triggerName = trigger;
      await invoke(
        "set" + trigger[0].toUpperCase() + trigger.slice(1),
        config.changeTrigger
      );
    }
    const readback = {
      dataIntervalMs: native.dataInterval,
      minDataIntervalMs: native.minDataInterval,
      maxDataIntervalMs: native.maxDataInterval,
      ...config.bridge ? {
        bridgeEnabled: native.bridgeEnabled,
        bridgeGainEnum: native.bridgeGain
      } : {},
      ...["VoltageInput", "VoltageRatioInput"].includes(kind) ? { sensorType: native.sensorType } : {},
      ...trigger ? { changeTrigger: native[trigger] } : {}
    };
    if (readback.dataIntervalMs !== config.dataIntervalMs || config.bridge && (readback.bridgeEnabled !== config.bridge.enabled || readback.bridgeGainEnum !== [1, 2, 4, 8, 16, 32, 64, 128].indexOf(config.bridge.gain) + 1) || config.sensorType !== void 0 && readback.sensorType !== config.sensorType || trigger && readback.changeTrigger !== config.changeTrigger)
      throw new PhidgetError("device");
    if (["VoltageInput", "VoltageRatioInput"].includes(kind) && readback.sensorType !== (config.sensorType ?? 0))
      throw new PhidgetError("device");
    if (!text(channel.deviceName) || !text(channel.channelName) || !Number.isInteger(channel.deviceID) || !Number.isInteger(channel.deviceVersion))
      throw new PhidgetError("format");
    metadata = {
      profile: o.profile,
      kind,
      address: { ...o.address },
      deviceID: channel.deviceID,
      deviceVersion: channel.deviceVersion,
      deviceName: channel.deviceName,
      channelName: channel.channelName,
      connectionName: transport.name,
      configuration: structuredClone(config),
      readback
    };
    configured = true;
  }).catch((e) => {
    const f = e instanceof PhidgetError ? e : new PhidgetError("backend");
    void close(f);
    throw f;
  });
  void ready.catch(() => {
  });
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
          await bounded2(
            new Promise((resolve, reject) => {
              wake = { resolve, reject };
            })
          );
        check();
        const out = [];
        while (size && out.length < o.batchEvents) {
          out.push(ring[head]);
          ring[head] = void 0;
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
      return channel;
    },
    nativeSdk() {
      check();
      if (!configured) throw new PhidgetError("busy");
      return sdk;
    },
    nativeTransport() {
      check();
      if (!configured) throw new PhidgetError("busy");
      return transport;
    },
    lastNativeError: () => lastNativeError ? { ...lastNativeError } : void 0,
    stats: () => ({ received, queued: size, delivered }),
    close: () => close()
  };
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/phidgets/device.ts
var scalarMetrics = [
  "force",
  "torque",
  "weight",
  "temperature",
  "pressure",
  "ecg",
  "emg",
  "eeg",
  "ppg",
  "eda",
  "respiration",
  "power",
  "speed"
];
function phidgetDevice(kind, mapping, input) {
  const options = snapshotPhidgetOptions(kind, input), selected = structuredClone(mapping), available = scalarEvents(kind, options.configuration);
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping) || !Object.keys(mapping).length)
    throw new PhidgetError("input");
  for (const [key, value] of Object.entries(selected)) {
    if (["activity", "profile", "events"].includes(key)) {
      if (value !== true) throw new PhidgetError("input");
      continue;
    }
    if (["accelerometer", "gyroscope", "magnetometer"].includes(key)) {
      if (value !== true || kind !== "Spatial" && kind.toLowerCase() !== key)
        throw new PhidgetError("input");
      continue;
    }
    const binding = value;
    if (!scalarMetrics.includes(key) || !binding || typeof binding !== "object" || Array.isArray(binding) || Object.keys(binding).some(
      (k) => !["from", "unit", "calibration"].includes(k)
    ) || !available.includes(binding.from) || typeof binding.unit !== "string" || !binding.unit.length || binding.unit.length > 64)
      throw new PhidgetError("input");
    if (binding.calibration !== void 0) {
      const c = binding.calibration;
      if (!c || typeof c !== "object" || typeof c.zero !== "number" || !Number.isFinite(c.zero) || typeof c.scale !== "number" || !Number.isFinite(c.scale) || c.scale === 0 || Object.keys(c).some((k) => !["zero", "scale"].includes(k)))
        throw new PhidgetError("input");
    }
    if (["voltageRatio", "voltage", "current"].includes(binding.from) && !binding.calibration)
      throw new PhidgetError("input");
  }
  const metadata = /* @__PURE__ */ new WeakMap();
  const routes = Object.fromEntries(
    Object.entries(selected).map(([key, value]) => [
      key,
      {
        read: async (c) => key === "profile" ? { source: options.source, events: [] } : c.read(),
        select: (batch, c) => {
          if (key === "profile") return structuredClone(metadata.get(c));
          if (key === "activity") return batch;
          if (key === "events")
            return {
              data: {
                events: batch.events.map((e) => {
                  const timestamp = e.event === "spatial" ? e.args[3] : [
                    "accelerometer",
                    "gyroscope",
                    "magnetometer",
                    "quaternion"
                  ].includes(e.event) ? e.args[1] : void 0;
                  return {
                    clock: typeof timestamp === "number" ? {
                      kind: "device",
                      value: timestamp,
                      unit: "source-native",
                      clockId: `${options.source.connectionId}:sdk-event-time`
                    } : { kind: "utc-ms", timeMs: e.receivedTimeMs },
                    code: { system: "phidget22/event", value: e.event },
                    channel: options.address.channel
                  };
                })
              },
              raw: [batch],
              done: false
            };
          const entries = batch.events.map((event, index) => ({
            event,
            index
          }));
          if (["accelerometer", "gyroscope", "magnetometer"].includes(key)) {
            const matched2 = entries.filter(
              ({ event }) => event.event === "spatial" || event.event === key
            );
            if (!matched2.length) return;
            const values2 = new Float64Array(matched2.length * 3), finite2 = new Uint8Array(values2.length), sourceIndexes2 = new Uint32Array(matched2.length), nativeTimestamps = new Float64Array(matched2.length);
            matched2.forEach(({ event, index }, row) => {
              const v = event.event === "spatial" ? event.args[["accelerometer", "gyroscope", "magnetometer"].indexOf(
                key
              )] : event.args[0];
              for (let axis = 0; axis < 3; axis++) {
                values2[row * 3 + axis] = v[axis];
                finite2[row * 3 + axis] = Number.isFinite(v[axis]) ? 1 : 0;
              }
              sourceIndexes2[row] = index;
              nativeTimestamps[row] = event.event === "spatial" ? event.args[3] : event.args[1];
            });
            return {
              values: values2,
              finite: finite2,
              sourceIndexes: sourceIndexes2,
              nativeTimestamps,
              axes: ["x", "y", "z"],
              unit: "source-native",
              clock: {
                kind: "device",
                unit: "source-native",
                clockId: `${options.source.connectionId}:sdk-event-time`
              }
            };
          }
          const binding = value, matched = entries.filter(
            ({ event }) => event.event === binding.from
          );
          if (!matched.length) return;
          const values = new Float64Array(matched.length), nativeValues = new Float64Array(matched.length), finite = new Uint8Array(matched.length), sourceIndexes = new Uint32Array(matched.length), receivedTimeMs = new Float64Array(matched.length), nativeSensorUnits = [];
          for (let row = 0; row < matched.length; row++) {
            const { event, index } = matched[row], nativeValue = event.args[0];
            nativeValues[row] = nativeValue;
            values[row] = binding.calibration ? (nativeValue - binding.calibration.zero) * binding.calibration.scale : nativeValue;
            finite[row] = Number.isFinite(values[row]) ? 1 : 0;
            sourceIndexes[row] = index;
            receivedTimeMs[row] = event.receivedTimeMs;
            nativeSensorUnits.push(
              event.event === "sensorValue" ? { ...event.args[1] } : void 0
            );
          }
          return {
            values,
            nativeValues,
            finite,
            sourceIndexes,
            receivedTimeMs,
            nativeSensorUnits,
            unit: binding.unit,
            from: binding.from,
            calibration: binding.calibration ? { ...binding.calibration } : void 0,
            clock: { kind: "unspecified" }
          };
        }
      }
    ])
  );
  return pullDevice({
    id: `phidgets:${kind}`,
    transport: options.source.transport,
    routes,
    connect: (_input, signal) => createPhidget(kind, { ...options, signal }),
    validate: (c) => {
      metadata.set(c, c.metadata());
    }
  });
}
export {
  PhidgetError,
  createPhidget,
  phidgetDevice,
  phidgetEvents,
  phidgetInteger,
  phidgetKinds,
  phidgetTriggers,
  scalarEvents,
  snapshotPhidgetConfiguration,
  snapshotPhidgetEvent,
  snapshotPhidgetOptions
};
