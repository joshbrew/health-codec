// src/integrations/emotiv/models.ts
var cortexStreams = ["eeg", "mot", "dev", "eq", "pow", "met", "com", "fac", "sys"];
var CortexError = class extends Error {
  constructor(code, native) {
    super(`Cortex ${code}`);
    this.code = code;
    this.native = native;
    this.name = "CortexError";
  }
  code;
  native;
};
var CortexWorkflowError = class extends Error {
  constructor(action) {
    super(`Cortex ${action} required`);
    this.action = action;
    this.name = "CortexWorkflowError";
  }
  action;
};

// src/integrations/emotiv/methods.ts
var cortexMethods = {
  "authorize": {
    "parameters": [
      "clientId",
      "clientSecret",
      "license",
      "debit"
    ],
    "required": [
      "clientId",
      "clientSecret"
    ]
  },
  "configMapping": {
    "parameters": [
      "cortexToken",
      "status",
      "uuid",
      "name",
      "mappings"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "configOptOut": {
    "parameters": [
      "cortexToken",
      "status",
      "newOptOut"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "controlDevice": {
    "parameters": [
      "command",
      "headset",
      "mappings",
      "connectionType",
      "flexConfigName"
    ],
    "required": [
      "command"
    ]
  },
  "createRecord": {
    "parameters": [
      "cortexToken",
      "session",
      "title",
      "description",
      "subjectName",
      "tags",
      "experimentId"
    ],
    "required": [
      "cortexToken",
      "session",
      "title"
    ]
  },
  "createSession": {
    "parameters": [
      "cortexToken",
      "status",
      "headset"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "createSubject": {
    "parameters": [
      "cortexToken",
      "subjectName",
      "dateOfBirth",
      "sex",
      "countryCode",
      "state",
      "city",
      "attributes"
    ],
    "required": [
      "cortexToken",
      "subjectName"
    ]
  },
  "deleteRecord": {
    "parameters": [
      "cortexToken",
      "records"
    ],
    "required": [
      "cortexToken",
      "records"
    ]
  },
  "deleteSubjects": {
    "parameters": [
      "cortexToken",
      "subjects"
    ],
    "required": [
      "cortexToken",
      "subjects"
    ]
  },
  "exportRecord": {
    "parameters": [
      "cortexToken",
      "recordIds",
      "folder",
      "streamTypes",
      "format",
      "version",
      "licenseIds",
      "includeDemographics",
      "includeSurvey",
      "includeMarkerExtraInfos",
      "includeDeprecatedPM"
    ],
    "required": [
      "cortexToken",
      "recordIds",
      "folder",
      "streamTypes",
      "format"
    ]
  },
  "facialExpressionSignatureType": {
    "parameters": [
      "cortexToken",
      "status",
      "profile",
      "session",
      "signature"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "facialExpressionThreshold": {
    "parameters": [
      "cortexToken",
      "status",
      "action",
      "profile",
      "session",
      "value"
    ],
    "required": [
      "cortexToken",
      "status",
      "action"
    ]
  },
  "generateNewToken": {
    "parameters": [
      "cortexToken",
      "clientId",
      "clientSecret"
    ],
    "required": [
      "cortexToken",
      "clientId",
      "clientSecret"
    ]
  },
  "getCortexInfo": {
    "parameters": [],
    "required": []
  },
  "getCurrentProfile": {
    "parameters": [
      "cortexToken",
      "headset"
    ],
    "required": [
      "cortexToken",
      "headset"
    ]
  },
  "getDemographicAttributes": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "getDetectionInfo": {
    "parameters": [
      "detection"
    ],
    "required": [
      "detection"
    ]
  },
  "getLicenseInfo": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "getRecordInfos": {
    "parameters": [
      "cortexToken",
      "recordIds"
    ],
    "required": [
      "cortexToken",
      "recordIds"
    ]
  },
  "getTrainedSignatureActions": {
    "parameters": [
      "cortexToken",
      "detection",
      "profile",
      "session"
    ],
    "required": [
      "cortexToken",
      "detection"
    ]
  },
  "getTrainingTime": {
    "parameters": [
      "cortexToken",
      "detection",
      "session"
    ],
    "required": [
      "cortexToken",
      "detection",
      "session"
    ]
  },
  "getUserInformation": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "getUserLogin": {
    "parameters": [],
    "required": []
  },
  "hasAccessRight": {
    "parameters": [
      "clientId",
      "clientSecret"
    ],
    "required": [
      "clientId",
      "clientSecret"
    ]
  },
  "injectMarker": {
    "parameters": [
      "cortexToken",
      "session",
      "time",
      "value",
      "label",
      "port",
      "extras"
    ],
    "required": [
      "cortexToken",
      "session",
      "time",
      "value",
      "label"
    ]
  },
  "loadGuestProfile": {
    "parameters": [
      "cortexToken",
      "headset"
    ],
    "required": [
      "cortexToken",
      "headset"
    ]
  },
  "mentalCommandActionSensitivity": {
    "parameters": [
      "cortexToken",
      "status",
      "profile",
      "session",
      "values"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "mentalCommandActiveAction": {
    "parameters": [
      "cortexToken",
      "status",
      "profile",
      "session",
      "actions"
    ],
    "required": [
      "cortexToken",
      "status"
    ]
  },
  "mentalCommandBrainMap": {
    "parameters": [
      "cortexToken",
      "profile",
      "session"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "mentalCommandGetSkillRating": {
    "parameters": [
      "cortexToken",
      "profile",
      "session",
      "action"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "mentalCommandTrainingThreshold": {
    "parameters": [
      "cortexToken",
      "profile",
      "session"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "queryHeadsets": {
    "parameters": [
      "id",
      "includeFlexMappings"
    ],
    "required": []
  },
  "queryProfile": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "queryRecords": {
    "parameters": [
      "cortexToken",
      "query",
      "orderBy",
      "limit",
      "offset",
      "includeMarkers",
      "includeSyncStatusInfo"
    ],
    "required": [
      "cortexToken",
      "query",
      "orderBy"
    ]
  },
  "querySessions": {
    "parameters": [
      "cortexToken"
    ],
    "required": [
      "cortexToken"
    ]
  },
  "querySubjects": {
    "parameters": [
      "cortexToken",
      "query",
      "orderBy",
      "limit",
      "offset"
    ],
    "required": [
      "cortexToken",
      "query",
      "orderBy"
    ]
  },
  "requestAccess": {
    "parameters": [
      "clientId",
      "clientSecret"
    ],
    "required": [
      "clientId",
      "clientSecret"
    ]
  },
  "requestToDownloadRecordData": {
    "parameters": [
      "cortexToken",
      "recordIds"
    ],
    "required": [
      "cortexToken",
      "recordIds"
    ]
  },
  "setupProfile": {
    "parameters": [
      "cortexToken",
      "status",
      "profile",
      "headset",
      "newProfileName"
    ],
    "required": [
      "cortexToken",
      "status",
      "profile"
    ]
  },
  "stopRecord": {
    "parameters": [
      "cortexToken",
      "session"
    ],
    "required": [
      "cortexToken",
      "session"
    ]
  },
  "subscribe": {
    "parameters": [
      "cortexToken",
      "session",
      "streams"
    ],
    "required": [
      "cortexToken",
      "session",
      "streams"
    ]
  },
  "syncWithHeadsetClock": {
    "parameters": [
      "headset",
      "monotonicTime",
      "systemTime"
    ],
    "required": [
      "headset",
      "monotonicTime",
      "systemTime"
    ]
  },
  "training": {
    "parameters": [
      "cortexToken",
      "session",
      "detection",
      "status",
      "action"
    ],
    "required": [
      "cortexToken",
      "session",
      "detection",
      "status",
      "action"
    ]
  },
  "unsubscribe": {
    "parameters": [
      "cortexToken",
      "session",
      "streams"
    ],
    "required": [
      "cortexToken",
      "session",
      "streams"
    ]
  },
  "updateHeadset": {
    "parameters": [
      "cortexToken",
      "headset",
      "setting"
    ],
    "required": [
      "cortexToken",
      "headset",
      "setting"
    ]
  },
  "updateHeadsetCustomInfo": {
    "parameters": [
      "cortexToken",
      "headsetId",
      "headbandPosition"
    ],
    "required": [
      "cortexToken",
      "headsetId",
      "headbandPosition"
    ]
  },
  "updateMarker": {
    "parameters": [
      "cortexToken",
      "session",
      "markerId",
      "time",
      "extras"
    ],
    "required": [
      "cortexToken",
      "session",
      "markerId",
      "time"
    ]
  },
  "updateRecord": {
    "parameters": [
      "cortexToken",
      "record",
      "title",
      "description",
      "tags"
    ],
    "required": [
      "cortexToken",
      "record"
    ]
  },
  "updateSession": {
    "parameters": [
      "cortexToken",
      "session",
      "status"
    ],
    "required": [
      "cortexToken",
      "session",
      "status"
    ]
  },
  "updateSubject": {
    "parameters": [
      "cortexToken",
      "subjectName",
      "dateOfBirth",
      "sex",
      "countryCode",
      "state",
      "city",
      "attributes"
    ],
    "required": [
      "cortexToken",
      "subjectName"
    ]
  }
};

// src/integrations/emotiv/rpc.ts
var cortexInteger = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new CortexError("input");
  return n;
};
function cortexEndpoint(input = "wss://localhost:6868", allowRemote = false) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new CortexError("input");
  }
  if (url.protocol !== "wss:" || url.username || url.password || url.search || url.hash || url.pathname !== "/" || !allowRemote && !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) throw new CortexError("input");
  return url.href;
}
function validateCortexJson(value, maxNodes = 65536) {
  let nodes = 0;
  const seen = /* @__PURE__ */ new Set();
  const visit = (v, depth) => {
    if (++nodes > maxNodes || depth > 24) throw new CortexError("capacity");
    if (v === null || typeof v === "boolean") return;
    if (typeof v === "string") {
      if (v.length > 1048576) throw new CortexError("capacity");
      return;
    }
    if (typeof v === "number") {
      if (!Number.isFinite(v) || Number.isInteger(v) && !Number.isSafeInteger(v)) throw new CortexError("format");
      return;
    }
    if (typeof v !== "object" || !v || seen.has(v)) throw new CortexError("format");
    seen.add(v);
    if (Array.isArray(v)) {
      if (v.length > 16384) throw new CortexError("capacity");
      const descriptors = Object.getOwnPropertyDescriptors(v);
      for (let i = 0; i < v.length; i++) {
        const d = descriptors[String(i)];
        if (!d || !("value" in d)) throw new CortexError("format");
        visit(d.value, depth + 1);
      }
    } else {
      if (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) throw new CortexError("format");
      const descriptors = Object.getOwnPropertyDescriptors(v);
      if (Object.keys(descriptors).length > 4096) throw new CortexError("capacity");
      for (const [key, d] of Object.entries(descriptors)) {
        if (["__proto__", "prototype", "constructor"].includes(key) || !("value" in d)) throw new CortexError("format");
        if (d.value !== void 0) visit(d.value, depth + 1);
      }
    }
    seen.delete(v);
  };
  visit(value, 0);
}
var cortexTextBytes = (text) => new TextEncoder().encode(text).byteLength;
var used = /* @__PURE__ */ new WeakSet();
async function connectCortexRpc(input = {}) {
  const options = { ...input }, endpoint = cortexEndpoint(options.url, options.allowRemote), timeout = cortexInteger(options.timeoutMs ?? 1e4, 1, 3e5), closeTimeout = cortexInteger(options.closeTimeoutMs ?? 2e3, 1, 1e4), maxPending = cortexInteger(options.maxPendingRequests ?? 8, 1, 64), maxMessage = cortexInteger(options.maxMessageBytes ?? 1048576, 1024, 16777216), maxOutbound = cortexInteger(options.maxOutboundBytes ?? 1048576, 1024, 16777216);
  const pending = /* @__PURE__ */ new Map();
  let socket, closed = false, closing, sequence = 0;
  let rejectOpening = () => {
  };
  const fail = (e) => {
    if (closed) return;
    const error2 = e instanceof CortexError ? e : new CortexError("transport");
    rejectOpening(error2);
    for (const p of [...pending.values()]) p.finish(error2);
    void close().catch(() => {
    });
    try {
      options.onError?.(error2);
    } catch {
    }
  };
  const error = () => fail(new CortexError("transport")), ended = () => fail(new CortexError("closed")), aborted = () => fail(new CortexError("aborted"));
  const message = (event) => {
    if (closed) return;
    try {
      const text = event.data;
      if (typeof text !== "string" || text.length > maxMessage || cortexTextBytes(text) > maxMessage) throw new CortexError("capacity");
      const value = JSON.parse(text);
      validateCortexJson(value);
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new CortexError("format");
      const obj = value;
      if (Object.hasOwn(obj, "id")) {
        if (obj.jsonrpc !== "2.0" || typeof obj.id !== "string") throw new CortexError("format");
        const request = pending.get(obj.id);
        if (!request) return;
        if (Object.hasOwn(obj, "error")) {
          const native = obj.error;
          if (Object.hasOwn(obj, "result") || !native || typeof native !== "object" || Array.isArray(native) || typeof native.code !== "number" || typeof native.message !== "string") throw new CortexError("format");
          request.finish(new CortexError("rpc", native));
        } else {
          if (!Object.hasOwn(obj, "result")) throw new CortexError("format");
          request.finish(void 0, { result: obj.result, raw: obj, text });
        }
      } else options.onMessage?.(obj, text);
    } catch (e) {
      fail(e instanceof CortexError ? e : new CortexError("format"));
    }
  };
  function close() {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    for (const p of [...pending.values()]) p.finish(new CortexError("closed"));
    rejectOpening(new CortexError("closed"));
    if (!socket) {
      closing = Promise.resolve({ forced: false, socketClosed: false });
      return closing;
    }
    const current = socket;
    current.removeEventListener("message", message);
    current.removeEventListener("error", error);
    current.removeEventListener("close", ended);
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        current.removeEventListener("close", onClose);
        resolve({ forced, socketClosed: current.readyState === 3 });
      }, onClose = () => finish(false), timer = setTimeout(() => {
        try {
          current.terminate?.();
        } catch {
        }
        finish(true);
      }, closeTimeout);
      current.addEventListener("close", onClose);
      try {
        if (current.readyState === 3) finish(false);
        else current.close(1e3);
      } catch {
        finish(true);
      }
    });
    return closing;
  }
  try {
    if (options.signal?.aborted) throw new CortexError("aborted");
    options.signal?.addEventListener("abort", aborted, { once: true });
    const opening = Promise.resolve().then(() => options.createSocket ? options.createSocket(endpoint) : new WebSocket(endpoint)).then((candidate) => {
      if (!candidate || used.has(candidate) || ![0, 1].includes(candidate.readyState) || typeof candidate.send !== "function" || typeof candidate.close !== "function") throw new CortexError("ownership");
      used.add(candidate);
      if (closed) {
        try {
          candidate.close(1e3);
        } catch {
        }
        throw new CortexError("closed");
      }
      socket = candidate;
      candidate.addEventListener("message", message);
      candidate.addEventListener("error", error);
      candidate.addEventListener("close", ended);
      return candidate;
    });
    await new Promise((resolve, reject) => {
      let current;
      const opened = () => {
        cleanup();
        resolve();
      }, cleanup = () => {
        clearTimeout(timer);
        current?.removeEventListener("open", opened);
      }, timer = setTimeout(() => {
        cleanup();
        reject(new CortexError("deadline"));
      }, timeout);
      rejectOpening = (e) => {
        cleanup();
        reject(e);
      };
      opening.then((s) => {
        current = s;
        if (closed) {
          rejectOpening(new CortexError("closed"));
          return;
        }
        if (s.readyState === 1) opened();
        else s.addEventListener("open", opened);
      }, (e) => {
        cleanup();
        reject(e);
      });
    });
    return Object.freeze({
      endpoint,
      get closed() {
        return closed;
      },
      close,
      stats: () => ({ pendingRequests: pending.size, requests: sequence }),
      async call(method, params, callOptions = {}) {
        if (closed || socket.readyState !== 1) throw new CortexError("closed");
        if (callOptions.signal?.aborted) throw new CortexError("aborted");
        if (!Object.hasOwn(cortexMethods, method)) throw new CortexError("unsupported");
        if (pending.size >= maxPending) throw new CortexError("busy");
        validateCortexJson(params);
        if (!params || typeof params !== "object" || Array.isArray(params)) throw new CortexError("input");
        const spec = cortexMethods[method];
        for (const name of spec.required) if (!Object.hasOwn(params, name) || params[name] === void 0) throw new CortexError("input");
        const ms = cortexInteger(callOptions.timeoutMs ?? timeout, 1, 3e5);
        if (!Number.isSafeInteger(sequence + 1)) throw new CortexError("capacity");
        const id = `health-codec:${++sequence}`, text = JSON.stringify({ jsonrpc: "2.0", id, method, ...Object.keys(params).length ? { params } : {} }), bytes = cortexTextBytes(text);
        if (bytes > maxMessage || socket.bufferedAmount + bytes > maxOutbound) throw new CortexError("capacity");
        return new Promise((resolve, reject) => {
          let done = false;
          const abort = () => fail(new CortexError("aborted")), timer = setTimeout(() => fail(new CortexError("deadline")), ms), finish = (error2, value) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            callOptions.signal?.removeEventListener("abort", abort);
            pending.delete(id);
            error2 ? reject(error2) : resolve(value);
          };
          pending.set(id, { finish });
          callOptions.signal?.addEventListener("abort", abort, { once: true });
          try {
            socket.send(text);
          } catch {
            fail(new CortexError("transport"));
          }
        });
      }
    });
  } catch (e) {
    await close();
    throw e instanceof CortexError ? e : new CortexError("transport");
  }
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/emotiv/streams.ts
function validateCortexColumns(columns, depth = 0) {
  if (depth > 6 || !Array.isArray(columns) || columns.length > 512) throw new CortexError("format");
  const labels = /* @__PURE__ */ new Set();
  for (const column of columns) {
    if (typeof column === "string") {
      if (!column || column.length > 256 || labels.has(column) || ["__proto__", "constructor", "prototype"].includes(column)) throw new CortexError("format");
      labels.add(column);
    } else validateCortexColumns(column, depth + 1);
  }
}
function validateCortexDescriptor(value, sessionId) {
  const d = value;
  if (!d || typeof d !== "object" || !cortexStreams.includes(d.streamName) || d.sid !== sessionId) throw new CortexError("identity");
  validateCortexColumns(d.cols);
}
function validateCortexSample(value, descriptor) {
  const row = value;
  if (!row || typeof row !== "object" || row.sid !== descriptor.sid || typeof row.time !== "number" || !Number.isFinite(row.time)) throw new CortexError("identity");
  const data = row[descriptor.streamName];
  if (!Array.isArray(data) || data.length > 4096) throw new CortexError("format");
  if (descriptor.streamName === "sys") return;
  const visit = (cols, values) => {
    if (cols.length !== values.length) throw new CortexError("format");
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i], v = values[i];
      if (Array.isArray(c)) {
        if (!Array.isArray(v)) throw new CortexError("format");
        visit(c, v);
      } else if (c === "MARKERS") {
        if (!Array.isArray(v) || v.some((m) => !m || typeof m !== "object" || Array.isArray(m) || typeof m.label !== "string" || !["number", "string"].includes(typeof m.value) || m.isStop !== void 0 && typeof m.isStop !== "boolean")) throw new CortexError("format");
      } else {
        const kind = descriptor.streamName, label = c, numeric = typeof v === "number" && Number.isFinite(v), allowed = kind === "met" ? label.endsWith(".isActive") ? typeof v === "boolean" : numeric || v === null : ["com", "fac"].includes(kind) ? ["act", "eyeAct", "uAct", "lAct"].includes(label) ? typeof v === "string" : numeric : numeric;
        if (!allowed) throw new CortexError("format");
      }
    }
  };
  visit(descriptor.cols, data);
}
function cortexSampleView(sample, descriptor) {
  validateCortexSample(sample, descriptor);
  if (descriptor.streamName === "sys") throw new CortexError("unsupported");
  const values = sample[descriptor.streamName], out = /* @__PURE__ */ Object.create(null);
  const assign = (cols, data, target) => {
    for (let i = 0; i < cols.length; i++) {
      const label = cols[i];
      if (typeof label === "string") target[label] = data[i];
      else {
        const nested = /* @__PURE__ */ Object.create(null);
        assign(label, data[i], nested);
        target[`group:${i}`] = nested;
      }
    }
  };
  assign(descriptor.cols, values, out);
  return Object.freeze(out);
}
function cortexBatchToSignalBlock(batch, options) {
  if (!["eeg", "mot"].includes(batch.kind) || !batch.samples.length || !batch.sampleRateHz || !Number.isFinite(batch.sampleRateHz) || batch.sampleRateHz <= 0 || !options.channels.length || new Set(options.channels).size !== options.channels.length || typeof options.unit !== "string" || !options.unit.trim()) throw new CortexError("input");
  const tolerance = options.timingToleranceMs ?? 1.01;
  if (!Number.isFinite(tolerance) || tolerance < 0 || tolerance > 1e3) throw new CortexError("input");
  const cols = batch.descriptor.cols, indexes = options.channels.map((name) => {
    const i = cols.indexOf(name);
    if (i < 0 || ["COUNTER", "COUNTER_MEMS", "INTERPOLATED", "INTERPOLATED_MEMS", "RAW_CQ", "MARKER_HARDWARE", "MARKERS"].includes(name)) throw new CortexError("input");
    return i;
  }), interpolation = cols.indexOf(batch.kind === "eeg" ? "INTERPOLATED" : "INTERPOLATED_MEMS");
  const first = batch.samples[0].time, channels = indexes.map((index, i) => ({ key: options.channels[i], unit: options.unit, values: new Float64Array(batch.samples.length) }));
  for (let n = 0; n < batch.samples.length; n++) {
    const sample = batch.samples[n];
    validateCortexSample(sample, batch.descriptor);
    const data = sample[batch.kind];
    if (Math.abs((sample.time - first) * 1e3 - n * 1e3 / batch.sampleRateHz) > tolerance) throw new CortexError("clock");
    if (!options.allowInterpolated && interpolation >= 0 && data[interpolation] !== 0) throw new CortexError("clock");
    for (let c = 0; c < indexes.length; c++) {
      const v = data[indexes[c]];
      if (typeof v !== "number" || !Number.isFinite(v)) throw new CortexError("format");
      channels[c].values[n] = v;
    }
  }
  return { source: createSource(batch.source), streamId: `cortex:${batch.kind}`, sequence: batch.sequence, sampleRateHz: batch.sampleRateHz, startTimeMs: first * 1e3, clockId: `cortex:${batch.sessionId}:utc`, channels };
}
function cortexSampleRate(headset, kind) {
  const n = kind === "eeg" ? headset.settings.eegRate : kind === "mot" ? headset.settings.memsRate : void 0;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : void 0;
}

// src/integrations/emotiv/client.ts
var cortexLifecycleMethods = ["authorize", "generateNewToken", "requestAccess", "hasAccessRight", "createSession", "updateSession", "subscribe", "unsubscribe"];
var CortexSubscriptionError = class extends CortexError {
  constructor(response) {
    super("subscription");
    this.response = response;
  }
  response;
};
var string = (s) => {
  if (typeof s !== "string" || !s.trim() || s.length > 4096) throw new CortexError("input");
  return s;
};
var snapshot = (value) => {
  const copy = JSON.parse(JSON.stringify(value));
  const freeze = (v) => {
    if (v && typeof v === "object") {
      for (const child of Object.values(v)) freeze(child);
      Object.freeze(v);
    }
  };
  freeze(copy);
  return copy;
};
function checkSession(s, user, headsetId, appId) {
  if (!s || typeof s !== "object" || typeof s.id !== "string" || !s.id || s.owner !== user || s.headset?.id !== headsetId || appId && s.appId !== appId || !["opened", "activated", "closed"].includes(s.status) || !Array.isArray(s.streams)) throw new CortexError("identity");
}
async function connectCortex(input) {
  const options = { ...input }, source = createSource(options.source), headsetId = string(options.headsetId), user = string(options.expectedUser), appId = options.expectedApplicationId;
  if (typeof options.onBatch !== "function" || !["open", "active"].includes(options.sessionStatus ?? "open")) throw new CortexError("input");
  const timeout = cortexInteger(options.timeoutMs ?? 1e4, 1, 3e5), setupMs = cortexInteger(options.setupTimeoutMs ?? 3e4, 1, 3e5), maxPending = cortexInteger(options.maxBufferedBatches ?? 4, 1, 64), maxBytes = cortexInteger(options.maxBufferedBytes ?? 1048576, 1024, 67108864), sizes = { eeg: cortexInteger(options.batchSamples?.eeg ?? 32, 1, 2048), mot: cortexInteger(options.batchSamples?.mot ?? 16, 1, 2048) };
  let rpc, session, headset, credentials, token = "", closed = false, closing, closingStarted = false, busy = false, terminal, received = 0, retained = 0, pendingCount = 0, tail = Promise.resolve();
  const entries = /* @__PURE__ */ new Map(), wanted = /* @__PURE__ */ new Set(), early = [], cancels = /* @__PURE__ */ new Set();
  let earlyBytes = 0;
  const life = new AbortController();
  const check = () => {
    if (closed || closingStarted) throw terminal ?? new CortexError("closed");
    if (options.signal?.aborted) throw new CortexError("aborted");
  };
  function bound2(promise, ms = timeout) {
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (e, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        e ? reject(e) : resolve(value);
      }, cancel = (e) => finish(e), timer = setTimeout(() => finish(new CortexError("deadline")), ms);
      cancels.add(cancel);
      promise.then((v) => finish(void 0, v), (e) => finish(e));
    });
  }
  const invoke = (m, p, ms) => rpc.call(m, p, ms ? { timeoutMs: ms } : void 0);
  function fail(e) {
    if (closed || closingStarted) return;
    terminal = e instanceof CortexError ? e : new CortexError("transport");
    void close(true).catch(() => {
    });
    try {
      options.onError?.(terminal);
    } catch {
    }
  }
  const counts = () => [...entries.values()].reduce((sum, e) => sum + e.samples.length, 0) + early.length;
  function release(entry, d) {
    if (d.released) return;
    d.released = true;
    retained -= d.bytes;
    pendingCount--;
    entry.pending.delete(d);
  }
  function batch(kind, entry) {
    const result = { kind, source, sessionId: session.id, sequence: entry.sequence++, descriptor: entry.descriptor, samples: entry.samples, frames: entry.frames, receivedTimeMs: entry.receivedTimeMs, sampleRateHz: cortexSampleRate(headset, kind), clock: "cortex-utc-seconds", lossDetection: "native-counter-interpolation-and-quality-only" };
    entry.samples = [];
    entry.frames = [];
    return result;
  }
  function deliver(kind, entry) {
    if (pendingCount >= maxPending) throw new CortexError("capacity");
    const value = batch(kind, entry), d = { batch: value, bytes: entry.bytes, started: false, released: false }, generation = entry.generation;
    entry.bytes = 0;
    pendingCount++;
    entry.pending.add(d);
    tail = tail.then(async () => {
      if (closed || closingStarted || entry.generation !== generation || entries.get(kind) !== entry) return;
      d.started = true;
      await bound2(Promise.resolve().then(() => options.onBatch(value)));
    }).catch(fail).finally(() => release(entry, d));
  }
  function collect(kind, sample, text, bytes, receipt = Date.now()) {
    const entry = entries.get(kind);
    if (!entry) return;
    validateCortexSample(sample, entry.snapshot);
    if (retained + bytes > maxBytes) throw new CortexError("capacity");
    retained += bytes;
    entry.samples.push(sample);
    entry.frames.push(text);
    entry.bytes += bytes;
    entry.receivedTimeMs = receipt;
    if (entry.samples.length > 2048) throw new CortexError("capacity");
    const target = kind === "eeg" ? sizes.eeg : kind === "mot" ? sizes.mot : 1;
    if (!entry.stopping && entry.samples.length >= target) deliver(kind, entry);
  }
  function notice(obj, text) {
    if (closed || closingStarted) return;
    try {
      if (obj.warning) {
        const warning = obj.warning;
        if (typeof warning.code !== "number" || !Object.hasOwn(warning, "message")) throw new CortexError("format");
        try {
          options.onWarning?.(warning, obj);
        } catch {
          throw new CortexError("transport");
        }
        const msg = warning.message, ownSession = msg && typeof msg === "object" && !Array.isArray(msg) && msg.sessionId === session?.id;
        if (session && ([2, 3, 10].includes(warning.code) || [0, 1].includes(warning.code) && ownSession || [110, 112].includes(warning.code) && entries.size)) throw new CortexError("identity");
        return;
      }
      const kinds = cortexStreams.filter((k) => Object.hasOwn(obj, k));
      if (!kinds.length) return;
      if (kinds.length !== 1) throw new CortexError("format");
      const kind = kinds[0];
      if (!session || obj.sid !== session.id) return;
      if (!entries.has(kind) && !wanted.has(kind)) return;
      const bytes = cortexTextBytes(text) + 512;
      received++;
      if (wanted.has(kind) && !entries.has(kind)) {
        if (early.length >= 2048 || retained + bytes > maxBytes) throw new CortexError("capacity");
        retained += bytes;
        earlyBytes += bytes;
        early.push({ kind, sample: obj, text, bytes, receipt: Date.now() });
      } else collect(kind, obj, text, bytes);
    } catch (e) {
      fail(e);
    }
  }
  async function owner() {
    const r = await invoke("getUserLogin", {});
    check();
    if (!Array.isArray(r.result) || r.result.length !== 1) throw new CortexWorkflowError("login");
    const u = r.result[0];
    if (u.username !== user || typeof u.currentOSUId !== "string" || u.currentOSUId !== u.loggedInOSUId) throw new CortexError("identity");
  }
  async function guard() {
    await owner();
    const r = await invoke("querySessions", { cortexToken: token });
    check();
    if (!Array.isArray(r.result)) throw new CortexError("format");
    const matches = r.result.filter((s) => s.id === session.id);
    if (matches.length !== 1) throw new CortexError("identity");
    const current = matches[0];
    checkSession(current, user, headsetId, appId);
    if (current.status === "closed" || current.headset.status !== "connected" || JSON.stringify(current.headset.sensors) !== JSON.stringify(headset.sensors) || current.headset.settings?.eegRate !== headset.settings.eegRate || current.headset.settings?.memsRate !== headset.settings.memsRate) throw new CortexError("identity");
  }
  async function operation(action) {
    check();
    if (busy) throw new CortexError("busy");
    busy = true;
    try {
      return await action();
    } catch (e) {
      if (e instanceof CortexError && ["identity", "format", "deadline", "transport", "aborted"].includes(e.code)) fail(e);
      throw e;
    } finally {
      busy = false;
    }
  }
  function validateNames(streams) {
    if (!Array.isArray(streams) || !streams.length || streams.length > 9 || new Set(streams).size !== streams.length || streams.some((s) => !cortexStreams.includes(s))) throw new CortexError("input");
  }
  function checkReply(result, names, descriptors = false) {
    if (!result || !Array.isArray(result.success) || !Array.isArray(result.failure)) throw new CortexError("format");
    const all = [...result.success, ...result.failure].map((v) => v.streamName);
    if (all.length !== names.length || new Set(all).size !== all.length || all.some((v) => !names.includes(v))) throw new CortexError("identity");
    for (const f of result.failure) if (typeof f.code !== "number" || typeof f.message !== "string") throw new CortexError("format");
    if (descriptors) for (const d of result.success) validateCortexDescriptor(d, session.id);
  }
  function takeTail(names) {
    const partial = [];
    for (const kind of names) {
      const entry = entries.get(kind);
      if (!entry) continue;
      entry.generation++;
      for (const d of [...entry.pending]) if (!d.started) {
        partial.push(d.batch);
        release(entry, d);
      }
      if (entry.samples.length) {
        partial.push(batch(kind, entry));
        retained -= entry.bytes;
        entry.bytes = 0;
      }
      entries.delete(kind);
    }
    return partial;
  }
  async function unsubscribe(names, ms) {
    for (const kind of names) {
      const entry = entries.get(kind);
      if (!entry) throw new CortexError("input");
      entry.stopping = true;
      entry.generation++;
    }
    const response = await invoke("unsubscribe", { cortexToken: token, session: session.id, streams: names }, ms);
    checkReply(response.result, names);
    if (response.result.failure.length) throw new CortexSubscriptionError(response);
    return { response, partialBatches: takeTail(names) };
  }
  async function close(force = false) {
    if (closing) return closing;
    closingStarted = true;
    options.signal?.removeEventListener("abort", aborted);
    const reason = terminal ?? new CortexError(options.signal?.aborted ? "aborted" : "closed");
    for (const cancel of [...cancels]) cancel(reason);
    closing = (async () => {
      let forced = force || busy, sessionCloseAcknowledged = false, partialSamples = counts();
      if (rpc && !rpc.closed && session) {
        try {
          if (!busy && entries.size) await unsubscribe([...entries.keys()], Math.min(timeout, 2e3));
          const reply = await invoke("updateSession", { cortexToken: token, session: session.id, status: "close" }, Math.min(timeout, 2e3));
          checkSession(reply.result, user, headsetId, appId);
          if (reply.result.id !== session.id || reply.result.status !== "closed") throw new CortexError("identity");
          sessionCloseAcknowledged = true;
        } catch {
          forced = true;
        }
      } else if (session) forced = true;
      closed = true;
      takeTail([...entries.keys()]);
      early.length = 0;
      retained -= earlyBytes;
      earlyBytes = 0;
      wanted.clear();
      let socketClosed = false;
      if (rpc) {
        try {
          const report = await rpc.close();
          forced ||= report.forced;
          socketClosed = report.socketClosed;
        } catch {
          forced = true;
        }
      }
      life.abort();
      token = "";
      for (const cancel of [...cancels]) cancel(reason);
      return { forced, sessionCloseAcknowledged, socketClosed, partialSamples };
    })();
    return closing;
  }
  const aborted = () => fail(new CortexError("aborted"));
  options.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await bound2((async () => {
      check();
      rpc = await connectCortexRpc({ ...options, signal: life.signal, onMessage: notice, onError: fail });
      check();
      credentials = await bound2(Promise.resolve(typeof options.credentials === "function" ? options.credentials() : options.credentials));
      check();
      if (!credentials) throw new CortexError("input");
      credentials = { ...credentials };
      string(credentials.clientId);
      string(credentials.clientSecret);
      if (credentials.debit !== void 0) cortexInteger(credentials.debit, 0, Number.MAX_SAFE_INTEGER);
      await owner();
      const access = await invoke("requestAccess", { clientId: credentials.clientId, clientSecret: credentials.clientSecret });
      check();
      if (typeof access.result?.accessGranted !== "boolean") throw new CortexError("format");
      if (!access.result.accessGranted) throw new CortexWorkflowError("approval");
      if (options.initialToken) token = string(options.initialToken);
      else {
        const auth = await invoke("authorize", credentials);
        check();
        token = string(auth.result?.cortexToken);
        if (auth.result.warning?.code === 6) throw new CortexWorkflowError("eula");
        await bound2(Promise.resolve(options.onToken?.(token)));
        check();
      }
      const me = await invoke("getUserInformation", { cortexToken: token });
      check();
      if (me.result?.username !== user) throw new CortexError("identity");
      if (me.result.licenseAgreement?.accepted === false) throw new CortexWorkflowError("eula");
      const select = async () => {
        const response = await invoke("queryHeadsets", { id: headsetId });
        check();
        if (!Array.isArray(response.result)) throw new CortexError("format");
        const found = response.result.filter((h) => h.id === headsetId);
        if (found.length !== 1) throw new CortexWorkflowError("headset");
        return found[0];
      };
      let chosen = await select();
      if (chosen.status !== "connected" && options.connectHeadset) {
        await invoke("controlDevice", { command: "connect", headset: headsetId });
        check();
        const end = Date.now() + timeout;
        while (chosen.status !== "connected") {
          if (Date.now() >= end) throw new CortexError("deadline");
          await bound2(new Promise((r) => setTimeout(r, 500)));
          check();
          chosen = await select();
        }
      }
      if (chosen.status !== "connected" || chosen.connectedBy === "usb cable") throw new CortexWorkflowError("headset");
      const created = await invoke("createSession", { cortexToken: token, headset: headsetId, status: options.sessionStatus ?? "open" });
      check();
      checkSession(created.result, user, headsetId, appId);
      session = snapshot(created.result);
      if (session.status === "closed" || session.headset.status !== "connected" || !Array.isArray(session.headset.sensors) || !session.headset.settings) throw new CortexError("format");
      headset = snapshot(session.headset);
    })(), setupMs);
    check();
    return Object.freeze({
      rpc,
      get session() {
        return session;
      },
      get headset() {
        return headset;
      },
      get closed() {
        return closed || closingStarted;
      },
      close: () => close(),
      subscribe: (names) => operation(async () => {
        validateNames(names);
        if (names.some((n) => entries.has(n))) throw new CortexError("busy");
        await guard();
        if (names.includes("eeg") && session.status !== "activated") throw new CortexWorkflowError("license");
        for (const n of names) wanted.add(n);
        try {
          const response = await invoke("subscribe", { cortexToken: token, session: session.id, streams: names });
          check();
          checkReply(response.result, names, true);
          if (response.result.failure.length) {
            const successes = response.result.success.map((d) => d.streamName);
            if (successes.length) {
              try {
                const undone = await invoke("unsubscribe", { cortexToken: token, session: session.id, streams: successes });
                checkReply(undone.result, successes);
                if (undone.result.failure.length) throw new CortexError("subscription");
              } catch (e) {
                fail(e);
                throw e;
              }
            }
            throw new CortexSubscriptionError(response);
          }
          for (const descriptor of response.result.success) entries.set(descriptor.streamName, { descriptor, snapshot: snapshot(descriptor), samples: [], frames: [], bytes: 0, sequence: 0, generation: 0, stopping: false, receivedTimeMs: 0, pending: /* @__PURE__ */ new Set() });
          const queued = early.splice(0);
          for (const row of queued) {
            retained -= row.bytes;
            earlyBytes -= row.bytes;
            collect(row.kind, row.sample, row.text, row.bytes, row.receipt);
          }
          return response;
        } catch (e) {
          retained -= earlyBytes;
          earlyBytes = 0;
          early.length = 0;
          throw e;
        } finally {
          for (const n of names) wanted.delete(n);
        }
      }),
      unsubscribe: (names) => operation(async () => {
        const selected = names ?? [...entries.keys()];
        if (!selected.length) return void 0;
        validateNames(selected);
        try {
          return await unsubscribe(selected);
        } catch (e) {
          fail(e);
          throw e;
        }
      }),
      call: (method, params) => operation(async () => {
        if (cortexLifecycleMethods.includes(method) || !Object.hasOwn(cortexMethods, method)) throw new CortexError("unsupported");
        await guard();
        if (entries.size && ["updateHeadset", "updateHeadsetCustomInfo", "controlDevice", "syncWithHeadsetClock"].includes(method)) throw new CortexError("busy");
        const values = { ...params }, spec = cortexMethods[method];
        const scoped = { cortexToken: token, session: session.id, headset: headsetId, headsetId, clientId: credentials.clientId, clientSecret: credentials.clientSecret };
        for (const [key, value] of Object.entries(scoped)) {
          if (Object.hasOwn(values, key) && values[key] !== value) throw new CortexError("identity");
          if (spec.parameters.includes(key)) {
            if (key === "session" && !spec.required.includes(key) && values.profile !== void 0) continue;
            if (key === "headset" && method === "controlDevice" && values.command === "refresh") continue;
            if (key === "headset" && method === "setupProfile" && !["load", "unload", "save"].includes(values.status)) continue;
            values[key] = value;
          }
        }
        if (method === "queryHeadsets") {
          if (values.id !== void 0 && values.id !== headsetId) throw new CortexError("identity");
          values.id = headsetId;
        }
        return invoke(method, values);
      }),
      activate: () => operation(async () => {
        await guard();
        const result = await invoke("updateSession", { cortexToken: token, session: session.id, status: "active" });
        checkSession(result.result, user, headsetId, appId);
        if (result.result.id !== session.id || result.result.status !== "activated") throw new CortexError("identity");
        session = snapshot(result.result);
        return result;
      }),
      refreshToken: () => operation(async () => {
        if (entries.size) throw new CortexError("busy");
        await owner();
        const result = await invoke("generateNewToken", { cortexToken: token, clientId: credentials.clientId, clientSecret: credentials.clientSecret });
        check();
        const renewed = string(result.result?.cortexToken);
        try {
          await bound2(Promise.resolve(options.onToken?.(renewed)));
        } catch {
          const error = new CortexError("transport");
          fail(error);
          throw error;
        }
        check();
        token = renewed;
        await guard();
      }),
      stats: () => ({ receivedSamples: received, pendingBatches: pendingCount, retainedBytes: retained, partialSamples: counts() })
    });
  } catch (e) {
    await close(true);
    throw e instanceof CortexError || e instanceof CortexWorkflowError ? e : new CortexError("transport");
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
function healthAction(action) {
  return { status: "action-required", action };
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
var bound = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError("Invalid local buffer bounds");
  return value;
};
function callbackDevice(options) {
  options = { ...options };
  const capacity = bound(options.maxBufferedReadings ?? 4, 1, 64), byteLimit = bound(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (typeof options.connect !== "function" || typeof options.retainedBytes !== "function" || !options.routes || options.bufferWhileIdle !== void 0 && typeof options.bufferWhileIdle !== "boolean")
    throw new TypeError("Invalid callback source");
  const routes = /* @__PURE__ */ new Map();
  for (const [metric, route] of Object.entries(options.routes)) {
    if (!Object.hasOwn(healthGetters, metric) || !route || typeof route.select !== "function" || route.start !== void 0 && typeof route.start !== "function" || route.stop !== void 0 && typeof route.stop !== "function")
      throw new TypeError("Invalid local route");
    routes.set(metric, Object.freeze({ ...route }));
  }
  if (!routes.size) throw new TypeError("At least one local metric is required");
  let current, opening = false;
  const stats = (s) => Object.freeze({
    retainedReadings: s ? s.count + (s.held ? 1 : 0) : 0,
    retainedBytes: s?.bytes ?? 0,
    received: s?.received ?? 0,
    delivered: s?.delivered ?? 0,
    ignored: s?.ignored ?? 0,
    discarded: s?.discarded ?? 0
  });
  function release(s, entry) {
    if (entry) {
      s.bytes -= entry.bytes;
      entry.ack();
    }
  }
  function shift(s) {
    if (!s.count) return;
    const entry = s.entries[s.head];
    s.entries[s.head] = void 0;
    s.head = (s.head + 1) % capacity;
    s.count--;
    return entry;
  }
  function clear(s) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    while (s.count) {
      s.discarded++;
      release(s, shift(s));
    }
  }
  async function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.wait?.reject(s.error);
    s.wait = void 0;
    clear(s);
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(s, error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")).catch(
      () => {
      }
    );
  };
  async function push(s, value) {
    if (s.closed) throw s.error ?? new LocalDeviceError("closed");
    s.received++;
    try {
      if (s.route && s.connection && s.route.select(value, s.connection) === void 0 || !s.route && options.bufferWhileIdle === false) {
        s.ignored++;
        return;
      }
      const bytes = bound(options.retainedBytes(value), 0, 67108864);
      if (s.count + (s.held ? 1 : 0) >= capacity || s.bytes + bytes > byteLimit)
        throw new LocalDeviceError("capacity");
      let ack;
      const credit = new Promise((resolve) => ack = resolve), entry = { value, bytes, ack };
      s.entries[(s.head + s.count) % capacity] = entry;
      s.count++;
      s.bytes += bytes;
      s.wait?.resolve();
      s.wait = void 0;
      await credit;
    } catch (error) {
      fail(s, error);
      throw error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error");
    }
  }
  async function take(s, route) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    for (; ; ) {
      if (s.closed) throw s.error ?? new LocalDeviceError("closed");
      const entry = shift(s);
      if (entry) {
        let data;
        try {
          data = route.select(entry.value, s.connection);
          if (data && typeof data.then === "function")
            throw new LocalDeviceError("invalid-output");
        } catch (error) {
          release(s, entry);
          fail(s, error);
          throw error;
        }
        if (data === void 0) {
          s.ignored++;
          release(s, entry);
          continue;
        }
        s.held = entry;
        s.delivered++;
        return { entry, data };
      }
      await new Promise((resolve, reject) => s.wait = { resolve, reject });
    }
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.closed || s.connection !== context.session || !route) throw new LocalDeviceError("closed");
    if (s.busy) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.busy = true;
    s.route = route;
    const aborted = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", aborted, { once: true });
    try {
      await route.start?.(s.connection);
      if (context.signal.aborted || s.closed) throw s.error ?? new LocalDeviceError("aborted");
      while (!s.closed) {
        const { entry, data } = await take(s, route);
        yield healthReading(data, entry.value);
      }
      if (s.error) throw s.error;
    } finally {
      try {
        if (!s.closed) s.lastStop = await route.stop?.(s.connection);
      } catch (error) {
        fail(s, error);
        throw error;
      } finally {
        context.signal.removeEventListener("abort", aborted);
        if (s.held) {
          release(s, s.held);
          s.held = void 0;
        }
        if (options.bufferWhileIdle === false) clear(s);
        s.route = void 0;
        s.busy = false;
      }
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
      if (!current?.connection || current.closed || current.connection.closed)
        throw new LocalDeviceError("closed");
      return current.connection;
    },
    bufferStats: () => stats(current),
    get lastStopResult() {
      return current?.lastStop;
    },
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  const definition = {
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (opening || current && (!current.closed || current.closePending))
        throw new LocalDeviceError("busy");
      opening = true;
      const s = {
        life: new AbortController(),
        closed: false,
        busy: false,
        closePending: false,
        entries: new Array(capacity),
        head: 0,
        count: 0,
        bytes: 0,
        received: 0,
        delivered: 0,
        ignored: 0,
        discarded: 0
      };
      current = s;
      const aborted = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", aborted, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const connection = await options.connect(
          input,
          { push: (value) => push(s, value), fail: (error) => fail(s, error) },
          s.life.signal
        );
        if (s.closed || context.signal.aborted) {
          s.lastClose = await connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.connection = connection;
        return healthReady(connection);
      } catch (error) {
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        opening = false;
        context.signal.removeEventListener("abort", aborted);
      }
    },
    async disconnect(context) {
      const s = current;
      if (s && s.connection === context.session) await close(s);
    }
  };
  return Object.freeze(definition);
}

// src/api/local-utils.ts
function metricKeys(mapping) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError("Declare supported metric routes");
  return keys;
}

// src/integrations/emotiv/device.ts
function emotivDevice(mapping, options = {}) {
  options = { ...options };
  const selected = mapping, keys = metricKeys(mapping), names = Object.fromEntries(keys.map((key) => {
    const input = selected[key], list = typeof input === "string" ? [input] : input ? [...input] : [];
    if (!list.length || new Set(list).size !== list.length || list.some((v) => !cortexStreams.includes(v))) throw new CortexError("input");
    return [key, Object.freeze(list)];
  }));
  const active = /* @__PURE__ */ new WeakSet();
  const routes = Object.fromEntries(keys.map((key) => [key, { select: (r) => names[key].includes(r.kind) ? r : void 0, start: async (c) => {
    await c.subscribe(names[key]);
    active.add(c);
  }, stop: async (c) => {
    if (active.has(c)) {
      const result = await c.unsubscribe(names[key]);
      active.delete(c);
      return result;
    }
  } }]));
  const base = callbackDevice({
    id: "emotiv-cortex",
    transport: "cortex-wss",
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedBatches,
    maxBufferedBytes: options.maxBufferedBytes,
    routes,
    retainedBytes: (b) => b.frames.reduce((sum, text) => sum + text.length * 2 + 512, 0) + 1024,
    async connect(input, callbacks, signal) {
      for (const key of ["headsetId", "expectedUser", "expectedApplicationId"]) if (options[key] !== void 0 && input[key] !== void 0 && options[key] !== input[key]) throw new CortexError("identity");
      if (options.source && input.source && ["targetUserId", "connectionId", "deviceId", "transport"].some((k) => options.source[k] !== input.source[k])) throw new CortexError("identity");
      const source = options.source ?? input.source, headsetId = options.headsetId ?? input.headsetId, expectedUser = options.expectedUser ?? input.expectedUser, credentials = options.credentials ?? input.credentials;
      if (!source || !headsetId || !expectedUser || !credentials) throw new CortexError("input");
      const connection = await connectCortex({ ...options, source, headsetId, expectedUser, expectedApplicationId: options.expectedApplicationId ?? input.expectedApplicationId, credentials, initialToken: options.initialToken ?? input.initialToken, signal, onBatch: callbacks.push, onError: callbacks.fail });
      let lastCloseReport;
      return Object.freeze(Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(connection), close: { value: async () => {
        lastCloseReport = await connection.close();
      } }, lastCloseReport: { get: () => lastCloseReport } }));
    }
  });
  return Object.freeze({ ...base, async setup(input, context) {
    try {
      return await base.setup(input, context);
    } catch (error) {
      if (!(error instanceof CortexWorkflowError)) throw error;
      return healthAction({ kind: error.action === "login" ? "login" : error.action === "headset" ? "bridge" : "native-permission", description: { login: "Sign in to the expected account in EMOTIV Launcher.", approval: "Approve this application in EMOTIV Launcher, then start again.", eula: "Accept the EMOTIV license agreement in Launcher, then start again.", headset: "Connect the exact selected headset in EMOTIV Launcher, then start again.", license: "This stream requires an appropriate license and explicit session activation." }[error.action] });
    }
  } });
}
export {
  CortexError,
  CortexSubscriptionError,
  CortexWorkflowError,
  connectCortex,
  connectCortexRpc,
  cortexBatchToSignalBlock,
  cortexEndpoint,
  cortexInteger,
  cortexLifecycleMethods,
  cortexSampleRate,
  cortexSampleView,
  cortexStreams,
  cortexTextBytes,
  emotivDevice,
  validateCortexColumns,
  validateCortexDescriptor,
  validateCortexJson,
  validateCortexSample
};
