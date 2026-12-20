// src/integrations/moticon/types.ts
var MoticonError = class extends Error {
  constructor(code, line = 0) {
    super(`Moticon ${code} (line ${line})`);
    this.code = code;
    this.line = line;
    this.name = "MoticonError";
  }
  code;
  line;
};
var moticonMetrics = [
  "pressure",
  "force",
  "accelerometer",
  "gyroscope",
  "activity",
  "events",
  "profile"
];

// src/integrations/moticon/codec.ts
function moticonBound(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new MoticonError("input");
  return n;
}
var numberPattern = /^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|inf(?:inity)?|nan)$/i;
function moticonNumber(s, line = 0) {
  if (s === "") return NaN;
  if (!numberPattern.test(s)) throw new MoticonError("format", line);
  if (/^[+-]?nan$/i.test(s)) return NaN;
  if (/^[+-]?inf(?:inity)?$/i.test(s))
    return s[0] === "-" ? -Infinity : Infinity;
  const n = Number(s);
  if (!Number.isFinite(n)) throw new MoticonError("format", line);
  return n;
}
function column(label, index) {
  if (!label.length || label.length > 1024 || /[\x00-\x1f]/.test(label))
    throw new MoticonError("format");
  const unit = /\[([^\]]*)\]$/.exec(label)?.[1] ?? "", side = /^(left|right) /.exec(label)?.[1];
  let kind = "other";
  if (index === 0) {
    if (label !== "time") throw new MoticonError("format");
    kind = "time";
  } else if (/^(left|right) pressure (?:[1-9]|1[0-6])\[N\/cm²\]$/.test(label))
    kind = "pressure";
  else if (/^(left|right) total force\[N\]$/.test(label)) kind = "force";
  else if (/^(left|right) acceleration [XYZ]\[g\]$/.test(label))
    kind = "accelerometer";
  else if (/^(left|right) angular [XYZ]\[dps\]$/.test(label))
    kind = "gyroscope";
  else if (/^(left|right) center of pressure [XY]\[-0\.5\.\.\.\+0\.5\]$/.test(label))
    kind = "centerOfPressure";
  return Object.freeze({
    index,
    label,
    unit: index === 0 ? "s" : unit,
    kind,
    side
  });
}
function moticonTextHeader(lines, clockId, maxColumns = 512) {
  const metadata = [], rawLines = [...lines];
  let labels;
  for (const line of lines) {
    if (!line.startsWith("#")) throw new MoticonError("format");
    const body = line.slice(1).replace(/^ /, "");
    if (body.startsWith("time	") || body === "time") {
      if (labels) throw new MoticonError("format");
      labels = body.split("	");
    } else {
      const at = body.indexOf(":");
      if (at >= 0)
        metadata.push(
          Object.freeze({
            key: body.slice(0, at),
            value: body.slice(at + 1).replace(/^ /, "")
          })
        );
    }
  }
  if (!labels || labels.length < 2 || !["Start time", "Duration", "Sensor insoles"].every(
    (k) => metadata.some((m) => m.key === k)
  ))
    throw new MoticonError("format");
  if (labels.length > moticonBound(maxColumns, 2, 4096))
    throw new MoticonError("capacity");
  if (new Set(labels).size !== labels.length) throw new MoticonError("format");
  const columns = labels.map(column), eventPairs = [];
  for (let i = 1; i < columns.length - 1; i++)
    if (labels[i].endsWith(" label[]") && labels[i + 1] === labels[i].slice(0, -8) + "[]") {
      eventPairs.push(
        Object.freeze({
          labelColumn: i,
          valueColumn: i + 1,
          group: labels[i + 1].slice(0, -2)
        })
      );
      columns[i] = Object.freeze({ ...columns[i], kind: "eventLabel" });
      columns[i + 1] = Object.freeze({ ...columns[i + 1], kind: "eventValue" });
      i++;
    }
  return Object.freeze({
    profile: "opengo-text-export",
    columns: Object.freeze(columns),
    metadata: Object.freeze(metadata),
    rawLines: Object.freeze(rawLines),
    eventPairs: Object.freeze(eventPairs),
    clock: Object.freeze({ kind: "device", unit: "s", clockId })
  });
}
function moticonUdpHeader(layout) {
  if (layout?.profile !== "opengo-desktop-udp-text" || !Array.isArray(layout.columns) || layout.columns.length < 2 || layout.columns.length > 512 || !layout.clock || typeof layout.clock.unit !== "string" || !layout.clock.unit.length || layout.clock.unit.length > 64 || typeof layout.clock.clockId !== "string" || !layout.clock.clockId.length || layout.clock.clockId.length > 256)
    throw new MoticonError("input");
  const columns = layout.columns.map((c, index) => {
    if (!c || typeof c.label !== "string" || !c.label.length || c.label.length > 1024 || /[\x00-\x1f]/.test(c.label) || typeof c.unit !== "string" || c.unit.length > 64 || ![
      "pressure",
      "force",
      "accelerometer",
      "gyroscope",
      "centerOfPressure",
      "other",
      "time"
    ].includes(c.kind) || c.side !== void 0 && !["left", "right"].includes(c.side) || (index === 0 ? c.kind !== "time" : c.kind === "time"))
      throw new MoticonError("input");
    return Object.freeze({
      index,
      label: c.label,
      unit: c.unit,
      kind: c.kind,
      side: c.side
    });
  });
  if (new Set(columns.map((c) => c.label)).size !== columns.length || columns[0].unit !== layout.clock.unit)
    throw new MoticonError("input");
  return Object.freeze({
    profile: layout.profile,
    columns: Object.freeze(columns),
    rawLines: Object.freeze([]),
    metadata: Object.freeze([]),
    eventPairs: Object.freeze([]),
    clock: Object.freeze({
      kind: "device",
      unit: layout.clock.unit,
      clockId: layout.clock.clockId
    })
  });
}
function moticonRows(header, rawRows, rowStart, done, udp = false) {
  const rows = rawRows.length, channels = header.columns.filter((c) => c.kind !== "eventLabel").map((c) => ({
    column: c,
    values: new Float64Array(rows),
    present: new Uint8Array(rows),
    finite: new Uint8Array(rows)
  })), events = [];
  const byIndex = new Map(channels.map((c) => [c.column.index, c]));
  for (let r = 0; r < rows; r++) {
    const cells = udp ? rawRows[r].trim().split(/[\t\n\v\f\r ]+/) : rawRows[r].split("	");
    if (cells.length !== header.columns.length)
      throw new MoticonError("format", rowStart + r + 1);
    for (const c of channels) {
      const s = cells[c.column.index], n = moticonNumber(s, rowStart + r + 1);
      c.values[r] = n;
      c.present[r] = s !== "" ? 1 : 0;
      c.finite[r] = Number.isFinite(n) ? 1 : 0;
    }
    if (!Number.isFinite(byIndex.get(0).values[r]))
      throw new MoticonError("format", rowStart + r + 1);
    for (const p of header.eventPairs)
      if (cells[p.labelColumn] !== "")
        events.push({
          rowIndex: rowStart + r,
          time: byIndex.get(0).values[r],
          group: p.group,
          label: cells[p.labelColumn],
          value: byIndex.get(p.valueColumn).values[r]
        });
  }
  return {
    header,
    rowStart,
    rows,
    times: byIndex.get(0).values,
    channels,
    events,
    rawRows: [...rawRows],
    done
  };
}
function decodeMoticonUdp(bytes, layout) {
  const header = moticonUdpHeader(layout);
  return decodeMoticonUdpBatch(bytes, header);
}
function decodeMoticonUdpBatch(bytes, header) {
  if (!(bytes instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer)
    throw new MoticonError("input");
  if (!bytes.length || bytes.length > 65507) throw new MoticonError("capacity");
  const raw = new Uint8Array(bytes);
  if (raw.some((c) => c > 127 || c === 0)) throw new MoticonError("format");
  const text = new TextDecoder().decode(raw), batch = moticonRows(header, [text], 0, false, true);
  return { ...batch, rawDatagram: raw };
}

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

// src/integrations/moticon/text.ts
async function openMoticonText(input, options) {
  const o = { ...options }, source = createSource(o.source), maxHeader = moticonBound(o.maxHeaderBytes ?? 65536, 32, 1048576), maxColumns = moticonBound(o.maxColumns ?? 512, 2, 4096), batchRows = moticonBound(o.batchRows ?? 128, 1, 1024), reader = textFileLines(input, o, MoticonError), close = reader.close, check = reader.check;
  let header, pending, row = 0, busy = false;
  try {
    const headers = [];
    let bytes = 0;
    while (true) {
      const s = await reader.next();
      if (s === void 0) throw new MoticonError("format", reader.line);
      if (!s.startsWith("#")) {
        if (s === "") continue;
        pending = s;
        break;
      }
      bytes += new TextEncoder().encode(s).length + 1;
      if (bytes > maxHeader) throw new MoticonError("capacity", reader.line);
      headers.push(s);
    }
    header = moticonTextHeader(
      headers,
      `moticon:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId])}`,
      maxColumns
    );
  } catch (e) {
    await close();
    throw e instanceof MoticonError ? e : new MoticonError("format", reader.line);
  }
  return Object.freeze({
    get closed() {
      return reader.closed;
    },
    metadata() {
      return header;
    },
    close,
    async read() {
      check();
      if (busy) throw new MoticonError("busy");
      busy = true;
      try {
        const lines = [];
        while (lines.length < batchRows) {
          const s = pending ?? await reader.next();
          pending = void 0;
          if (s === void 0) break;
          if (s === "") continue;
          if (s.startsWith("#")) throw new MoticonError("format", reader.line);
          lines.push(s);
        }
        while (pending === void 0) {
          const s = await reader.next();
          if (s === void 0) break;
          if (s === "") continue;
          pending = s;
          break;
        }
        const batch = moticonRows(header, lines, row, pending === void 0);
        row += lines.length;
        return { source, batch };
      } catch (e) {
        await close();
        throw e instanceof MoticonError ? e : new MoticonError("format", reader.line);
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
  const routes2 = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes2.set(key, Object.freeze({ ...value }));
  }
  if (!routes2.size) throw new TypeError("At least one pull route required");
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
    const s = current, route = routes2.get(metric);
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
  for (const metric of routes2.keys()) {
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

// src/integrations/moticon/device.ts
import { connectDatagramFeed } from "./datagrams.js";
function routes(mapping) {
  if (!mapping || typeof mapping !== "object" || !Object.keys(mapping).length || Object.entries(mapping).some(
    ([k, v]) => !moticonMetrics.includes(k) || v !== true
  ))
    throw new MoticonError("input");
  return Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c) => k === "profile" ? {
          source: profileSources.get(c),
          batch: {
            header: c.metadata(),
            rowStart: 0,
            rows: 0,
            times: new Float64Array(0),
            channels: [],
            events: [],
            rawRows: [],
            done: false
          }
        } : c.read(),
        select: (r) => {
          const b = r.batch;
          if (k === "profile") return b.header;
          if (k === "activity") return b;
          if (k === "events")
            return {
              data: {
                events: b.events.map((e) => ({
                  clock: { ...b.header.clock, value: e.time },
                  code: { system: `moticon/event/${e.group}`, value: e.label },
                  channel: e.group
                }))
              },
              raw: [r],
              done: b.done
            };
          return {
            times: b.times,
            clock: b.header.clock,
            channels: b.channels.filter((c) => c.column.kind === k),
            rowStart: b.rowStart,
            rows: b.rows,
            done: b.done
          };
        }
      }
    ])
  );
}
var profileSources = /* @__PURE__ */ new WeakMap();
function validate(c, mapping, source) {
  profileSources.set(c, source);
  const h = c.metadata();
  for (const k of Object.keys(mapping))
    if (!["activity", "events", "profile"].includes(k) && !h.columns.some((c2) => c2.kind === k))
      throw new MoticonError("input");
}
function moticonTextDevice(mapping, input) {
  const o = { ...input }, source = createSource(o.source), selected = { ...mapping };
  if (typeof o.open !== "function") throw new MoticonError("input");
  return pullDevice({
    id: "moticon:text",
    transport: source.transport,
    routes: routes(selected),
    connect: async (_input, signal) => openMoticonText(await o.open(signal), { ...o, source, signal }),
    validate: (c) => validate(c, selected, source),
    isDone: (r) => r.batch.done
  });
}
async function connectMoticonUdp(input) {
  const layout = structuredClone(input.layout), header = moticonUdpHeader(layout);
  const feed = await connectDatagramFeed(input, MoticonError, (d, c) => {
    const batch = decodeMoticonUdpBatch(d.bytes, header);
    return {
      packetCount: 1,
      batch: {
        source: c.source,
        batch: { ...batch, rowStart: c.index },
        receivedTimeMs: d.receivedTimeMs,
        receivedDatagramIndex: c.index,
        peer: d.peer ? Object.freeze({ ...d.peer }) : void 0
      }
    };
  });
  return Object.freeze({
    ...feed,
    get closed() {
      return feed.closed;
    },
    metadata: () => header
  });
}
function moticonUdpDevice(mapping, input) {
  const o = { ...input, layout: structuredClone(input.layout) }, source = createSource(o.source), selected = { ...mapping };
  moticonUdpHeader(o.layout);
  return pullDevice({
    id: "moticon:udp",
    transport: source.transport,
    routes: routes(selected),
    connect: (_input, signal) => connectMoticonUdp({ ...o, source, signal }),
    validate: (c) => validate(c, selected, source)
  });
}
export {
  MoticonError,
  connectMoticonUdp,
  decodeMoticonUdp,
  moticonMetrics,
  moticonTextDevice,
  moticonTextHeader,
  moticonUdpDevice,
  moticonUdpHeader,
  openMoticonText
};
