// src/integrations/bitalino/codec.ts
var BitalinoError = class extends Error {
  constructor(code) {
    super(`BITalino ${code}`);
    this.code = code;
    this.name = "BitalinoError";
  }
  code;
};
function bitalinoChannels(input) {
  if (!Array.isArray(input) || !input.length || input.length > 6 || new Set(input).size !== input.length || input.some((n) => !Number.isInteger(n) || n < 0 || n > 5)) throw new BitalinoError("input");
  return [...input].sort((a, b) => a - b);
}
var crcTransition = Uint8Array.from({ length: 16 }, (_, n) => {
  let word = n << 4;
  for (let bit = 7; bit >= 4; bit--) if (word & 1 << bit) word ^= 19 << bit - 4;
  return word;
});
function bitalinoCrc(bytes) {
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > 65536 || !(bytes.buffer instanceof ArrayBuffer)) throw new BitalinoError("input");
  let r = 0;
  for (let i = 0; i < bytes.length; i++) {
    r = crcTransition[r] ^ bytes[i] >> 4;
    r = crcTransition[r] ^ (i === bytes.length - 1 ? 0 : bytes[i] & 15);
  }
  return r;
}
function createBitalinoDecoder(input) {
  const channels = bitalinoChannels(input), bits = channels.map((_, i) => i < 4 ? 10 : 6);
  const frameBytes = Math.ceil((12 + bits.reduce((sum, value) => sum + value, 0)) / 8);
  const writeFrame = (frame, analog, digital, sequences, index) => {
    if (!(frame instanceof Uint8Array) || frame.length !== frameBytes || !(frame.buffer instanceof ArrayBuffer)) throw new BitalinoError("input");
    if (!Number.isInteger(index) || index < 0 || !(sequences instanceof Uint8Array) || !(sequences.buffer instanceof ArrayBuffer) || index >= sequences.length || !Array.isArray(analog) || analog.length !== channels.length || analog.some((v) => !(v instanceof Uint16Array) || !(v.buffer instanceof ArrayBuffer) || index >= v.length) || !Array.isArray(digital) || digital.length !== 4 || digital.some((v) => !(v instanceof Uint8Array) || !(v.buffer instanceof ArrayBuffer) || index >= v.length)) throw new BitalinoError("input");
    if (bitalinoCrc(frame) !== (frame[frameBytes - 1] & 15)) throw new BitalinoError("crc");
    const sequence = frame[frameBytes - 1] >> 4;
    sequences[index] = sequence;
    for (let i = 0; i < 4; i++) digital[i][index] = frame[frameBytes - 2] >> 7 - i & 1;
    let byte = frameBytes - 2, bit = 3;
    for (let channel = 0; channel < channels.length; channel++) {
      let value = 0;
      for (let n = 0; n < bits[channel]; n++) {
        value = value * 2 + (frame[byte] >> bit & 1);
        if (--bit < 0) {
          byte--;
          bit = 7;
        }
      }
      analog[channel][index] = value;
    }
    return sequence;
  };
  return Object.freeze({
    channels: Object.freeze(channels),
    resolutionBits: Object.freeze(bits),
    frameBytes,
    /** Internal/batch fast path: caller supplies correctly sized output arrays; no per-sample array/object allocation. */
    writeFrame,
    decodeFrame(frame) {
      const analog = channels.map(() => new Uint16Array(1)), digital = Array.from({ length: 4 }, () => new Uint8Array(1)), sequences = new Uint8Array(1);
      const sequence = writeFrame(frame, analog, digital, sequences, 0);
      return { sequence, digital: digital.map((v) => v[0]), analog: channels.map((channel, i) => ({ channel, resolutionBits: bits[i], count: analog[i][0] })), raw: frame.slice() };
    }
  });
}
function decodeBitalinoState(bytes, model) {
  const size = model === "bitalino-52" ? 17 : model === "bitalino-2" ? 16 : 0;
  if (!(bytes instanceof Uint8Array) || bytes.length !== size || !(bytes.buffer instanceof ArrayBuffer)) throw new BitalinoError("input");
  if (bitalinoCrc(bytes) !== (bytes[size - 1] & 15)) throw new BitalinoError("crc");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), analogChannels = Uint16Array.from({ length: 6 }, (_, i) => view.getUint16(i * 2, true));
  const battery = view.getUint16(12, true), batteryThreshold = bytes[14];
  if (analogChannels.some((v) => v > 1023) || battery > 1023 || batteryThreshold > 63) throw new BitalinoError("input");
  return { analogChannels, battery, batteryThreshold, digitalChannels: [7, 6, 5, 4].map((bit) => bytes[size - 1] >> bit & 1), extra: bytes.slice(15, size - 1), raw: bytes.slice() };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/bitalino/client.ts
var ownership = /* @__PURE__ */ new WeakSet();
var integer = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new BitalinoError("input");
  return n;
};
async function connectBitalino(input) {
  const options = { ...input }, decoder = createBitalinoDecoder(input.channels), source = createSource(input.source);
  if (!["bitalino-1", "bitalino-2", "bitalino-52"].includes(options.model) || ![1, 10, 100, 1e3].includes(options.sampleRateHz) || typeof options.openPort !== "function" || options.discontinuity !== void 0 && !["fail", "report"].includes(options.discontinuity)) throw new BitalinoError("input");
  const batchSize = integer(options.batchSamples ?? Math.min(32, options.sampleRateHz), 1, 4096), timeout = integer(options.timeoutMs ?? 15e3, 1, 3e5), interval = integer(options.commandIntervalMs ?? 100, 100, 1e3);
  const lifetime = new AbortController();
  let port, closed = false, acquiring = false, closing, busy = false, stopRequired = false;
  let pending = new Uint8Array(0), offset = 0, receipt = 0, sampleIndex = 0, sequence = 0, previous, totalDiscontinuities = 0, nextCommandAt = 0;
  const cancel = /* @__PURE__ */ new Set();
  const check = () => {
    if (closed || options.signal?.aborted) throw new BitalinoError(options.signal?.aborted ? "aborted" : "closed");
  };
  const bounded2 = (operation2, max = timeout, allowClosed = false) => new Promise((resolve, reject) => {
    if (!allowClosed) {
      try {
        check();
      } catch (e) {
        reject(e);
        return;
      }
    }
    let done = false;
    const finish = (error, value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancel.delete(abort);
      if (error) reject(error);
      else resolve(value);
    };
    const abort = (error) => finish(error);
    const timer = setTimeout(() => {
      finish(new BitalinoError("deadline"));
      if (!allowClosed) void close().catch(() => {
      });
    }, max);
    if (!allowClosed) cancel.add(abort);
    Promise.resolve().then(operation2).then((value) => finish(void 0, value), (error) => finish(error instanceof BitalinoError ? error : new BitalinoError("transport")));
  });
  async function close() {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    for (const abort of [...cancel]) abort(new BitalinoError(options.signal?.aborted ? "aborted" : "closed"));
    closing = (async () => {
      let stopCommandSent = false, forced = false;
      if (port) {
        if (stopRequired) {
          try {
            await bounded2(async () => {
              const remaining = nextCommandAt - Date.now();
              if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
              await port.write(Uint8Array.of(0));
            }, Math.min(timeout, 2e3), true);
            stopCommandSent = true;
          } catch {
            forced = true;
          }
        }
        lifetime.abort();
        try {
          const report = await bounded2(() => port.close(), Math.min(timeout, 2e3), true);
          forced ||= report.forced || !port.closed;
        } catch {
          forced = true;
        }
        if (!forced && port.closed) ownership.delete(port);
      } else lifetime.abort();
      pending = new Uint8Array(0);
      return { forced, stopCommandSent };
    })();
    return closing;
  }
  const aborted = () => {
    void close().catch(() => {
    });
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  const wait = () => bounded2(() => new Promise((resolve) => setTimeout(resolve, interval)));
  const send = async (bytes) => {
    const remaining = nextCommandAt - Date.now();
    if (remaining > 0) await bounded2(() => new Promise((resolve) => setTimeout(resolve, remaining)));
    await bounded2(() => port.write(bytes));
    nextCommandAt = Date.now() + interval;
    check();
  };
  const replenish = async () => {
    check();
    if (offset === pending.length) {
      const packet = await bounded2(() => port.read());
      check();
      if (!(packet.bytes instanceof Uint8Array) || !(packet.bytes.buffer instanceof ArrayBuffer) || !packet.bytes.length || packet.bytes.length > 65536 || !Number.isFinite(packet.receivedTimeMs)) throw new BitalinoError("capacity");
      pending = packet.bytes.slice();
      offset = 0;
      receipt = packet.receivedTimeMs;
    }
  };
  const byte = async () => {
    if (offset === pending.length) await replenish();
    return pending[offset++];
  };
  const exactInto = async (output, start, count) => {
    let copied = 0;
    while (copied < count) {
      if (offset === pending.length) await replenish();
      const n = Math.min(count - copied, pending.length - offset);
      output.set(pending.subarray(offset, offset + n), start + copied);
      offset += n;
      copied += n;
    }
  };
  const exact = async (count) => {
    const bytes = new Uint8Array(count);
    await exactInto(bytes, 0, count);
    return bytes;
  };
  const operation = async (action, idle = false) => {
    check();
    if (busy) throw new BitalinoError("busy");
    if (idle && acquiring) throw new BitalinoError("busy");
    busy = true;
    try {
      return await bounded2(action);
    } catch (error) {
      await close();
      throw error instanceof BitalinoError ? error : new BitalinoError("transport");
    } finally {
      busy = false;
    }
  };
  try {
    check();
    const opening = Promise.resolve().then(() => options.openPort(lifetime.signal)).then(async (candidate) => {
      if (!candidate || typeof candidate.read !== "function" || typeof candidate.write !== "function" || typeof candidate.close !== "function" || candidate.closed || ownership.has(candidate)) throw new BitalinoError("ownership");
      ownership.add(candidate);
      if (closed) {
        try {
          const report = await candidate.close();
          if (!report.forced && candidate.closed) ownership.delete(candidate);
        } catch {
        }
        throw new BitalinoError("closed");
      }
      port = candidate;
      return candidate;
    });
    await bounded2(() => opening);
    check();
    await bounded2(() => port.ready);
    check();
    const api = {
      port,
      get closed() {
        return closed;
      },
      get state() {
        return closed ? "closed" : acquiring ? "acquiring" : "idle";
      },
      close,
      version: () => operation(async () => {
        await send(Uint8Array.of(7));
        const bytes = [];
        while (bytes.length < 256) {
          const v = await byte();
          bytes.push(v);
          if (v === 10) break;
        }
        if (bytes[bytes.length - 1] !== 10) throw new BitalinoError("capacity");
        const raw = Uint8Array.from(bytes), text = new TextDecoder("utf-8", { fatal: true }).decode(raw).trim();
        if (!text.startsWith("BITalino")) throw new BitalinoError("input");
        return { text, raw };
      }, true),
      getState: () => operation(async () => {
        if (options.model === "bitalino-1") throw new BitalinoError("unsupported");
        await send(Uint8Array.of(11));
        return decodeBitalinoState(await exact(options.model === "bitalino-52" ? 17 : 16), options.model);
      }, true),
      setBatteryThreshold: (value) => operation(async () => {
        await send(Uint8Array.of(integer(value, 0, 63) << 2));
        await wait();
        return { sent: true };
      }, true),
      setPwm: (value) => operation(async () => {
        if (options.model === "bitalino-1") throw new BitalinoError("unsupported");
        const pwm = integer(value, 0, 255);
        await send(Uint8Array.of(163));
        await wait();
        await send(Uint8Array.of(pwm));
        await wait();
        return { sent: true };
      }),
      setDigitalOutputs: (values) => operation(async () => {
        const n = options.model === "bitalino-1" ? 4 : 2;
        if (!Array.isArray(values) || values.length !== n || values.some((v) => v !== 0 && v !== 1) || options.model === "bitalino-1" && !acquiring) throw new BitalinoError("input");
        await send(Uint8Array.of(values.reduce((word, value, i) => word | value << i + 2, options.model === "bitalino-1" ? 3 : 179)));
        await wait();
        return { sent: true };
      }),
      read: () => operation(async () => {
        if (!acquiring) {
          await send(Uint8Array.of([1, 10, 100, 1e3].indexOf(options.sampleRateHz) << 6 | 3));
          await wait();
          stopRequired = true;
          await send(Uint8Array.of(decoder.channels.reduce((mask, channel) => mask | 1 << channel + 2, 1)));
          acquiring = true;
        }
        const sequences = new Uint8Array(batchSize), digital = Array.from({ length: 4 }, () => new Uint8Array(batchSize)), analog = decoder.channels.map((channel, i) => ({ channel, resolutionBits: decoder.resolutionBits[i], counts: new Uint16Array(batchSize) }));
        const raw = new Uint8Array(decoder.frameBytes * batchSize), analogBuffers = analog.map((c) => c.counts);
        let discontinuities = 0, minimumMissingSamples = 0;
        for (let i = 0; i < batchSize; i++) {
          await exactInto(raw, i * decoder.frameBytes, decoder.frameBytes);
          const frame = raw.subarray(i * decoder.frameBytes, (i + 1) * decoder.frameBytes), counter = decoder.writeFrame(frame, analogBuffers, digital, sequences, i);
          if (previous !== void 0 && counter !== (previous + 1 & 15)) {
            discontinuities++;
            totalDiscontinuities++;
            minimumMissingSamples += Math.max(0, (counter - previous + 16) % 16 - 1);
            if (options.discontinuity !== "report") throw new BitalinoError("discontinuity");
          }
          previous = counter;
        }
        const batch = {
          source,
          sequence: sequence++,
          sampleRateHz: options.sampleRateHz,
          firstReceivedSampleIndex: sampleIndex,
          receivedTimeMs: receipt,
          sequences,
          digital,
          analog,
          raw,
          counter: { bits: 4, discontinuities, totalDiscontinuities, minimumMissingSamples, exactDroppedSamples: null }
        };
        sampleIndex += batchSize;
        return batch;
      })
    };
    const descriptors = Object.getOwnPropertyDescriptors(api);
    if (options.model === "bitalino-1") {
      Reflect.deleteProperty(descriptors, "getState");
      Reflect.deleteProperty(descriptors, "setPwm");
    }
    return Object.freeze(Object.defineProperties({}, descriptors));
  } catch (error) {
    await close();
    throw error instanceof BitalinoError ? error : new BitalinoError("transport");
  }
}
function bitalinoBatchToSignalBlock(batch, options = {}) {
  if (batch.counter.totalDiscontinuities || !Number.isSafeInteger(batch.firstReceivedSampleIndex) || batch.firstReceivedSampleIndex < 0) throw new BitalinoError("discontinuity");
  if (!(batch.sequences instanceof Uint8Array) || !(batch.sequences.buffer instanceof ArrayBuffer) || !batch.sequences.length || batch.sequences.length > 4096 || !Number.isSafeInteger(batch.sequence) || batch.sequence < 0 || ![1, 10, 100, 1e3].includes(batch.sampleRateHz)) throw new BitalinoError("input");
  const selection = options.channels ?? batch.analog.map((c) => c.channel);
  if (!selection.length || new Set(selection).size !== selection.length) throw new BitalinoError("input");
  const channels = selection.map((id) => {
    const row = batch.analog.find((c) => c.channel === id), calibration = options.calibration?.[id];
    if (!row || !(row.counts instanceof Uint16Array) || !(row.counts.buffer instanceof ArrayBuffer) || row.counts.length !== batch.sequences.length || calibration && (!Number.isFinite(calibration.scale) || !Number.isFinite(calibration.offset ?? 0) || typeof calibration.unit !== "string" || !calibration.unit.trim())) throw new BitalinoError("input");
    const values = Float64Array.from(row.counts, (n) => n * (calibration?.scale ?? 1) + (calibration?.offset ?? 0));
    if (!values.every(Number.isFinite)) throw new BitalinoError("input");
    return { key: `analog:${id}`, unit: calibration?.unit ?? "adc-count", values };
  });
  return { source: createSource(batch.source), streamId: "bitalino", sequence: batch.sequence, sampleRateHz: batch.sampleRateHz, startTimeMs: batch.firstReceivedSampleIndex * 1e3 / batch.sampleRateHz, clockId: `bitalino:${batch.source.connectionId}:nominal-received-samples`, channels };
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

// src/api/local-utils.ts
function metricKeys(mapping) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError("Declare supported metric routes");
  return keys;
}

// src/integrations/bitalino/device.ts
function bitalinoDevice(model, mapping, options) {
  options = { ...options };
  const keys = metricKeys(mapping), selected = Object.fromEntries(keys.map((key) => [key, bitalinoChannels(mapping[key])])), channels = bitalinoChannels([...new Set(Object.values(selected).flat())]);
  if (!["bitalino-1", "bitalino-2", "bitalino-52"].includes(model) || ![1, 10, 100, 1e3].includes(options.sampleRateHz)) throw new BitalinoError("input");
  const routes = Object.fromEntries(keys.map((key) => [key, {
    read: (connection) => connection.read(),
    select: (batch) => ({ ...batch, analog: selected[key].map((id) => batch.analog.find((row) => row.channel === id)) })
  }]));
  return pullDevice({
    id: `bitalino:${model}`,
    transport: "bitalino-byte-port",
    routes,
    connect: (input, signal) => {
      const source = options.source ?? input.source, openPort = options.openPort ?? input.openPort;
      if (!source || typeof openPort !== "function") throw new BitalinoError("input");
      if (options.source && input.source && ["targetUserId", "connectionId", "deviceId", "transport"].some((k) => options.source[k] !== input.source[k])) throw new BitalinoError("ownership");
      return connectBitalino({ ...options, ...input, source, openPort, sampleRateHz: options.sampleRateHz, model, channels, signal });
    }
  });
}

// src/integrations/bitalino/serial.ts
import { openSerialBytePort } from "./serial-port.js";
import { BytePortError } from "./ports.js";
function openBitalinoSerialPort(native, options = {}) {
  const map = (e) => {
    throw e instanceof BytePortError ? new BitalinoError(e.code) : e;
  };
  try {
    const port = openSerialBytePort(native, { ...options, baudRate: 115200 }), ready = port.ready.catch(map);
    void ready.catch(() => {
    });
    return Object.freeze({ ready, get closed() {
      return port.closed;
    }, read: () => port.read().catch(map), write: (bytes) => port.write(bytes).catch(map), close: () => port.close() });
  } catch (e) {
    return map(e);
  }
}
export {
  BitalinoError,
  bitalinoBatchToSignalBlock,
  bitalinoChannels,
  bitalinoCrc,
  bitalinoDevice,
  connectBitalino,
  createBitalinoDecoder,
  decodeBitalinoState,
  openBitalinoSerialPort
};
