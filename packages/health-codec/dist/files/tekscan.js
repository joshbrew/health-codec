// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/tekscan/types.ts
var TekscanError = class extends Error {
  constructor(code, line = 0) {
    super(`Tekscan ${code} (line ${line})`);
    this.code = code;
    this.line = line;
    this.name = "TekscanError";
  }
  code;
  line;
};

// src/integrations/tekscan/options.ts
function tekscanObject(input, keys) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new TekscanError("input");
  const out = /* @__PURE__ */ Object.create(null), own = Reflect.ownKeys(input);
  if (own.length > keys.length) throw new TekscanError("input");
  for (const key of own) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !("value" in d))
      throw new TekscanError("input");
    out[key] = d.value;
  }
  return out;
}
function bound(v, defaultValue, min, max) {
  v ??= defaultValue;
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new TekscanError("input");
  return v;
}
function validateTekscanMovieOptions(input) {
  const o = tekscanObject(input, [
    "source",
    "expected",
    "signal",
    "maxBytes",
    "maxLineBytes",
    "chunkBytes",
    "timeoutMs",
    "maxCells",
    "maxFrames",
    "maxHeaderBytes",
    "maxFrameBytes",
    "maxTokenCodeUnits"
  ]);
  const e = tekscanObject(o.expected, ["version", "hardware", "sensorType"]);
  for (const k of ["version", "hardware", "sensorType"])
    if (typeof e[k] !== "string" || !e[k].length || e[k].length > 256 || /[\x00-\x1f\x7f]/.test(e[k]))
      throw new TekscanError("input");
  const s = tekscanObject(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (typeof s[k] !== "string" || !s[k].trim() || s[k].length > 256 || /[\x00-\x1f\x7f]/.test(s[k]))
      throw new TekscanError("input");
  let source;
  try {
    source = createSource(s);
  } catch {
    throw new TekscanError("input");
  }
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new TekscanError("input");
  return Object.freeze({
    source,
    expected: Object.freeze(e),
    ...o.signal === void 0 ? {} : { signal: o.signal },
    maxBytes: bound(o.maxBytes, 268435456, 1, 8589934592),
    maxLineBytes: bound(o.maxLineBytes, 65536, 32, 1048576),
    chunkBytes: bound(o.chunkBytes, 65536, 1, 1048576),
    timeoutMs: bound(o.timeoutMs, 15e3, 1, 3e5),
    maxCells: bound(o.maxCells, 262144, 1, 1048576),
    maxFrames: bound(o.maxFrames, 1e6, 1, 1e7),
    maxHeaderBytes: bound(o.maxHeaderBytes, 65536, 32, 1048576),
    maxFrameBytes: bound(o.maxFrameBytes, 8388608, 32, 33554432),
    maxTokenCodeUnits: bound(o.maxTokenCodeUnits, 64, 1, 4096)
  });
}

// src/files/text-lines.ts
import { binaryFile } from "./binary.js";
function textFileLines(input, options, ErrorType) {
  const o = { ...options }, bound2 = (n, min, max) => {
    if (!Number.isSafeInteger(n) || n < min || n > max)
      throw new ErrorType("input");
    return n;
  }, maxBytes = bound2(o.maxBytes ?? 256 * 1024 ** 2, 1, 8 * 1024 ** 3), maxLine = bound2(o.maxLineBytes ?? 65536, 32, 1048576), chunk = bound2(o.chunkBytes ?? 65536, 1, 1048576), timeout = bound2(o.timeoutMs ?? 15e3, 1, 3e5);
  if (!input || typeof input !== "object") throw new ErrorType("input");
  const size = input instanceof Uint8Array ? input.byteLength : input.size;
  if (!Number.isSafeInteger(size) || size < 1 || size > maxBytes)
    throw new ErrorType("capacity");
  const file = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
  if (typeof file.read !== "function") throw new ErrorType("input");
  const life = new AbortController(), decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let closed = false, position = 0, buffer = new Uint8Array(0), at = 0, pieces = [], pieceBytes = 0, line = 0, terminal;
  const check = () => {
    if (closed || o.signal?.aborted)
      throw terminal ?? new ErrorType(o.signal?.aborted ? "aborted" : "closed", line);
  };
  const close = async () => {
    closed = true;
    life.abort();
    o.signal?.removeEventListener("abort", aborted);
    buffer = new Uint8Array(0);
    pieces = [];
    return { forced: false, hostSourceClosed: false };
  };
  const aborted = () => {
    terminal = new ErrorType("aborted", line);
    void close();
  };
  if (o.signal?.aborted) {
    void close();
    throw new ErrorType("aborted");
  }
  o.signal?.addEventListener("abort", aborted, { once: true });
  async function range(n) {
    check();
    let timer;
    const bytes = await new Promise((resolve, reject) => {
      let settled = false;
      const finish2 = (e, b) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        life.signal.removeEventListener("abort", stop);
        e ? reject(e) : resolve(b);
      };
      const stop = () => finish2(terminal ?? new ErrorType("closed", line));
      life.signal.addEventListener("abort", stop, { once: true });
      timer = setTimeout(() => {
        terminal = new ErrorType("deadline", line);
        finish2(terminal);
        void close();
      }, timeout);
      Promise.resolve().then(() => {
        check();
        return file.read(position, n, life.signal);
      }).then(
        (b) => finish2(void 0, b),
        () => finish2(new ErrorType("transport", line))
      );
    });
    check();
    if (!(bytes instanceof Uint8Array) || bytes.length !== n || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer)
      throw new ErrorType("format", line);
    position += n;
    return new Uint8Array(bytes);
  }
  async function nextLine() {
    while (true) {
      check();
      if (at === buffer.length) {
        if (position === size) {
          if (!pieceBytes) return;
          return finish();
        }
        buffer = await range(Math.min(chunk, size - position));
        at = 0;
      }
      let end = buffer.indexOf(10, at);
      if (end < 0) end = buffer.length;
      const part = buffer.subarray(at, end);
      pieceBytes += part.length;
      if (pieceBytes > maxLine) throw new ErrorType("capacity", line + 1);
      if (part.length) pieces.push(part);
      at = end;
      if (end < buffer.length) {
        at++;
        return finish();
      }
    }
  }
  function finish() {
    const bytes = pieces.length === 1 ? pieces[0] : new Uint8Array(pieceBytes);
    if (pieces.length > 1) {
      let p = 0;
      for (const part of pieces) {
        bytes.set(part, p);
        p += part.length;
      }
    }
    pieces = [];
    pieceBytes = 0;
    line++;
    let text;
    try {
      text = decoder.decode(bytes);
    } catch {
      throw new ErrorType("format", line);
    }
    if (line === 1 && text.startsWith("\uFEFF")) text = text.slice(1);
    if (text.endsWith("\r")) text = text.slice(0, -1);
    if (text.includes("\r") || text.includes("\0"))
      throw new ErrorType("format", line);
    return text;
  }
  let busy = false;
  return Object.freeze({
    get closed() {
      return closed;
    },
    get line() {
      return line;
    },
    check,
    close,
    async next() {
      check();
      if (busy) throw new ErrorType("busy", line);
      busy = true;
      try {
        return await nextLine();
      } catch (e) {
        await close();
        throw e instanceof ErrorType ? e : new ErrorType("format", line);
      } finally {
        busy = false;
      }
    }
  });
}

// src/integrations/tekscan/movie.ts
var decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function numeric(v, line) {
  if (!decimal.test(v)) throw new TekscanError("format", line);
  const n = Number(v);
  if (!Number.isFinite(n)) throw new TekscanError("format", line);
  return n;
}
function frameInteger(v, line) {
  if (!/^\d+$/.test(v)) throw new TekscanError("format", line);
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n < 0) throw new TekscanError("format", line);
  return n;
}
function cell(raw, max, line) {
  if (raw.length > max) throw new TekscanError("capacity", line);
  const v = raw.trim();
  if (v === "") return raw;
  if (/^[+-]?\d+$/.test(v)) {
    const n = Number(v);
    if (Number.isSafeInteger(n)) return n;
    return BigInt(v);
  }
  if (decimal.test(v)) return numeric(v, line);
  if (/^[+-]?nan$/i.test(v)) return NaN;
  if (/^[+]?inf(?:inity)?$/i.test(v)) return Infinity;
  if (/^-inf(?:inity)?$/i.test(v)) return -Infinity;
  return raw;
}
async function openTekscanMovie(input, options) {
  const o = validateTekscanMovieOptions(options), pins = o.expected, source = o.source, maxHeader = o.maxHeaderBytes, maxFrame = o.maxFrameBytes, maxToken = o.maxTokenCodeUnits, maxCells = o.maxCells, maxFrames = o.maxFrames, reader = textFileLines(input, o, TekscanError), encoder = new TextEncoder();
  let header, pending, number = 0, finished = false, busy = false;
  const bytes = (s) => encoder.encode(s).length + 1;
  try {
    const rawLines = [], fields = [], critical = /* @__PURE__ */ new Map();
    const names = /* @__PURE__ */ new Set([
      "DATA_TYPE",
      "VERSION",
      "HARDWARE",
      "SENSOR_TYPE",
      "ROWS",
      "COLS",
      "SECONDS_PER_FRAME",
      "START_FRAME",
      "END_FRAME",
      "UNITS",
      "ASCII_DATA"
    ]);
    let size = 0;
    while (true) {
      const line = await reader.next();
      if (line === void 0) throw new TekscanError("format", reader.line);
      size += bytes(line);
      if (size > maxHeader) throw new TekscanError("capacity", reader.line);
      rawLines.push(line);
      const m = /^([A-Z][A-Z0-9_]*)[ \t]+(.*)$/.exec(line);
      if (m) {
        const [, key, value] = m;
        fields.push(Object.freeze({ key, value }));
        if (names.has(key)) {
          if (critical.has(key)) throw new TekscanError("format", reader.line);
          critical.set(key, value);
        }
      }
      if (m?.[1] === "ASCII_DATA") {
        if (m[2] !== "@@") throw new TekscanError("format", reader.line);
        break;
      }
    }
    for (const k of names)
      if (!critical.has(k)) throw new TekscanError("format", reader.line);
    if (critical.get("DATA_TYPE") !== "MOVIE" || critical.get("VERSION") !== pins.version || critical.get("HARDWARE") !== pins.hardware || critical.get("SENSOR_TYPE") !== pins.sensorType)
      throw new TekscanError("format", reader.line);
    const rows = frameInteger(critical.get("ROWS"), reader.line), columns = frameInteger(critical.get("COLS"), reader.line), startFrame = frameInteger(critical.get("START_FRAME"), reader.line), endFrame = frameInteger(critical.get("END_FRAME"), reader.line), period = numeric(critical.get("SECONDS_PER_FRAME"), reader.line), unit = critical.get("UNITS");
    if (rows < 1 || columns < 1 || rows > 4096 || columns > 4096 || rows * columns > maxCells || endFrame < startFrame || endFrame - startFrame + 1 > maxFrames)
      throw new TekscanError("capacity", reader.line);
    if (period <= 0 || !unit.length || unit.length > 256)
      throw new TekscanError("format", reader.line);
    header = Object.freeze({
      format: "tekscan-movie-ascii",
      version: pins.version,
      hardware: pins.hardware,
      sensorType: pins.sensorType,
      rows,
      columns,
      unit,
      startFrame,
      endFrame,
      secondsPerFrame: period,
      rawLines: Object.freeze(rawLines),
      fields: Object.freeze(fields)
    });
    number = startFrame;
  } catch (e) {
    await reader.close();
    throw e instanceof TekscanError ? e : new TekscanError("format", reader.line);
  }
  async function nonempty() {
    let size = 0;
    while (true) {
      const s = await reader.next();
      if (s === void 0) return;
      size += bytes(s);
      if (size > maxFrame) throw new TekscanError("capacity", reader.line);
      if (s !== "") return s;
    }
  }
  return Object.freeze({
    source,
    get closed() {
      return reader.closed;
    },
    metadata() {
      return header;
    },
    close: reader.close,
    async read() {
      reader.check();
      if (busy) throw new TekscanError("busy", reader.line);
      if (finished) return null;
      busy = true;
      try {
        const rawHeader = pending ?? await nonempty();
        pending = void 0;
        if (rawHeader === void 0)
          throw new TekscanError("format", reader.line);
        if (bytes(rawHeader) > maxFrame)
          throw new TekscanError("capacity", reader.line);
        const parts = rawHeader.split(",", 1025), match = /^Frame (\d+)$/.exec(parts[0]);
        if (parts.length > 1024)
          throw new TekscanError("capacity", reader.line);
        if (!match || frameInteger(match[1], reader.line) !== number)
          throw new TekscanError("format", reader.line);
        const elapsed = parts[1]?.trim(), elapsedSeconds = elapsed ? numeric(elapsed, reader.line) : void 0;
        let size = bytes(rawHeader);
        const rawRows = [], cells = [];
        for (let row = 0; row < header.rows; row++) {
          const s = await reader.next();
          if (s === void 0) throw new TekscanError("format", reader.line);
          size += bytes(s);
          if (size > maxFrame) throw new TekscanError("capacity", reader.line);
          const tokens = s.split(",", header.columns + 1);
          if (tokens.length !== header.columns)
            throw new TekscanError("format", reader.line);
          for (const token of tokens)
            cells.push(cell(token, maxToken, reader.line));
          rawRows.push(s);
        }
        const next = await nonempty();
        if (next === "@@") {
          if (number !== header.endFrame)
            throw new TekscanError("format", reader.line);
          let tailBytes = 0;
          while (true) {
            const tail = await reader.next();
            if (tail === void 0) break;
            tailBytes += bytes(tail);
            if (tailBytes > maxHeader)
              throw new TekscanError("capacity", reader.line);
            if (tail !== "") throw new TekscanError("format", reader.line);
          }
          finished = true;
        } else {
          if (next === void 0 || number === header.endFrame || !/^Frame \d+(?:,|$)/.test(next))
            throw new TekscanError("format", reader.line);
          pending = next;
        }
        const result = {
          source,
          header,
          frame: Object.freeze({
            number,
            rawHeader,
            headerFields: Object.freeze(parts.slice(1)),
            ...elapsedSeconds === void 0 ? {} : { elapsedSeconds },
            shape: Object.freeze([header.rows, header.columns]),
            cells: Object.freeze(cells),
            rawRows: Object.freeze(rawRows)
          }),
          done: finished
        };
        number++;
        return result;
      } catch (e) {
        await reader.close();
        throw e instanceof TekscanError ? e : new TekscanError("format", reader.line);
      } finally {
        busy = false;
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

// src/integrations/tekscan/device.ts
function tekscanMovieDevice(mapping, options) {
  const selected = tekscanObject(mapping, ["activity", "profile", "pressure"]), o = tekscanObject(options, ["connect"]);
  if (typeof o.connect !== "function" || !Object.keys(selected).length)
    throw new TekscanError("input");
  for (const k of ["activity", "profile"])
    if (k in selected && selected[k] !== true) throw new TekscanError("input");
  let unit;
  if ("pressure" in selected) {
    const p = tekscanObject(selected.pressure, ["unit"]);
    if (![
      "PSI",
      "psi",
      "KPa",
      "kPa",
      "Pa",
      "MPa",
      "bar",
      "mbar",
      "N/cm2",
      "N/cm\xB2",
      "N/mm2",
      "N/mm\xB2",
      "mmHg"
    ].includes(p.unit))
      throw new TekscanError("input");
    unit = p.unit;
  }
  const identityFields = [
    "format",
    "version",
    "hardware",
    "sensorType",
    "rows",
    "columns",
    "unit",
    "startFrame",
    "endFrame",
    "secondsPerFrame"
  ];
  const states = /* @__PURE__ */ new WeakMap();
  const next = async (c) => {
    const r = await c.read(), s = states.get(c);
    if (!r || !s) throw new TekscanError("closed");
    if (["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => r.source[k] !== s.source[k]
    ) || identityFields.some((key, i) => r.header[key] !== s.identity[i]))
      throw new TekscanError("format");
    const f = r.frame;
    if (!Array.isArray(f.shape) || f.shape.length !== 2 || f.shape[0] !== s.header.rows || f.shape[1] !== s.header.columns || !Array.isArray(f.cells) || f.cells.length !== s.header.rows * s.header.columns || !Number.isSafeInteger(f.number) || f.number < s.header.startFrame || f.number > s.header.endFrame || typeof r.done !== "boolean")
      throw new TekscanError("format");
    return r;
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      k === "profile" ? {
        read: async (c) => states.get(c).header,
        select: (h) => h
      } : {
        read: next,
        select: (r) => k === "activity" ? r : {
          source: r.source,
          header: r.header,
          frame: r.frame,
          unit,
          done: r.done
        }
      }
    ])
  );
  return pullDevice({
    id: "tekscan-movie",
    transport: "file",
    connect: o.connect,
    routes,
    validate: (c) => {
      const h = c.metadata();
      if (unit !== void 0 && h.unit !== unit)
        throw new TekscanError("format");
      states.set(c, {
        header: h,
        identity: Object.freeze(identityFields.map((key) => h[key])),
        source: createSource(c.source)
      });
    },
    isDone: (r) => "done" in r && r.done
  });
}
export {
  TekscanError,
  openTekscanMovie,
  tekscanMovieDevice,
  validateTekscanMovieOptions
};
