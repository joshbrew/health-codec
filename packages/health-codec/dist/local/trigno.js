// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/delsys/protocol.ts
var trignoPorts = {
  primary: { port: 50043, channels: 16 },
  aux: { port: 50044, channels: 144 },
  legacyPrimary: { port: 50041, channels: 16 },
  legacyAux: { port: 50042, channels: 48 }
};
var TrignoError = class extends Error {
  constructor(code, reply) {
    super(`Trigno ${code}`);
    this.code = code;
    this.reply = reply;
    this.name = "TrignoError";
  }
  code;
  reply;
};
var bound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new TrignoError("input");
  return n;
};
var TrignoReplyDecoder = class {
  constructor(maxBytes = 65536) {
    this.maxBytes = maxBytes;
    bound(maxBytes, 16, 1048576);
    this.bytes = new Uint8Array(maxBytes);
  }
  maxBytes;
  bytes;
  length = 0;
  text = new TextDecoder();
  push(input) {
    if (!(input instanceof Uint8Array) || input.length > this.maxBytes)
      throw new TrignoError("bounds");
    const out = [];
    for (const byte of input) {
      if (byte !== 10 && byte !== 13 && (byte < 32 || byte > 126))
        throw new TrignoError("protocol");
      if (this.length >= this.maxBytes) throw new TrignoError("bounds");
      this.bytes[this.length++] = byte;
      const n = this.length;
      if (n >= 4 && this.bytes[n - 4] === 13 && this.bytes[n - 3] === 10 && this.bytes[n - 2] === 13 && this.bytes[n - 1] === 10) {
        if (n === 4 || out.length >= 32) throw new TrignoError("protocol");
        out.push(this.text.decode(this.bytes.subarray(0, n - 4)));
        this.length = 0;
      }
    }
    return out;
  }
  finish() {
    if (this.length) throw new TrignoError("protocol");
  }
};
var TrignoDataDecoder = class {
  constructor(port, littleEndian, sampleRateHz, maxRows = 1024) {
    this.port = port;
    this.littleEndian = littleEndian;
    this.sampleRateHz = sampleRateHz;
    this.maxRows = maxRows;
    if (!Object.hasOwn(trignoPorts, port) || typeof littleEndian !== "boolean" || !Number.isFinite(sampleRateHz) || sampleRateHz <= 0 || sampleRateHz > 1e6)
      throw new TrignoError("input");
    bound(maxRows, 1, 65536);
    this.channels = trignoPorts[port].channels;
    this.rowBytes = this.channels * 4;
  }
  port;
  littleEndian;
  sampleRateHz;
  maxRows;
  tail = new Uint8Array(0);
  sequence = 0;
  sampleIndex = 0;
  channels;
  rowBytes;
  push(input) {
    if (!(input instanceof Uint8Array) || input.length > 1048576)
      throw new TrignoError("bounds");
    let bytes = input;
    if (this.tail.length) {
      bytes = new Uint8Array(this.tail.length + input.length);
      bytes.set(this.tail);
      bytes.set(input, this.tail.length);
    }
    const complete = Math.floor(bytes.length / this.rowBytes) * this.rowBytes, out = [];
    for (let offset = 0; offset < complete; ) {
      const count = Math.min(this.maxRows, (complete - offset) / this.rowBytes), raw = bytes.slice(offset, offset + count * this.rowBytes), view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), values = new Float32Array(count * this.channels);
      if (!Number.isSafeInteger(this.sampleIndex + count) || !Number.isSafeInteger(this.sequence + 1))
        throw new TrignoError("bounds");
      for (let i = 0; i < values.length; i++)
        values[i] = view.getFloat32(i * 4, this.littleEndian);
      out.push({
        port: this.port,
        sequence: this.sequence++,
        firstSampleIndex: this.sampleIndex,
        sampleRateHz: this.sampleRateHz,
        samples: { values, shape: [count, this.channels], layout: "row-major" },
        raw,
        nativeLoss: null,
        transportLoss: null,
        acquisitionTimestamps: null
      });
      this.sampleIndex += count;
      offset += raw.length;
    }
    this.tail = bytes.slice(complete);
    return out;
  }
  finish() {
    if (this.tail.length) throw new TrignoError("protocol");
  }
  get pendingBytes() {
    return this.tail.length;
  }
  /** Exact uncompleted row bytes retained for diagnostics,never emitted as samples. */
  get pendingRaw() {
    return this.tail.slice();
  }
};
var trignoQueries = {
  version: "VERSION?",
  master: "MASTER?",
  slave: "SLAVE?",
  triggers: "TRIGGER?",
  backwardsCompatibility: "BACKWARDS COMPATIBILITY?",
  upsampling: "UPSAMPLING?",
  frameInterval: "FRAME INTERVAL?",
  maxSamplesEmg: "MAX SAMPLES EMG?",
  maxSamplesAux: "MAX SAMPLES AUX?",
  endianness: "ENDIANNESS?",
  baseSerial: "BASE SERIAL?",
  baseFirmware: "BASE FIRMWARE?"
};
var trignoSensorQueries = {
  type: "TYPE?",
  serial: "SERIAL?",
  firmware: "FIRMWARE?",
  paired: "PAIRED?",
  active: "ACTIVE?",
  emgChannelCount: "EMGCHANNELCOUNT?",
  auxChannelCount: "AUXCHANNELCOUNT?",
  startIndex: "STARTINDEX?",
  channelCount: "CHANNELCOUNT?",
  mode: "MODE?"
};
var trignoChannelQueries = {
  gain: "GAIN?",
  samples: "SAMPLES?",
  rate: "RATE?",
  units: "UNITS?"
};
function trignoQueryCommand(query) {
  return Object.hasOwn(trignoQueries, query) ? trignoQueries[query] : (() => {
    throw new TrignoError("input");
  })();
}
function trignoSensorCommand(slot, query) {
  bound(slot, 1, 16);
  if (!Object.hasOwn(trignoSensorQueries, query))
    throw new TrignoError("input");
  return `SENSOR ${slot} ${trignoSensorQueries[query]}`;
}
function trignoChannelCommand(slot, channel, query) {
  bound(slot, 1, 16);
  bound(channel, 1, 16);
  if (!Object.hasOwn(trignoChannelQueries, query))
    throw new TrignoError("input");
  return `SENSOR ${slot} CHANNEL ${channel} ${trignoChannelQueries[query]}`;
}

// src/integrations/delsys/client.ts
function fail(code) {
  throw new TrignoError(code);
}
var positive = (text, integer = false) => {
  if (!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text.trim()))
    fail("protocol");
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0 || integer && !Number.isSafeInteger(n))
    fail("protocol");
  return n;
};
var yes = (text) => {
  if (!["YES", "NO"].includes(text.trim())) fail("protocol");
  return text.trim() === "YES";
};
function createTrignoConnection(input) {
  const source = createSource(input.source), ports = [...input.ports ?? ["primary"]], slots = [...input.slots ?? []], maxPending = input.maxPendingBlocks ?? 64, timeout = input.timeoutMs ?? 3e4, connectControl = input.connectControl, connectData = input.connectData, externalSignal = input.signal, legacyRates = { ...input.legacySampleRates };
  const maxMetadata = input.maxMetadataBytes ?? 1048576, clockPrefix = "trigno-received:" + globalThis.crypto.randomUUID();
  if (!Number.isSafeInteger(maxMetadata) || maxMetadata < 1 || maxMetadata > 8388608)
    fail("input");
  let indexing = true, metadataBytes = 0;
  if (input.ownership !== "exclusive") fail("ownership");
  if (!ports.length || ports.length > 4 || new Set(ports).size !== ports.length || ports.some((port) => !Object.hasOwn(trignoPorts, port)) || new Set(slots).size !== slots.length || slots.length > 16 || slots.some((v) => !Number.isInteger(v) || v < 1 || v > 16) || !Number.isInteger(maxPending) || maxPending < 1 || maxPending > 1024 || !Number.isInteger(timeout) || timeout < 1 || timeout > 12e4 || typeof connectControl !== "function" || typeof connectData !== "function")
    fail("input");
  const maxRows = input.maxRows ?? 1024;
  if (!Number.isSafeInteger(maxRows) || maxRows < 1 || maxRows > 65536)
    fail("input");
  for (const port of ports)
    if (port === "legacyPrimary" || port === "legacyAux") {
      const rate = legacyRates[port];
      if (!Number.isFinite(rate) || rate <= 0 || rate > 1e6)
        fail("input");
    }
  const replies = new TrignoReplyDecoder(input.maxReplyBytes), replyQueue = [], life = new AbortController();
  const owned = /* @__PURE__ */ new Map();
  const streams = /* @__PURE__ */ new Map();
  let starting, lastStartReply;
  let lastStopReply;
  let control, descriptor, closed = false, commandBusy = false, started = false, startPending = false, everStarted = false, closePromise;
  const abort = () => {
    void close();
  };
  externalSignal?.addEventListener("abort", abort, { once: true });
  const check = () => {
    if (externalSignal?.aborted) fail("aborted");
    if (closed) fail("closed");
  };
  async function own(open, kind) {
    check();
    const p = await open();
    owned.set(p, kind);
    try {
      if (closed || life.signal.aborted) fail("closed");
      await p.ready;
      if (closed) fail("closed");
      return p;
    } catch (e) {
      await p.close();
      throw e;
    }
  }
  async function frame(signal) {
    while (!replyQueue.length) {
      const bytes = await control.read({ signal }), messages = replies.push(bytes.bytes);
      replyQueue.push(...messages);
    }
    return replyQueue.shift();
  }
  async function timed(fn) {
    const call = new AbortController(), abort2 = () => call.abort();
    life.signal.addEventListener("abort", abort2, { once: true });
    let expired = false;
    let rejectAbort = () => {
    };
    const interrupted = new Promise((_resolve, reject) => {
      rejectAbort = () => reject(
        new TrignoError(
          expired ? "deadline" : externalSignal?.aborted ? "aborted" : "closed"
        )
      );
      call.signal.addEventListener("abort", rejectAbort, { once: true });
    });
    const timer = setTimeout(() => {
      expired = true;
      call.abort();
    }, timeout);
    try {
      if (life.signal.aborted) fail("closed");
      const v = await Promise.race([fn(call.signal), interrupted]);
      if (expired) fail("deadline");
      return v;
    } catch (e) {
      if (expired) fail("deadline");
      if (externalSignal?.aborted) fail("aborted");
      if (e instanceof TrignoError) throw e;
      throw new TrignoError("transport");
    } finally {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort2);
      call.signal.removeEventListener("abort", rejectAbort);
    }
  }
  async function request(command, closing = false) {
    if (!closing) check();
    if (commandBusy) fail("busy");
    commandBusy = true;
    try {
      return await timed(async (signal) => {
        await control.write(new TextEncoder().encode(command + "\r\n\r\n"), {
          signal
        });
        for (let i = 0; i < 32; i++) {
          const text = await frame(signal);
          if (text === "STOPPED") {
            started = false;
            continue;
          }
          if (text === "INVALID COMMAND" || text === "CANNOT COMPLETE")
            throw new TrignoError("native-rejected", { command, text });
          if (indexing) {
            metadataBytes += (text.length + command.length) * 2;
            if (metadataBytes > maxMetadata) fail("bounds");
          }
          return Object.freeze({
            command,
            text,
            value: text,
            lines: Object.freeze(text.split("\r\n"))
          });
        }
        throw new TrignoError("bounds");
      });
    } finally {
      commandBusy = false;
    }
  }
  function numberText(text) {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text.trim()) || !Number.isFinite(Number(text)))
      fail("protocol");
    return Number(text);
  }
  async function query(q) {
    const reply = await request(trignoQueryCommand(q));
    let value = reply.text;
    if (q === "master" || q === "slave") value = yes(reply.text);
    else if (["frameInterval", "maxSamplesEmg", "maxSamplesAux"].includes(q))
      value = numberText(reply.text);
    else if (q === "endianness") {
      value = reply.text.trim();
      if (value !== "LITTLE" && value !== "BIG") fail("protocol");
    }
    if (!indexing && [
      "endianness",
      "frameInterval",
      "maxSamplesEmg",
      "maxSamplesAux",
      "backwardsCompatibility",
      "upsampling"
    ].includes(q)) {
      const old = descriptor.raw[q];
      if (old && old.value !== value) {
        await close();
        fail("protocol");
      }
    }
    return Object.freeze({ ...reply, value });
  }
  async function sensorQuery(slot, q) {
    const reply = await request(trignoSensorCommand(slot, q)), value = q === "paired" || q === "active" ? yes(reply.text) : [
      "emgChannelCount",
      "auxChannelCount",
      "startIndex",
      "channelCount"
    ].includes(q) ? numberText(reply.text) : reply.text;
    return Object.freeze({ ...reply, value });
  }
  async function channelQuery(slot, ch, q) {
    const reply = await request(trignoChannelCommand(slot, ch, q)), value = q === "units" ? reply.text : numberText(reply.text);
    return Object.freeze({ ...reply, value });
  }
  async function sensor(slot) {
    const raw = {
      paired: await sensorQuery(slot, "paired")
    };
    if (!yes(raw.paired.text))
      return Object.freeze({ slot, paired: false, raw: Object.freeze(raw) });
    for (const key of [
      "type",
      "serial",
      "firmware",
      "active",
      "emgChannelCount",
      "auxChannelCount",
      "startIndex",
      "channelCount",
      "mode"
    ])
      raw[key] = await sensorQuery(slot, key);
    const count = positive(raw.channelCount.text, true);
    if (!yes(raw.active.text))
      return Object.freeze({
        slot,
        paired: true,
        active: false,
        type: raw.type.text,
        serial: raw.serial.text,
        firmware: raw.firmware.text,
        mode: raw.mode.text,
        raw: Object.freeze(raw)
      });
    if (count > 16) fail("bounds");
    const channels = [];
    for (let ch = 1; ch <= count; ch++) {
      const gain = await channelQuery(slot, ch, "gain"), samples = await channelQuery(slot, ch, "samples"), rate = await channelQuery(slot, ch, "rate"), units = await channelQuery(slot, ch, "units");
      channels.push(
        Object.freeze({
          index: ch,
          gain: positive(gain.text),
          nativeSamplesPerFrame: positive(samples.text, true),
          nativeRateHz: positive(rate.text),
          unit: units.text,
          raw: Object.freeze({ gain, samples, rate, units })
        })
      );
    }
    const start2 = positive(raw.startIndex.text, true), emg = positive(raw.emgChannelCount.text, true), aux = positive(raw.auxChannelCount.text, true);
    if (start2 + emg > 16 || start2 * 9 + aux > 144 || count !== emg + aux)
      fail("protocol");
    return Object.freeze({
      slot,
      paired: true,
      active: yes(raw.active.text),
      type: raw.type.text,
      serial: raw.serial.text,
      firmware: raw.firmware.text,
      mode: raw.mode.text,
      startIndex: start2,
      emgChannelCount: emg,
      auxChannelCount: aux,
      channels: Object.freeze(channels),
      raw: Object.freeze(raw)
    });
  }
  const ready = (async () => {
    try {
      check();
      control = await own(() => connectControl(life.signal), "control");
      const greeting = await timed((signal) => frame(signal)), raw = {};
      metadataBytes += greeting.length * 2;
      if (metadataBytes > maxMetadata) fail("bounds");
      raw.master = await query("master");
      if (!yes(raw.master.text)) fail("ownership");
      const queries = [
        "version",
        "baseSerial",
        "baseFirmware",
        "endianness",
        "frameInterval",
        "backwardsCompatibility",
        "upsampling"
      ];
      if (ports.some((p) => p === "primary" || p === "legacyPrimary"))
        queries.push("maxSamplesEmg");
      if (ports.some((p) => p === "aux" || p === "legacyAux"))
        queries.push("maxSamplesAux");
      for (const q of queries) raw[q] = await query(q);
      const endian = raw.endianness.text.trim();
      if (endian !== "LITTLE" && endian !== "BIG") fail("protocol");
      const interval = positive(raw.frameInterval.text);
      if (!interval || interval > 10) fail("protocol");
      const sensors = [];
      for (const slot of slots) sensors.push(await sensor(slot));
      const portDescriptors = ports.map((port) => {
        const maxSamples = positive(
          (port === "primary" || port === "legacyPrimary" ? raw.maxSamplesEmg : raw.maxSamplesAux).text,
          true
        );
        if (maxSamples < 1 || maxSamples > 65536) fail("protocol");
        const rate = port === "legacyPrimary" || port === "legacyAux" ? legacyRates[port] : maxSamples / interval;
        return Object.freeze({
          port,
          channelCount: trignoPorts[port].channels,
          littleEndian: endian === "LITTLE",
          sampleRateHz: rate,
          frameIntervalSeconds: interval,
          maxSamplesPerFrame: maxSamples,
          clockId: clockPrefix + ":" + port
        });
      });
      descriptor = Object.freeze({
        source,
        greeting,
        version: raw.version.text,
        baseSerial: raw.baseSerial.text,
        baseFirmware: raw.baseFirmware.text,
        ports: Object.freeze(portDescriptors),
        backwardsCompatibility: raw.backwardsCompatibility.text,
        upsampling: raw.upsampling.text,
        sensors: Object.freeze(sensors),
        raw: Object.freeze(raw)
      });
      for (const meta of portDescriptors) {
        const socket = await own(
          () => connectData(meta.port, life.signal),
          meta.port
        );
        streams.set(meta.port, {
          socket,
          meta,
          decoder: new TrignoDataDecoder(
            meta.port,
            meta.littleEndian,
            meta.sampleRateHz,
            maxRows
          ),
          blocks: [],
          reading: false
        });
      }
      indexing = false;
      return descriptor;
    } catch (e) {
      await close();
      if (e instanceof TrignoError) throw e;
      throw new TrignoError("transport");
    }
  })();
  void ready.catch(() => {
  });
  async function start() {
    await ready;
    check();
    if (started) return lastStartReply;
    if (starting) return starting;
    if (everStarted) throw new TrignoError("stopped");
    starting = (async () => {
      startPending = true;
      try {
        const reply = await request("START");
        if (reply.text !== "OK") throw new TrignoError("protocol");
        started = true;
        everStarted = true;
        startPending = false;
        lastStartReply = reply;
        return reply;
      } catch (error) {
        if (error instanceof TrignoError && (error.code === "native-rejected" || error.code === "busy"))
          startPending = false;
        throw error;
      }
    })();
    try {
      return await starting;
    } finally {
      starting = void 0;
    }
  }
  async function stop() {
    await ready;
    check();
    if ([...streams.values()].some((s) => s.reading))
      throw new TrignoError("busy");
    if (!started) throw new TrignoError("stopped");
    const reply = await request("STOP");
    if (reply.text !== "OK") throw new TrignoError("protocol");
    lastStopReply = { command: reply.command, text: reply.text };
    started = false;
    return reply;
  }
  function close() {
    if (closePromise) return closePromise;
    closed = true;
    externalSignal?.removeEventListener("abort", abort);
    closePromise = (async () => {
      const reports = [];
      async function dispose(port) {
        try {
          reports.push({ port: owned.get(port), report: await port.close() });
        } catch {
          reports.push({
            port: owned.get(port),
            report: { error: "transport" }
          });
        }
        owned.delete(port);
      }
      for (const [socket, kind] of [...owned])
        if (kind !== "control") await dispose(socket);
      let stop2 = everStarted ? "already-stopped" : "not-started", stopError;
      if (started || startPending) {
        stop2 = "failed";
        stopError = commandBusy ? "command-busy" : "transport-closed";
        if (control && !control.closed && !commandBusy) {
          try {
            const reply = await request("STOP", true);
            lastStopReply = { command: reply.command, text: reply.text };
            if (reply.text === "OK") {
              stop2 = "acknowledged";
              started = false;
              startPending = false;
              stopError = void 0;
            }
          } catch (error) {
            if (error instanceof TrignoError) {
              stopError = error.code;
              if (error.reply) lastStopReply = error.reply;
            } else stopError = "transport";
          }
        }
      }
      life.abort();
      for (const [socket] of [...owned]) await dispose(socket);
      for (const stream of streams.values()) stream.blocks.length = 0;
      return Object.freeze({
        stop: stop2,
        stopReply: lastStopReply,
        stopError,
        portReports: Object.freeze(reports),
        trailingBytes: Object.freeze(
          Object.fromEntries(
            [...streams].map(([port, state]) => [
              port,
              state.decoder.pendingRaw
            ])
          )
        )
      });
    })();
    return closePromise;
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    start,
    stop,
    close,
    async query(q) {
      await ready;
      return query(q);
    },
    async querySensor(slot, q) {
      await ready;
      return sensorQuery(slot, q);
    },
    async queryChannel(slot, ch, q) {
      await ready;
      return channelQuery(slot, ch, q);
    },
    async read(port) {
      await ready;
      check();
      const stream = streams.get(port);
      if (!stream) throw new TrignoError("input");
      if (stream.reading) throw new TrignoError("busy");
      stream.reading = true;
      try {
        if (!started) await start();
        while (!stream.blocks.length) {
          const packet = await timed(
            (signal) => stream.socket.read({ signal })
          );
          check();
          const decoded = stream.decoder.push(packet.bytes);
          if (decoded.length > maxPending) fail("bounds");
          for (const b of decoded)
            stream.blocks.push({
              ...b,
              source,
              clockId: stream.meta.clockId,
              descriptor,
              portDescriptor: stream.meta
            });
        }
        return stream.blocks.shift();
      } catch (error) {
        await close();
        if (error instanceof TrignoError) throw error;
        throw new TrignoError("transport");
      } finally {
        stream.reading = false;
      }
    }
  });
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
  const fail2 = (s, error) => {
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
    const abort = () => fail2(s, new LocalDeviceError("aborted"));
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
      fail2(s, error);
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
      const abort = () => fail2(s, new LocalDeviceError("aborted"));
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

// src/integrations/delsys/device.ts
function trignoDevice(mapping, connect) {
  const entries = Object.entries(mapping);
  if (!entries.length || entries.some(
    ([metric, port]) => !Object.hasOwn(healthGetters, metric) || !Object.hasOwn(trignoPorts, port)
  ) || new Set(entries.map(([, port]) => port)).size !== entries.length)
    throw new TrignoError("input");
  const routes = Object.fromEntries(
    entries.map(([metric, port]) => [
      metric,
      {
        readerKey: port,
        read: (connection) => connection.read(port),
        select: (reading) => {
          if (reading.port !== port) throw new TrignoError("protocol");
          return reading;
        }
      }
    ])
  );
  return pullDevice({
    id: "delsys-trigno",
    transport: "tcp",
    connect,
    routes,
    validate: async (connection) => {
      const ready = await connection.ready;
      for (const [, port] of entries)
        if (!ready.ports.some((p) => p.port === port))
          throw new TrignoError("input");
    }
  });
}
export {
  TrignoDataDecoder,
  TrignoError,
  TrignoReplyDecoder,
  createTrignoConnection,
  trignoChannelCommand,
  trignoChannelQueries,
  trignoDevice,
  trignoPorts,
  trignoQueries,
  trignoQueryCommand,
  trignoSensorCommand,
  trignoSensorQueries
};
