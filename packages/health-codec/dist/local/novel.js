// src/integrations/novel/types.ts
var NovelError = class extends Error {
  constructor(code, line = 0) {
    super(`Novel ${code} (line ${line})`);
    this.code = code;
    this.line = line;
    this.name = "NovelError";
  }
  code;
  line;
};

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function importInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new HealthImportError("input");
  return n;
}
function checkImportAbort(signal) {
  if (signal?.aborted) throw new HealthImportError("aborted");
}
function binaryFile(input) {
  if (input instanceof Uint8Array) {
    if (typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new HealthImportError("input");
    const bytes = new Uint8Array(input);
    return { size: bytes.length, async read(offset, length, signal) {
      checkImportAbort(signal);
      importInteger(offset, 0, bytes.length);
      importInteger(length, 0, bytes.length - offset);
      return bytes.slice(offset, offset + length);
    } };
  }
  if (typeof Blob !== "undefined" && input instanceof Blob) return { size: input.size, async read(offset, length, signal) {
    checkImportAbort(signal);
    importInteger(offset, 0, input.size);
    importInteger(length, 0, input.size - offset);
    const bytes = new Uint8Array(await input.slice(offset, offset + length).arrayBuffer());
    checkImportAbort(signal);
    return bytes;
  } };
  throw new HealthImportError("input");
}

// src/files/text-lines.ts
function textFileLines(input, options, ErrorType) {
  const o = { ...options }, bound = (n, min, max) => {
    if (!Number.isSafeInteger(n) || n < min || n > max)
      throw new ErrorType("input");
    return n;
  }, maxBytes = bound(o.maxBytes ?? 256 * 1024 ** 2, 1, 8 * 1024 ** 3), maxLine = bound(o.maxLineBytes ?? 65536, 32, 1048576), chunk = bound(o.chunkBytes ?? 65536, 1, 1048576), timeout = bound(o.timeoutMs ?? 15e3, 1, 3e5);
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

// src/integrations/novel/codec.ts
var novelBound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NovelError("input");
  return n;
};
function novelNumber(s, thousands = false) {
  if (/^[+-]?nan$/i.test(s)) return NaN;
  if (/^[+-]?inf(?:inity)?$/i.test(s))
    return s[0] === "-" ? -Infinity : Infinity;
  const plain = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
  if (thousands && s.includes(",")) {
    if (!/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?(?:[eE][+-]?\d+)?$/.test(s))
      throw new NovelError("format");
    s = s.replaceAll(",", "");
  }
  if (!plain.test(s)) throw new NovelError("format");
  const n = Number(s);
  if (!Number.isFinite(n)) throw new NovelError("format");
  return n;
}
var tokens = (s) => s.trim().split(/[\t ]+/);
function loadsolColumns(input) {
  if (!Array.isArray(input) || input.length < 2 || input.length > 512)
    throw new NovelError("input");
  const columns = input.map((c, index) => {
    if (!c || typeof c.label !== "string" || !c.label.length || c.label.length > 1024 || /[\x00-\x1f]/.test(c.label) || typeof c.unit !== "string" || !c.unit.length || c.unit.length > 64 || /[\x00-\x1f]/.test(c.unit) || !["time", "force", "accelerometer", "other"].includes(c.kind) || c.side !== void 0 && !["left", "right"].includes(c.side) || c.axis !== void 0 && (typeof c.axis !== "string" || c.axis.length > 64) || (c.kind === "time" ? c.unit !== "s" || c.clockColumn !== void 0 : !Number.isSafeInteger(c.clockColumn)))
      throw new NovelError("input");
    if (c.kind === "force" && c.unit !== "N") throw new NovelError("input");
    return Object.freeze({
      index,
      label: c.label,
      unit: c.unit,
      kind: c.kind,
      clockColumn: c.clockColumn,
      side: c.side,
      axis: c.axis
    });
  });
  if (columns[0].kind !== "time" || !columns.some((c) => c.kind === "force") || new Set(columns.map((c) => c.label)).size !== columns.length)
    throw new NovelError("input");
  for (const c of columns)
    if (c.kind !== "time" && (c.clockColumn < 0 || c.clockColumn >= columns.length || columns[c.clockColumn].kind !== "time"))
      throw new NovelError("input");
  return Object.freeze(columns);
}
function parseNovelHeader(profile, rawLines, declared) {
  const lines = Object.freeze([...rawLines]);
  if (profile === "loadsol-ios-ascii") {
    if (lines.length !== 4 || !/^File:\s*loadsol\b/i.test(lines[0]) || !/^Comment:/i.test(lines[1]) || !lines[2].trim() || !lines[3].includes("Time") || !lines[3].includes("Force") || !declared)
      throw new NovelError("format");
    return Object.freeze({
      profile,
      rawLines: lines,
      columns: declared,
      layoutProvenance: "host-declared",
      native: Object.freeze({
        fileLine: lines[0],
        commentLine: lines[1],
        sensorLine: lines[2],
        unitsLine: lines[3]
      })
    });
  }
  if (profile !== "pedar-asc-99" || lines.length < 5 || lines.length > 256 || !/^file name:\s*.+\sdate\/time\s+.+$/.test(lines[0]) || !/^sensor type:\s*\S/.test(lines[1]) || !/^total time \[secs\]:/.test(lines[2]) || !lines[2].includes("time per frame [secs]:") || !lines[2].includes("scanning rate [Hz]:") || !/^pressure values in\s+kPa$/.test(lines[3].trim()))
    throw new NovelError("format");
  const ids = Array.from({ length: 99 }, (_, i) => i + 1), maskLines = lines.filter((s) => /^(left|right) insole:/.test(s));
  if (!lines.some((s) => s.trim() === "mask definition:") || maskLines.length !== 2)
    throw new NovelError("format");
  for (const side of ["left", "right"]) {
    const m = maskLines.find((s) => s.startsWith(side + " insole:"));
    if (!m) throw new NovelError("format");
    const values = m.slice(m.indexOf(":") + 1).trim().replace(/,$/, "").split(",");
    if (values.length !== 99 || values.some((s, i) => s.trim() !== String(ids[i])))
      throw new NovelError("format");
  }
  const names = tokens(lines[lines.length - 1]);
  if (names[0] !== "time[secs]" || names.length !== 199 || names.slice(1).some((s, i) => s !== String(ids[i % 99])))
    throw new NovelError("format");
  const columns = [
    Object.freeze({ index: 0, label: "time[secs]", unit: "s", kind: "time" })
  ];
  for (const side of ["left", "right"])
    for (const sensorId of ids)
      columns.push(
        Object.freeze({
          index: columns.length,
          label: `${side} pressure ${sensorId}`,
          unit: "kPa",
          kind: "pressure",
          clockColumn: 0,
          side,
          sensorId
        })
      );
  return Object.freeze({
    profile,
    rawLines: lines,
    columns: Object.freeze(columns),
    pressureUnit: "kPa",
    geometry: "not-present",
    native: Object.freeze({
      fileLine: lines[0],
      sensorLine: lines[1],
      timingLine: lines[2],
      masks: Object.freeze(maskLines)
    })
  });
}
function novelRows(header, rawRows, rowStart, done) {
  const columns = header.columns.map((column) => ({
    column,
    values: new Float64Array(rawRows.length),
    finite: new Uint8Array(rawRows.length)
  }));
  for (let r = 0; r < rawRows.length; r++) {
    const cells = tokens(rawRows[r]);
    if (cells.length !== columns.length)
      throw new NovelError("format", rowStart + r + 1);
    for (let c = 0; c < cells.length; c++) {
      let value;
      try {
        value = novelNumber(cells[c], header.profile === "loadsol-ios-ascii");
      } catch {
        throw new NovelError("format", rowStart + r + 1);
      }
      if (columns[c].column.kind === "time" && !Number.isFinite(value))
        throw new NovelError("format", rowStart + r + 1);
      columns[c].values[r] = value;
      columns[c].finite[r] = Number.isFinite(value) ? 1 : 0;
    }
  }
  return {
    header,
    rowStart,
    rows: rawRows.length,
    columns,
    rawRows: [...rawRows],
    done
  };
}

// src/integrations/novel/client.ts
async function openNovelAscii(profile, input, options) {
  if (!["pedar-asc-99", "loadsol-ios-ascii"].includes(profile))
    throw new NovelError("input");
  const o = { ...options }, source = createSource(o.source), batchRows = novelBound(o.batchRows ?? 128, 1, 1024), maxHeader = novelBound(o.maxHeaderBytes ?? 65536, 32, 1048576), declared = profile === "loadsol-ios-ascii" ? loadsolColumns(o.columns) : void 0;
  if (profile === "pedar-asc-99" && o.columns !== void 0)
    throw new NovelError("input");
  const reader = textFileLines(input, o, NovelError);
  let header, pending, row = 0, busy = false;
  try {
    const lines = [];
    let bytes = 0;
    while (true) {
      const s = await reader.next();
      if (s === void 0) throw new NovelError("format", reader.line);
      bytes += new TextEncoder().encode(s).length + 1;
      if (bytes > maxHeader || lines.length >= 256)
        throw new NovelError("capacity", reader.line);
      lines.push(s);
      if (profile === "loadsol-ios-ascii" ? lines.length === 4 : s.trimStart().startsWith("time[secs]"))
        break;
    }
    header = parseNovelHeader(profile, lines, declared);
  } catch (e) {
    await reader.close();
    throw e instanceof NovelError ? e : new NovelError("format", reader.line);
  }
  return Object.freeze({
    get closed() {
      return reader.closed;
    },
    metadata: () => header,
    close: reader.close,
    async read() {
      reader.check();
      if (busy) throw new NovelError("busy");
      busy = true;
      try {
        const rows = [];
        while (rows.length < batchRows) {
          const s = pending ?? await reader.next();
          pending = void 0;
          if (s === void 0) break;
          if (s.trim() === "") continue;
          rows.push(s);
        }
        while (pending === void 0) {
          const s = await reader.next();
          if (s === void 0) break;
          if (s.trim() === "") continue;
          pending = s;
          break;
        }
        const batch = novelRows(header, rows, row, pending === void 0);
        row += rows.length;
        return { source, batch };
      } catch (e) {
        await reader.close();
        throw e instanceof NovelError ? e : new NovelError("format", reader.line);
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

// src/integrations/novel/device.ts
function novelAsciiDevice(profile, mapping, input) {
  const o = { ...input }, source = createSource(o.source), selected = { ...mapping }, allowed = profile === "pedar-asc-99" ? ["pressure", "activity", "profile"] : ["force", "accelerometer", "activity", "profile"];
  if (!["pedar-asc-99", "loadsol-ios-ascii"].includes(profile) || typeof o.open !== "function" || !Object.keys(selected).length || Object.entries(selected).some(
    ([k, v]) => !allowed.includes(k) || v !== true
  ))
    throw new NovelError("input");
  const options = {
    ...o,
    columns: o.columns ? structuredClone(o.columns) : void 0
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          source,
          batch: {
            header: c.metadata(),
            rowStart: 0,
            rows: 0,
            columns: [],
            rawRows: [],
            done: false
          }
        } : c.read(),
        select: (r) => {
          const b = r.batch;
          if (k === "profile") return b.header;
          if (k === "activity") return b;
          return {
            rowStart: b.rowStart,
            rows: b.rows,
            done: b.done,
            channels: b.columns.filter((c) => c.column.kind === k).map((c) => ({
              ...c,
              times: b.columns[c.column.clockColumn].values,
              clock: {
                kind: "device",
                unit: "s",
                clockId: `novel:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId, c.column.clockColumn])}`
              }
            }))
          };
        }
      }
    ])
  );
  return pullDevice({
    id: `novel:${profile}`,
    transport: source.transport,
    routes,
    connect: async (_input, signal) => openNovelAscii(profile, await options.open(signal), {
      ...options,
      source,
      signal
    }),
    validate: (c) => {
      for (const k of Object.keys(selected))
        if (!["profile", "activity"].includes(k) && !c.metadata().columns.some((c2) => c2.kind === k))
          throw new NovelError("input");
    },
    isDone: (r) => r.batch.done
  });
}
export {
  NovelError,
  novelAsciiDevice,
  openNovelAscii
};
