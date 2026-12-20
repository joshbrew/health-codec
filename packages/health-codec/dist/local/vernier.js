// src/integrations/vernier/types.ts
var GoDirectError = class extends Error {
  constructor(code, outcome) {
    super(`Go Direct: ${code}`);
    this.code = code;
    this.outcome = outcome;
    this.name = "GoDirectError";
  }
  code;
  outcome;
};

// src/integrations/vernier/codec.ts
var goDirectProtocol = {
  service: "d91714ef-28b9-4f91-ba16-f0d9a604f112",
  command: "f4bf14a6-c7d5-4b6d-8aa8-df1a7c83adcb",
  response: "b41e6675-a329-40e0-aa01-44d2f444babe",
  vendorId: 2295,
  productId: 16
};
var goDirectCommands = {
  getStatus: 16,
  startMeasurements: 24,
  stopMeasurements: 25,
  initialize: 26,
  setPeriod: 27,
  getSensorInfo: 80,
  getAvailableSensors: 81,
  disconnect: 84,
  getInfo: 85,
  getDefaultSensors: 86
};
var goDirectInteger = (n, min = 0, max = 4294967295) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new GoDirectError("input");
  return n;
};
function goDirectBytes(input, max = 65536) {
  if (!(input instanceof Uint8Array) || input.byteLength > max || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
    throw new GoDirectError("input");
  return new Uint8Array(input);
}
function goDirectChannels(mask) {
  goDirectInteger(mask);
  const out = [];
  for (let i = 0; i < 32; i++) if (mask >>> i & 1) out.push(i);
  return out;
}
function goDirectMask(channels) {
  if (!Array.isArray(channels) || !channels.length || channels.length > 32 || new Set(channels).size !== channels.length)
    throw new GoDirectError("input");
  let mask = 0;
  for (const c of channels) {
    goDirectInteger(c, 0, 31);
    mask = (mask | 2 ** c) >>> 0;
  }
  return mask;
}
function encodeGoDirectCommand(key, input, counter) {
  if (!Object.hasOwn(goDirectCommands, key) || !input || typeof input !== "object" || Array.isArray(input))
    throw new GoDirectError("input");
  goDirectInteger(counter, 0, 255);
  const fields = key === "getSensorInfo" ? ["channel"] : key === "setPeriod" ? ["periodUs"] : key === "startMeasurements" ? ["channels"] : [];
  if (Object.keys(input).some((k) => !fields.includes(k)) || fields.some((k) => !Object.hasOwn(input, k)))
    throw new GoDirectError("input");
  let data;
  switch (key) {
    case "initialize":
      data = [
        26,
        165,
        74,
        6,
        73,
        7,
        72,
        8,
        71,
        9,
        70,
        10,
        69,
        11,
        68,
        12,
        67,
        13,
        66,
        14,
        65
      ];
      break;
    case "startMeasurements": {
      const mask = goDirectMask(
        input.channels
      );
      data = [
        24,
        255,
        1,
        mask & 255,
        mask >>> 8 & 255,
        mask >>> 16 & 255,
        mask >>> 24 & 255,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
      ];
      break;
    }
    case "stopMeasurements":
      data = [25, 255, 0, 255, 255, 255, 255];
      break;
    case "setPeriod": {
      const p = goDirectInteger(
        input.periodUs,
        1
      );
      data = [
        27,
        255,
        0,
        p & 255,
        p >>> 8 & 255,
        p >>> 16 & 255,
        p >>> 24 & 255,
        0,
        0,
        0,
        0
      ];
      break;
    }
    case "getSensorInfo":
      data = [
        80,
        goDirectInteger(
          input.channel,
          0,
          31
        )
      ];
      break;
    default:
      data = [goDirectCommands[key]];
  }
  const out = Uint8Array.of(88, data.length + 4, counter, 0, ...data);
  out[3] = out.reduce((sum, n) => sum + n, 0) & 255;
  return out;
}
function decodeGoDirectPacket(input) {
  const raw = goDirectBytes(input, 255);
  if (raw.length < 5 || raw[1] !== raw.length)
    throw new GoDirectError("format");
  const v = new DataView(raw.buffer), header = raw.slice(0, 4);
  if (raw[0] !== 32) {
    if (raw.length < 6) throw new GoDirectError("format");
    return {
      kind: "response",
      raw,
      header,
      command: raw[4],
      counter: raw[5],
      payload: raw.slice(6)
    };
  }
  const type = raw[4];
  let mask, count, offset, int = false;
  if (type === 6 || type === 7) {
    const wide = type === 7;
    if (raw.length < (wide ? 11 : 9)) throw new GoDirectError("format");
    mask = wide ? v.getUint32(5, true) : v.getUint16(5, true);
    count = raw[wide ? 9 : 7];
    offset = wide ? 11 : 9;
  } else if (type === 8 || type === 9 || type === 10 || type === 11) {
    if (raw.length < 8 || raw[6] > 31) throw new GoDirectError("format");
    mask = 2 ** raw[6];
    count = raw[7];
    offset = 8;
    int = type === 9 || type === 11;
  } else
    return {
      kind: "notice",
      raw,
      header,
      measurementType: type,
      name: type === 12 ? "start-time" : type === 13 ? "dropped" : type === 14 ? "period" : "unknown",
      payload: raw.slice(5)
    };
  const ids = goDirectChannels(mask);
  if (!ids.length || raw.length !== offset + ids.length * count * 4)
    throw new GoDirectError("format");
  const channels = ids.map((channel, c) => {
    const values = int ? new Int32Array(count) : new Float32Array(count);
    for (let r = 0; r < count; r++) {
      const at = offset + 4 * (r * ids.length + c);
      values[r] = int ? v.getInt32(at, true) : v.getFloat32(at, true);
    }
    return { channel, values };
  });
  return {
    kind: "measurements",
    raw,
    header,
    measurementType: type,
    channelMask: mask >>> 0,
    rowCount: count,
    opaquePrefix: raw.slice(5, offset),
    channels,
    clock: { kind: "unspecified" }
  };
}
function createGoDirectDecoder() {
  const scratch = new Uint8Array(255);
  let used = 0, target = 2, failed = false;
  return {
    feed(input, emit) {
      if (failed) throw new GoDirectError("closed");
      const bytes = goDirectBytes(input);
      try {
        let pos = 0;
        while (pos < bytes.length) {
          const n = Math.min(target - used, bytes.length - pos);
          scratch.set(bytes.subarray(pos, pos + n), used);
          used += n;
          pos += n;
          if (used < target) continue;
          if (target === 2) {
            target = scratch[1];
            if (target < 5) throw new GoDirectError("format");
          }
          if (used === target) {
            const packet = decodeGoDirectPacket(scratch.subarray(0, target));
            used = 0;
            target = 2;
            emit(packet);
          }
        }
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    finish() {
      if (used) throw new GoDirectError("format");
    },
    get pendingBytes() {
      return used;
    },
    pendingFrame() {
      return scratch.slice(0, used);
    }
  };
}
var decoder = new TextDecoder("utf-8", { fatal: true });
function text(bytes) {
  try {
    const end = bytes.indexOf(0);
    return decoder.decode(end < 0 ? bytes : bytes.subarray(0, end));
  } catch {
    throw new GoDirectError("format");
  }
}
function decodeGoDirectReply(key, frame) {
  if (frame.command !== goDirectCommands[key])
    throw new GoDirectError("format");
  const p = frame.payload, v = new DataView(p.buffer, p.byteOffset, p.byteLength), exact = (n) => {
    if (p.length !== n) throw new GoDirectError("format");
  }, fw = (n) => ({
    major: p[n],
    minor: p[n + 1],
    build: v.getUint16(n + 2, true)
  });
  let data;
  switch (key) {
    case "getStatus":
      exact(12);
      data = {
        status: p[0],
        spare: p[1],
        primary: fw(2),
        secondary: fw(6),
        batteryPercent: p[10],
        chargingState: p[11]
      };
      break;
    case "getInfo":
      exact(152);
      data = {
        orderCode: text(p.subarray(0, 16)),
        serialNumber: text(p.subarray(16, 32)),
        name: text(p.subarray(32, 64)),
        manufacturerId: v.getUint16(64, true),
        manufactured: { year: v.getUint16(66, true), month: p[68], day: p[69] },
        primary: fw(70),
        secondary: fw(74),
        bleAddressBytes: p.slice(78, 84),
        nonvolatileBytes: v.getUint32(84, true),
        description: text(p.subarray(88, 152))
      };
      break;
    case "getAvailableSensors":
    case "getDefaultSensors": {
      exact(4);
      const mask = v.getUint32(0, true);
      data = { mask, channels: goDirectChannels(mask) };
      break;
    }
    case "getSensorInfo": {
      exact(148);
      data = {
        channel: p[0],
        spare: p[1],
        sensorId: v.getUint32(2, true),
        numericType: p[6],
        samplingMode: p[7],
        name: text(p.subarray(8, 68)),
        unit: text(p.subarray(68, 100)),
        uncertainty: v.getFloat64(100, true),
        minValue: v.getFloat64(108, true),
        maxValue: v.getFloat64(116, true),
        minPeriodUs: v.getUint32(124, true),
        maxPeriodUs: v.getBigUint64(128, true),
        typicalPeriodUs: v.getUint32(136, true),
        granularityUs: v.getUint32(140, true),
        mutualExclusionMask: v.getUint32(144, true)
      };
      break;
    }
    case "startMeasurements":
    case "stopMeasurements":
      if (!p.length) throw new GoDirectError("format");
      data = { status: p[0] };
      break;
    default:
      data = { rawPayload: p.slice() };
  }
  return { command: key, frame, data };
}

// src/integrations/vernier/transport.ts
import { openCommandGatt } from "./command-gatt.js";
import { openHidPort } from "./ports.js";
async function requestGoDirectBluetoothDevice(bluetooth) {
  const api = bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
  if (!api) throw new GoDirectError("unsupported");
  return api.requestDevice({
    filters: [{ namePrefix: "GDX" }],
    optionalServices: [goDirectProtocol.service]
  });
}
async function requestGoDirectHidDevice(hid) {
  const api = hid ?? (typeof navigator === "undefined" ? void 0 : navigator.hid);
  if (!api) throw new GoDirectError("unsupported");
  const devices = await api.requestDevice({
    filters: [
      {
        vendorId: goDirectProtocol.vendorId,
        productId: goDirectProtocol.productId
      }
    ]
  });
  if (devices.length !== 1) throw new GoDirectError("input");
  return devices[0];
}
function goDirectHidLink(port, options, fail) {
  goDirectInteger(options.reportId, 0, 255);
  goDirectInteger(options.inputReportId, 0, 255);
  let closed = false, receiving = false;
  return {
    id: options.id,
    maxWriteBytes: 63,
    ready: port.ready,
    get closed() {
      return closed;
    },
    async subscribe(receive) {
      if (closed) throw new GoDirectError("closed");
      if (receiving) throw new GoDirectError("busy");
      receiving = true;
      await port.ready;
      void (async () => {
        try {
          while (!closed) {
            const packet = await port.read();
            if (closed) return;
            if (packet.reportId !== options.inputReportId)
              throw new GoDirectError("format");
            const bytes = packet.bytes;
            if (bytes.length < 1 || bytes.length > 64 || bytes[0] > 63 || bytes[0] > bytes.length - 1)
              throw new GoDirectError("format");
            if (bytes[0]) receive(bytes.slice(1, 1 + bytes[0]));
          }
        } catch (e) {
          if (!closed) fail(e);
        }
      })();
    },
    async write(input) {
      if (closed) throw new GoDirectError("closed");
      const bytes = goDirectBytes(input, 63);
      const report = new Uint8Array(64);
      report[0] = bytes.length;
      report.set(bytes, 1);
      await port.write(report, { reportId: options.reportId });
    },
    async close() {
      if (closed) return port.close();
      closed = true;
      return port.close();
    }
  };
}
function openGoDirectTransport(options, signal, fail) {
  if (options.hid) {
    const { device, reportId, inputReportId } = options.hid;
    if (device.vendorId !== goDirectProtocol.vendorId || device.productId !== goDirectProtocol.productId)
      throw new GoDirectError("input");
    if (!device.collections.some(
      (c) => c.outputReports.some((r) => r.reportId === reportId)
    ))
      throw new GoDirectError("input");
    const port = openHidPort(device, {
      signal,
      timeoutMs: 3e5,
      maxPacketBytes: 64,
      maxQueuedReports: 64,
      maxQueuedBytes: 4096,
      closeTimeoutMs: options.closeTimeoutMs
    });
    return goDirectHidLink(
      port,
      { id: options.expectedDeviceId, reportId, inputReportId },
      fail
    );
  }
  return openCommandGatt(
    {
      ...options,
      protocol: {
        ...goDirectProtocol,
        maxWriteBytes: 20,
        maxNotifyBytes: 65536
      },
      Error: GoDirectError
    },
    signal,
    fail
  );
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/vernier/client.ts
var owners = /* @__PURE__ */ new WeakSet();
function createGoDirect(input) {
  if (!input || typeof input !== "object") throw new GoDirectError("input");
  const options = {
    ...input,
    source: createSource(input.source),
    acquisition: input.acquisition ? { ...input.acquisition, channels: [...input.acquisition.channels] } : void 0,
    hid: input.hid ? { ...input.hid } : void 0
  };
  if (typeof options.expectedDeviceId !== "string" || !options.expectedDeviceId.length || options.expectedDeviceId.length > 256 || [options.openLink, options.device, options.hid].filter(Boolean).length !== 1 || options.openLink && typeof options.openLink !== "function")
    throw new GoDirectError("input");
  if (options.acquisition) {
    goDirectMask(options.acquisition.channels);
    goDirectInteger(options.acquisition.periodUs, 1);
  }
  const timeout = goDirectInteger(options.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = goDirectInteger(options.closeTimeoutMs ?? 2e3, 1, 3e4), capacity = goDirectInteger(options.maxQueuedPackets ?? 128, 1, 4096), byteCapacity = goDirectInteger(
    options.maxQueuedBytes ?? 1048576,
    1024,
    67108864
  ), life = new AbortController(), decoder2 = createGoDirectDecoder();
  let link, claimed = false, closed = false, busy = false, initialized = false, counter = 255, sequence = 0, queuedBytes = 0, receivedPackets = 0, unsolicitedResponses = 0, collecting = false, mayBeCollecting = false, everStarted = false, period, failure, closing, linkClosing;
  let metadata, request, waiter;
  const queue = [], pending = /* @__PURE__ */ new Set();
  const cancelRequest = () => {
    const r = request;
    request = void 0;
    r?.reject(failure ?? new GoDirectError("closed"));
  };
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const release = () => link && claimed ? linkClosing ??= Promise.resolve().then(() => link.close()) : Promise.resolve();
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new GoDirectError("closed");
  };
  const fault = (e) => {
    void close(e instanceof GoDirectError ? e : new GoDirectError("transport"));
  };
  const receive = (bytes) => {
    if (closed && !request) return;
    try {
      decoder2.feed(bytes, (packet) => {
        if (packet.kind === "response" && request && packet.command === goDirectCommands[request.key] && packet.counter === request.counter) {
          const r = request;
          request = void 0;
          r.resolve(packet);
          return;
        }
        if (closed) return;
        if (packet.kind === "response") unsolicitedResponses++;
        const reading = {
          source: options.source,
          sequence: sequence++,
          receivedTimeMs: Date.now(),
          packet
        }, size = packet.raw.length * 2 + 1024 + (packet.kind === "measurements" ? packet.channels.reduce(
          (n, c) => n + c.values.byteLength + 128,
          0
        ) : 0);
        receivedPackets++;
        if (waiter) {
          const w = waiter;
          waiter = void 0;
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
  async function wire(key, args) {
    if (request) throw new GoDirectError("busy");
    counter = counter - 1 & 255;
    const bytes = encodeGoDirectCommand(key, args, counter);
    let resolve, reject;
    const reply = new Promise((r, j) => {
      resolve = r;
      reject = j;
    });
    void reply.catch(() => {
    });
    request = { key, counter, resolve, reject };
    try {
      for (let at = 0; at < bytes.length; at += link.maxWriteBytes) {
        if (life.signal.aborted) throw failure ?? new GoDirectError("closed");
        await link.write(bytes.slice(at, at + link.maxWriteBytes));
      }
      const frame = await reply;
      return decodeGoDirectReply(key, frame);
    } catch (e) {
      request?.reject(
        e instanceof GoDirectError ? e : new GoDirectError("transport")
      );
      request = void 0;
      throw e;
    }
  }
  async function run(work, mutation = false) {
    check();
    if (busy) throw new GoDirectError("busy");
    busy = true;
    let dispatched = false, timer;
    let abort = () => {
    };
    const uncertain = () => mutation && dispatched || !initialized && mayBeCollecting;
    const stop = new Promise((_, reject) => {
      abort = () => reject(
        failure ?? new GoDirectError("closed", uncertain() ? "unknown" : void 0)
      );
      life.signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => {
        const e = new GoDirectError(
          "deadline",
          uncertain() ? "unknown" : void 0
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
      })
    );
    try {
      return await Promise.race([task, stop]);
    } catch (e) {
      const original = e instanceof GoDirectError ? e : new GoDirectError("transport");
      const error = uncertain() ? new GoDirectError(original.code, "unknown") : original;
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
        }
      );
    }
  }
  function validateSelection(channels, periodUs) {
    const mask = goDirectMask(channels);
    goDirectInteger(periodUs, 1);
    if (!metadata) throw new GoDirectError("busy");
    for (const channel of channels) {
      const s = metadata.sensors.find((r) => r.data.channel === channel)?.data;
      if (!s || !s.sensorId || ![0, 1].includes(s.numericType) || ![0, 1].includes(s.samplingMode))
        throw new GoDirectError("unsupported");
      if ((s.mutualExclusionMask & mask & ~(2 ** channel)) !== 0 || periodUs < s.minPeriodUs || BigInt(periodUs) > s.maxPeriodUs)
        throw new GoDirectError("input");
    }
  }
  function update(key, args, reply) {
    if (key === "setPeriod")
      period = args.periodUs;
    if (key === "startMeasurements" || key === "stopMeasurements") {
      const status = reply.data.status;
      if (status !== 0) throw new GoDirectError("device");
      collecting = key === "startMeasurements";
      mayBeCollecting = collecting;
    }
    if (key === "initialize") {
      period = void 0;
      collecting = false;
    }
  }
  async function start(selection) {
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
  function close(error) {
    if (closing) return closing;
    if (error) failure ??= error;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    waiter?.reject(failure ?? new GoDirectError("closed"));
    waiter = void 0;
    queue.length = 0;
    queuedBytes = 0;
    const hadPending = !!request || busy;
    request?.reject(failure ?? new GoDirectError("closed"));
    request = void 0;
    const cleanup = Promise.resolve().then(async () => {
      let stopped = false, forced = false;
      if (mayBeCollecting && link && claimed && !hadPending && !link.closed && !decoder2.pendingBytes) {
        let t;
        try {
          const stop = wire("stopMeasurements", {});
          const r = await Promise.race([
            stop,
            new Promise((_, reject) => {
              t = setTimeout(
                () => reject(new GoDirectError("deadline")),
                Math.min(1e3, Math.max(1, Math.floor(closeTimeout / 2)))
              );
            })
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
        if (result && typeof result === "object" && "forced" in result && result.forced === true)
          forced = true;
      } catch {
        forced = true;
      }
      await Promise.allSettled([...pending]);
      if (link && claimed) {
        try {
          const result = await release();
          if (result && typeof result === "object" && "forced" in result && result.forced === true)
            forced = true;
        } catch {
          forced = true;
        }
        if (link.closed !== true) forced = true;
        if (!forced) owners.delete(link);
      }
      return {
        partialFrame: decoder2.pendingFrame(),
        forced,
        ...failure ? { failure: failure.code } : {},
        acquisitionOutcome: mayBeCollecting ? "unknown" : everStarted ? "stopped" : "not-started"
      };
    });
    closing = new Promise((resolve) => {
      const t = setTimeout(() => {
        life.abort();
        request?.reject(failure ?? new GoDirectError("closed"));
        request = void 0;
        void release().catch(() => {
        });
        resolve({
          partialFrame: decoder2.pendingFrame(),
          forced: true,
          ...failure ? { failure: failure.code } : {},
          acquisitionOutcome: mayBeCollecting ? "unknown" : everStarted ? "stopped" : "not-started"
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
            partialFrame: decoder2.pendingFrame(),
            forced: true,
            failure: "transport",
            acquisitionOutcome: mayBeCollecting ? "unknown" : everStarted ? "stopped" : "not-started"
          });
        }
      );
    });
    return closing;
  }
  const aborted = () => fault(new GoDirectError("aborted"));
  options.signal?.addEventListener("abort", aborted, { once: true });
  const ready = run(async () => {
    link = await (options.openLink ? options.openLink(life.signal, fault) : openGoDirectTransport(options, life.signal, fault));
    if (owners.has(link)) throw new GoDirectError("ownership");
    owners.add(link);
    claimed = true;
    if (closed) {
      await release();
      throw failure ?? new GoDirectError("closed");
    }
    if (link.id !== options.expectedDeviceId || link.closed || typeof link.subscribe !== "function" || typeof link.write !== "function" || typeof link.close !== "function")
      throw new GoDirectError("ownership");
    goDirectInteger(link.maxWriteBytes, 1, 63);
    await link.ready;
    check();
    await link.subscribe(receive);
    check();
    await wire("initialize", {});
    const status = await wire("getStatus", {}), info = await wire("getInfo", {}), available = await wire("getAvailableSensors", {}), defaults = await wire("getDefaultSensors", {});
    const sensors = [];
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
        options.acquisition.periodUs
      );
      const p = await wire("setPeriod", {
        periodUs: options.acquisition.periodUs
      });
      update("setPeriod", { periodUs: options.acquisition.periodUs }, p);
      mayBeCollecting = true;
      everStarted = true;
      const s = await wire("startMeasurements", {
        channels: options.acquisition.channels
      });
      update(
        "startMeasurements",
        { channels: options.acquisition.channels },
        s
      );
    }
    initialized = true;
  });
  void ready.catch(() => {
  });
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
    command(key, args) {
      check();
      if (!initialized) throw new GoDirectError("busy");
      const captured = structuredClone(args);
      encodeGoDirectCommand(key, captured, 0);
      const mutation = ![
        "getStatus",
        "getInfo",
        "getAvailableSensors",
        "getDefaultSensors",
        "getSensorInfo"
      ].includes(key);
      if (mutation && collecting && key !== "stopMeasurements" && key !== "disconnect")
        throw new GoDirectError("busy");
      if (key === "startMeasurements") {
        if (period === void 0) throw new GoDirectError("input");
        validateSelection(
          captured.channels,
          period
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
      return new Promise((resolve, reject) => {
        waiter = { resolve, reject };
      });
    },
    stats: () => ({
      pendingFrameBytes: decoder2.pendingBytes,
      queuedPackets: queue.length,
      queuedBytes,
      collecting,
      receivedPackets,
      unsolicitedResponses,
      ...failure ? { failure: failure.code } : {}
    }),
    close: () => close()
  };
}
async function openGoDirect(options) {
  const c = createGoDirect(options);
  try {
    await c.ready;
    return c;
  } catch (e) {
    await c.close();
    throw e;
  }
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

// src/integrations/vernier/device.ts
function goDirectDevice(mapping, input) {
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping))
    throw new GoDirectError("input");
  const metrics = [
    "ecg",
    "emg",
    "ppg",
    "heartRate",
    "eda",
    "respiration",
    "temperature",
    "pressure",
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "activity",
    "power",
    "speed"
  ];
  const entries = Object.entries(mapping).map(([metric, value]) => {
    if (metric === "events") {
      if (value !== true) throw new GoDirectError("input");
      return [metric, []];
    }
    if (!metrics.includes(metric))
      throw new GoDirectError("input");
    const selected = typeof value === "number" ? [value] : Array.isArray(value) ? [...value] : [];
    goDirectMask(selected);
    return [metric, selected];
  });
  const channels = [...new Set(entries.flatMap(([, s]) => s))].sort(
    (a, b) => a - b
  );
  goDirectMask(channels);
  const periodUs = goDirectInteger(input.periodUs, 1), options = {
    ...input,
    source: createSource(input.source),
    acquisition: { channels, periodUs }
  }, metadata = /* @__PURE__ */ new WeakMap();
  const routes = Object.fromEntries(
    entries.map(([metric, numbers]) => {
      const selected = new Set(numbers);
      return [
        metric,
        {
          read: (c) => c.next(),
          select: (r, c) => {
            const p = r.packet;
            if (metric === "events")
              return p.kind === "measurements" ? void 0 : { data: { events: [] }, raw: [r], done: false };
            if (p.kind !== "measurements") return;
            const values = p.channels.filter((ch) => selected.has(ch.channel));
            if (!values.length) return;
            const sensors = metadata.get(c);
            return {
              channels: values.map((ch) => ({
                channel: ch.channel,
                values: ch.values,
                sensor: { ...sensors.get(ch.channel) }
              })),
              rowCount: p.rowCount,
              measurementType: p.measurementType,
              requestedPeriodUs: periodUs,
              clock: p.clock
            };
          }
        }
      ];
    })
  );
  return pullDevice({
    id: "vernier:go-direct",
    transport: options.source.transport,
    connect: (_input, signal) => createGoDirect({ ...options, signal }),
    validate: (c) => {
      metadata.set(
        c,
        new Map(c.metadata().sensors.map((s) => [s.data.channel, s.data]))
      );
    },
    routes
  });
}
export {
  GoDirectError,
  createGoDirect,
  createGoDirectDecoder,
  decodeGoDirectPacket,
  decodeGoDirectReply,
  encodeGoDirectCommand,
  goDirectChannels,
  goDirectCommands,
  goDirectDevice,
  goDirectHidLink,
  goDirectMask,
  goDirectProtocol,
  openGoDirect,
  requestGoDirectBluetoothDevice,
  requestGoDirectHidDevice
};
