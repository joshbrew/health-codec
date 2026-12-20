// src/integrations/sensel/types.ts
var SenselError = class extends Error {
  constructor(code) {
    super(`Sensel ${code}`);
    this.code = code;
    this.name = "SenselError";
  }
  code;
};
var senselProfile = "morph-cdc-v1";

// src/integrations/sensel/codec.ts
var senselBound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new SenselError("input");
  return n;
};
function owned(bytes, min = 0, max = 65535) {
  if (!(bytes instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer)
    throw new SenselError("input");
  if (bytes.length < min || bytes.length > max)
    throw new SenselError("capacity");
  return new Uint8Array(bytes);
}
function senselContext(input) {
  if (input?.profile !== senselProfile || !input.shifts)
    throw new SenselError("input");
  const compression = owned(input.compression, 6, 6);
  for (const k of ["dims", "force", "area", "angle", "time"])
    senselBound(input.shifts[k], 0, 15);
  senselGrid(compression);
  return Object.freeze({
    profile: senselProfile,
    compression,
    shifts: Object.freeze({
      dims: input.shifts.dims,
      force: input.shifts.force,
      area: input.shifts.area,
      angle: input.shifts.angle,
      time: input.shifts.time
    })
  });
}
function senselGrid(bytes) {
  if (bytes.length !== 6 || bytes[0] !== 0 || bytes[1] !== 0 || !(bytes[2] === 93 && bytes[3] === 53 && bytes[4] === 2 && bytes[5] === 2 || bytes[2] === 47 && bytes[3] === 27 && bytes[4] === 4 && bytes[5] === 4))
    throw new SenselError("unsupported");
  return Object.freeze({
    columns: bytes[2],
    rows: bytes[3],
    xScale: bytes[4],
    yScale: bytes[5],
    sensorColumns: 185,
    sensorRows: 105
  });
}
function senselReadCommand(address, size) {
  return Uint8Array.of(
    129,
    senselBound(address, 0, 255),
    senselBound(size, 0, 255)
  );
}
function senselWriteCommand(address, payload) {
  senselBound(address, 0, 255);
  const bytes = owned(payload, 1, 255), out = new Uint8Array(bytes.length + 4);
  out.set([1, address, bytes.length]);
  out.set(bytes, 3);
  out[out.length - 1] = bytes.reduce((s, b) => s + b & 255, 0);
  return out;
}
function decodeSenselReply(bytes, address, size) {
  const raw = owned(bytes, 5, 65541);
  senselBound(address, 0, 255);
  senselBound(size, 0, 255);
  const variable = size === 0, header = variable ? 5 : 4;
  if (raw[0] !== (variable ? 3 : 1) || raw[1] !== address || variable && raw[2] !== 0)
    throw new SenselError("format");
  const n = raw[header - 2] | raw[header - 1] << 8;
  if (!variable && n !== size || raw.length !== header + n + 1)
    throw new SenselError("format");
  const payload = raw.subarray(header, header + n);
  if (payload.reduce((s, b) => s + b & 255, 0) !== raw[raw.length - 1])
    throw new SenselError("format");
  return new Uint8Array(payload);
}
function decodeSenselFrame(bytes, input) {
  return decodeSenselFrameChecked(bytes, senselContext(input));
}
function decodeSenselFrameChecked(bytes, context) {
  const raw = owned(bytes, 6), d = new DataView(raw.buffer);
  let p = 6;
  const contentMask = raw[0];
  if (contentMask & ~15) throw new SenselError("unsupported");
  const take = (n) => {
    if (p + n > raw.length) throw new SenselError("format");
    const at = p;
    p += n;
    return at;
  };
  const u16 = () => d.getUint16(take(2), true), i16 = () => d.getInt16(take(2), true);
  const varint = () => {
    const first = raw[take(1)];
    return first & 128 ? first & 127 | raw[take(1)] << 7 : first;
  };
  const dims = 2 ** context.shifts.dims, force = 2 ** context.shifts.force, area = 2 ** context.shifts.area, angle = 2 ** context.shifts.angle;
  let contactMask, contacts, accelerometer;
  if (contentMask & 4) {
    contactMask = raw[take(1)];
    const count = raw[take(1)];
    if (contactMask & ~15) throw new SenselError("unsupported");
    if (count > 16) throw new SenselError("capacity");
    contacts = [];
    for (let n = 0; n < count; n++) {
      const id = raw[take(1)], state = raw[take(1)], x = u16(), y = u16(), f = u16(), a = u16();
      const native = {
        id,
        state,
        x,
        y,
        force: f,
        area: a,
        ...contactMask & 1 ? { ellipse: { orientation: i16(), major: u16(), minor: u16() } } : {},
        ...contactMask & 2 ? { deltas: { x: i16(), y: i16(), force: i16(), area: i16() } } : {},
        ...contactMask & 4 ? { box: { minX: u16(), minY: u16(), maxX: u16(), maxY: u16() } } : {},
        ...contactMask & 8 ? { peak: { x: u16(), y: u16(), force: u16() } } : {}
      };
      contacts.push({
        raw: native,
        id,
        state,
        stateName: state < 4 ? ["invalid", "start", "move", "end"][state] : "unknown",
        xMm: x / dims,
        yMm: y / dims,
        forceGrams: f / force,
        area: a / area,
        areaUnit: "native-unspecified",
        ...native.ellipse ? {
          ellipse: {
            orientationDegrees: native.ellipse.orientation / angle,
            majorMm: native.ellipse.major / dims,
            minorMm: native.ellipse.minor / dims
          }
        } : {},
        ...native.deltas ? {
          deltas: {
            xMm: native.deltas.x / dims,
            yMm: native.deltas.y / dims,
            forceGrams: native.deltas.force / force,
            area: native.deltas.area / area
          }
        } : {},
        ...native.box ? {
          box: {
            minXMm: native.box.minX / dims,
            minYMm: native.box.minY / dims,
            maxXMm: native.box.maxX / dims,
            maxYMm: native.box.maxY / dims
          }
        } : {},
        ...native.peak ? {
          peak: {
            sdkX: native.peak.x / dims,
            sdkY: native.peak.y / dims,
            forceGrams: native.peak.force / force,
            coordinateUnit: "native-unspecified"
          }
        } : {}
      });
    }
  }
  if (contentMask & 8) accelerometer = Int16Array.of(i16(), i16(), i16());
  let forceImage, labels;
  if (contentMask & 3) {
    const grid = senselGrid(context.compression), count = grid.columns * grid.rows;
    if (contentMask & 1) {
      const rawCounts = new Uint16Array(count), base = varint();
      let i = 0, zeros = true;
      while (i < count) {
        const value = varint();
        if (zeros) {
          if (i + value > count) throw new SenselError("format");
          i += value;
          zeros = false;
        } else if (value === 0) zeros = true;
        else rawCounts[i++] = base + value;
      }
      const values = new Float32Array(count);
      for (let i2 = 0; i2 < count; i2++) values[i2] = rawCounts[i2] / force;
      forceImage = {
        grid,
        rawCounts,
        values,
        unit: "sdk-grams",
        forceScale: force,
        interpolation: "none"
      };
    }
    if (contentMask & 2) {
      const values = new Uint8Array(count);
      let i = 0, background = true;
      while (i < count) {
        const length = varint();
        let value = 255;
        if (background) background = false;
        else {
          const code = raw[take(1)];
          value = code & 127;
          background = code < 128;
        }
        if (i + length > count) throw new SenselError("format");
        values.fill(value, i, i + length);
        i += length;
      }
      labels = { grid, values, background: 255, interpolation: "none" };
    }
  }
  if (p !== raw.length) throw new SenselError("format");
  return {
    contentMask,
    rollingCounter: raw[1],
    timestamp: d.getUint32(2, true),
    timestampUnit: "native-tick",
    raw,
    contactMask,
    contacts,
    accelerometer,
    forceImage,
    labels
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/sensel/client.ts
var leases = /* @__PURE__ */ new WeakSet();
function createSensel(input) {
  const o = { ...input }, source = createSource(o.source), timeout = senselBound(o.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = senselBound(o.closeTimeoutMs ?? 2e3, 1, 3e4);
  if (o.profile !== senselProfile || o.serial !== void 0 && (typeof o.serial !== "string" || !/^[\x20-\x7e]{1,64}$/.test(o.serial)) || typeof o.openPort !== "function" || ![0, 1].includes(o.detail))
    throw new SenselError("input");
  senselBound(o.contentMask, 1, 15);
  senselBound(o.contactMask, 0, 15);
  if (o.signal?.aborted) throw new SenselError("aborted");
  const life = new AbortController(), pending = /* @__PURE__ */ new Set(), transactions = /* @__PURE__ */ new Set();
  let port, owned2 = false, closed = false, live = true, healthy = true, cleaning = false, busy = false, frames = 0, operations = 0, previous, metadata, closing, scanAttempted = false, initialScanStopped = false;
  let buffer = new Uint8Array(0), cursor = 0, receivedTimeMs = 0;
  const dirty = [];
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const check = () => {
    if (!live) throw new SenselError("closed");
  };
  const normalize = (e) => e instanceof SenselError ? e : new SenselError("transport");
  async function call(fn) {
    check();
    let timer;
    try {
      return await Promise.race([
        track(
          Promise.resolve().then(() => {
            check();
            return fn();
          })
        ),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            healthy = false;
            live = false;
            reject(new SenselError("deadline"));
            void close();
          }, timeout);
        })
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  async function bytes(n) {
    const out = new Uint8Array(n);
    let i = 0;
    while (i < n) {
      check();
      if (cursor === buffer.length) {
        const part = await call(() => port.read());
        check();
        if (!(part.bytes instanceof Uint8Array) || !part.bytes.length || part.bytes.length > 65536 || typeof SharedArrayBuffer !== "undefined" && part.bytes.buffer instanceof SharedArrayBuffer || !Number.isFinite(part.receivedTimeMs))
          throw new SenselError("capacity");
        buffer = new Uint8Array(part.bytes);
        cursor = 0;
        receivedTimeMs = part.receivedTimeMs;
      }
      const count = Math.min(n - i, buffer.length - cursor);
      out.set(buffer.subarray(cursor, cursor + count), i);
      cursor += count;
      i += count;
    }
    return out;
  }
  async function exchange(address, size, write2) {
    if (closed && !cleaning) throw new SenselError("closed");
    try {
      return await call(async () => {
        check();
        operations++;
        await call(
          () => port.write(
            write2 ? senselWriteCommand(address, write2) : senselReadCommand(address, size)
          )
        );
        if (write2) {
          const ack = await bytes(2);
          if (ack[0] !== 5 || ack[1] !== address)
            throw new SenselError("device");
          return new Uint8Array(0);
        }
        const h = await bytes(size === 0 ? 5 : 4), header = size === 0 ? 5 : 4;
        if (h[0] !== (size === 0 ? 3 : 1) || h[1] !== address || size === 0 && h[2] !== 0)
          throw new SenselError("format");
        const n = h[header - 2] | h[header - 1] << 8;
        if (size !== 0 && n !== size) throw new SenselError("format");
        const tail = await bytes(n + 1), raw = new Uint8Array(header + n + 1);
        raw.set(h);
        raw.set(tail, header);
        return decodeSenselReply(raw, address, size);
      });
    } catch (e) {
      healthy = false;
      throw normalize(e);
    }
  }
  const reg = (a, n) => exchange(a, n), write = (a, b) => exchange(a, b.length, b);
  async function set(address, value) {
    const old = await reg(address, 1);
    dirty.push({ address, old });
    await write(address, Uint8Array.of(value));
    if ((await reg(address, 1))[0] !== value) throw new SenselError("device");
  }
  const aborted = () => {
    void close();
  };
  o.signal?.addEventListener("abort", aborted, { once: true });
  const ready = (async () => {
    port = await call(async () => {
      const candidate = await o.openPort(life.signal);
      if (closed) {
        if (candidate && !leases.has(candidate)) await candidate.close();
        throw new SenselError("closed");
      }
      return candidate;
    });
    if (!port || typeof port.read !== "function" || typeof port.write !== "function" || typeof port.close !== "function" || port.closed)
      throw new SenselError("input");
    if (leases.has(port)) throw new SenselError("ownership");
    leases.add(port);
    owned2 = true;
    if (closed) {
      await port.close();
      throw new SenselError("closed");
    }
    await call(() => port.ready);
    if (new TextDecoder().decode(await reg(0, 6)) !== "S3NS31")
      throw new SenselError("unsupported");
    const fw = await reg(6, 9), fv = new DataView(fw.buffer), serialBytes = await reg(15, 0);
    let end = serialBytes.findIndex((b) => b === 0 || b === 255);
    if (end < 0) end = serialBytes.length;
    if (end < 1 || serialBytes.length > 64 || serialBytes.subarray(end).some((b) => b !== 0 && b !== 255) || serialBytes.subarray(0, end).some((b) => b < 32 || b > 126) || o.serial !== void 0 && new TextDecoder().decode(serialBytes.subarray(0, end)) !== o.serial)
      throw new SenselError("ownership");
    if (fw[0] !== 1 || fv.getUint16(6, true) !== 3)
      throw new SenselError("unsupported");
    const u16 = async (a) => {
      const b = await reg(a, 2);
      return b[0] | b[1] << 8;
    }, u32 = async (a) => {
      const b = await reg(a, 4);
      return new DataView(b.buffer).getUint32(0, true);
    };
    const cols = await u16(16), rows = await u16(18), width = await u32(20), height = await u32(24), maxContacts = (await reg(64, 1))[0], supported = (await reg(40, 1))[0], shift = new Uint8Array(5);
    for (let i = 0; i < 5; i++) shift[i] = (await reg(160 + i, 1))[0];
    if (cols !== 185 || rows !== 105 || !width || !height || maxContacts < 1 || maxContacts > 16 || o.contentMask & ~supported)
      throw new SenselError("unsupported");
    if ((await reg(37, 1))[0] !== 0) throw new SenselError("ownership");
    initialScanStopped = true;
    for (const b of shift) senselBound(b, 0, 15);
    if (closed) throw new SenselError("closed");
    await set(34, 0);
    if (closed) throw new SenselError("closed");
    await set(35, o.detail);
    if (closed) throw new SenselError("closed");
    await set(36, o.contentMask);
    if (closed) throw new SenselError("closed");
    await set(75, o.contactMask);
    if (closed) throw new SenselError("closed");
    const context = senselContext({
      profile: senselProfile,
      compression: await reg(28, 0),
      shifts: {
        dims: shift[0],
        force: shift[1],
        area: shift[2],
        angle: shift[3],
        time: shift[4]
      }
    });
    if (closed) throw new SenselError("closed");
    scanAttempted = true;
    await write(37, Uint8Array.of(1));
    if ((await reg(37, 1))[0] !== 1) throw new SenselError("device");
    if (closed) throw new SenselError("closed");
    metadata = {
      profile: senselProfile,
      serial: new TextDecoder().decode(serialBytes.subarray(0, end)),
      serialBytes,
      firmware: {
        protocol: 1,
        major: fw[1],
        minor: fw[2],
        build: fv.getUint16(3, true),
        release: fw[5],
        deviceId: 3,
        revision: fw[8],
        raw: fw
      },
      sensor: {
        columns: 185,
        rows: 105,
        widthMicrometers: width,
        heightMicrometers: height,
        maxContacts
      },
      supportedContentMask: supported,
      context,
      configuration: {
        detail: o.detail,
        contentMask: o.contentMask,
        contactMask: o.contactMask,
        bufferControl: 0,
        scanMode: 1
      }
    };
  })();
  void ready.catch(() => {
    void close();
  });
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", aborted);
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (r) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(r);
      };
      const timer = setTimeout(() => {
        live = false;
        if (owned2 || !port) life.abort();
        void (owned2 ? port?.close() : void 0);
        finish({
          forced: true,
          portClosed: false,
          nativeAcquisitionStopped: false,
          settingsRestored: false
        });
      }, closeTimeout);
      void (async () => {
        await ready.catch(() => {
        });
        await Promise.allSettled([...transactions]);
        let stopped = initialScanStopped && !scanAttempted, restored = dirty.length === 0;
        if (owned2 && healthy && live) {
          cleaning = true;
          try {
            if (scanAttempted) {
              await write(37, Uint8Array.of(0));
              stopped = (await reg(37, 1))[0] === 0;
            }
            if (stopped) {
              restored = true;
              for (const setting of [...dirty].reverse()) {
                await write(setting.address, setting.old);
                const check2 = await reg(setting.address, 1);
                if (check2[0] !== setting.old[0]) restored = false;
              }
            }
          } catch {
            restored = false;
          }
        }
        live = false;
        if (owned2 || !port) life.abort();
        let portClosed = !port && pending.size === 0, forced = pending.size > 0;
        if (owned2 && port) {
          try {
            const r = await port.close();
            forced = r.forced;
            portClosed = !r.forced && port.closed;
          } catch {
            forced = true;
          }
        }
        if (owned2 && port && portClosed) {
          await Promise.allSettled([...pending]);
          leases.delete(port);
        }
        finish({
          forced,
          portClosed,
          nativeAcquisitionStopped: stopped,
          settingsRestored: restored
        });
      })().catch(
        () => finish({
          forced: true,
          portClosed: false,
          nativeAcquisitionStopped: false,
          settingsRestored: false
        })
      );
    });
    return closing;
  }
  function operation(fn) {
    if (closed)
      return Promise.reject(
        new SenselError(o.signal?.aborted ? "aborted" : "closed")
      );
    if (busy) return Promise.reject(new SenselError("busy"));
    busy = true;
    let p;
    p = (async () => {
      await ready;
      if (closed) throw new SenselError("closed");
      return fn();
    })().finally(() => {
      busy = false;
      transactions.delete(p);
    });
    transactions.add(p);
    void p.catch(() => {
      void close();
    });
    return p;
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    metadata() {
      if (!metadata) throw new SenselError("closed");
      return structuredClone(metadata);
    },
    stats: () => ({ frames, operations }),
    close,
    readRegister(address, size) {
      senselBound(address, 0, 255);
      senselBound(size, 0, 255);
      if (address === 38) throw new SenselError("input");
      return operation(() => reg(address, size));
    },
    read: () => operation(async () => {
      const payload = await reg(38, 0), frame = decodeSenselFrameChecked(payload, metadata.context);
      if (frame.contentMask !== o.contentMask || frame.contacts && frame.contactMask !== o.contactMask || frame.contacts && frame.contacts.length > metadata.sensor.maxContacts)
        throw new SenselError("device");
      const delta = previous === void 0 ? null : frame.rollingCounter - previous + 256 & 255;
      previous = frame.rollingCounter;
      return {
        kind: "frame",
        source,
        frame,
        receivedTimeMs,
        index: frames++,
        continuity: {
          counterDelta: delta,
          skippedLowerBound: delta === null || delta === 0 ? null : delta - 1,
          ambiguous: delta === null || delta === 0
        },
        clock: {
          kind: "device",
          value: frame.timestamp,
          unit: "native-tick",
          clockId: `sensel:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId])}`
        }
      };
    })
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

// src/integrations/sensel/device.ts
function senselDevice(mapping, input) {
  const o = { ...input, source: createSource(input.source) }, selected = { ...mapping };
  if (!Object.keys(selected).length || Object.entries(selected).some(
    ([k, v]) => !["force", "accelerometer", "activity", "events", "profile"].includes(
      k
    ) || v !== true
  ) || selected.force && !(o.contentMask & 5) || selected.accelerometer && !(o.contentMask & 8) || selected.events && !(o.contentMask & 4))
    throw new SenselError("input");
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          kind: "profile",
          source: o.source,
          receivedTimeMs: Date.now(),
          index: c.stats().frames,
          metadata: c.metadata()
        } : c.read(),
        select: (r) => {
          if (k === "profile")
            return r.kind === "profile" ? r.metadata : void 0;
          if (r.kind !== "frame") return;
          if (k === "activity") return r.frame;
          if (k === "force")
            return {
              image: r.frame.forceImage,
              contacts: r.frame.contacts,
              clock: r.clock
            };
          if (k === "accelerometer")
            return {
              values: r.frame.accelerometer,
              unit: "native-count",
              clock: r.clock
            };
          return {
            data: {
              events: (r.frame.contacts ?? []).map((c) => ({
                clock: r.clock,
                code: { system: "sensel/contact-state", value: c.state },
                channel: c.id
              }))
            },
            raw: [r],
            done: false
          };
        }
      }
    ])
  );
  return pullDevice({
    id: "sensel:morph",
    transport: o.source.transport,
    routes,
    connect: (_input, signal) => createSensel({ ...o, signal })
  });
}
export {
  SenselError,
  createSensel,
  decodeSenselFrame,
  decodeSenselReply,
  senselContext,
  senselDevice,
  senselProfile,
  senselReadCommand,
  senselWriteCommand
};
