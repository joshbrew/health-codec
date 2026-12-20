// src/integrations/ihealth/native/types.ts
var IHealthSdkError = class extends Error {
  constructor(code) {
    super("iHealth SDK: " + code);
    this.code = code;
    this.name = "IHealthSdkError";
  }
  code;
};

// src/integrations/ihealth/native/runtime.ts
var iHealthSdkModels = Object.freeze({
  BP3L: Object.freeze({ module: "BP3LModule", profile: "BPProfileModule", androidEvent: "event_notify_bp3l", iosEvent: "BP3L.MODULE.NOTIFY" }),
  BP5S: Object.freeze({ module: "BP5SModule", profile: "BPProfileModule", androidEvent: "event_notify_bp5s", iosEvent: "BP5S.MODULE.NOTIFY" }),
  HS2: Object.freeze({ module: "HS2Module", profile: "HSProfileModule", androidEvent: "event_notify_hs2", iosEvent: "HS2.MODULE.NOTIFY" }),
  PO3: Object.freeze({ module: "PO3Module", profile: "POProfileModule", androidEvent: "event_notify_po3", iosEvent: "event_notify_po3" })
});
function iHealthSdkModel(model) {
  if (!Object.hasOwn(iHealthSdkModels, model)) throw new IHealthSdkError("input");
  return iHealthSdkModels[model];
}
function createIHealthSdkRuntime(options) {
  const { platform, getModule, createEmitter } = options;
  if (!["ios", "android"].includes(platform) || typeof getModule !== "function" || typeof createEmitter !== "function") throw new IHealthSdkError("input");
  return (model) => {
    const selected = iHealthSdkModel(model), manager = getModule("iHealthDeviceManagerModule"), module = getModule(selected.module), p = getModule(selected.profile);
    if (!manager || !module || !p) throw new IHealthSdkError("native");
    const profile = typeof p.getConstants === "function" ? p.getConstants() : p;
    return { platform, manager, module, profile, managerEvents: createEmitter(manager), deviceEvents: createEmitter(module) };
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/ihealth/native/codec.ts
function copyIHealthSdkEvent(input, maxBytes) {
  let bytes = 0, nodes = 0;
  const seen = /* @__PURE__ */ new Set();
  function copy(x, depth) {
    if (++nodes > 65536 || depth > 16) throw new IHealthSdkError("capacity");
    bytes += 32;
    if (bytes > maxBytes) throw new IHealthSdkError("capacity");
    if (x === null || typeof x === "boolean") return x;
    if (typeof x === "number") {
      if (!Number.isFinite(x)) throw new IHealthSdkError("protocol");
      return x;
    }
    if (typeof x === "string") {
      bytes += x.length * 2;
      if (bytes > maxBytes) throw new IHealthSdkError("capacity");
      return x;
    }
    if (!x || typeof x !== "object" || seen.has(x)) throw new IHealthSdkError("protocol");
    seen.add(x);
    let result;
    if (Array.isArray(x)) result = x.map((v) => copy(v, depth + 1));
    else {
      if (Object.getPrototypeOf(x) !== Object.prototype && Object.getPrototypeOf(x) !== null) throw new IHealthSdkError("protocol");
      result = Object.fromEntries(Object.entries(x).map(([k, v]) => {
        bytes += k.length * 2;
        return [k, copy(v, depth + 1)];
      }));
    }
    seen.delete(x);
    return result;
  }
  const raw = copy(input, 0);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new IHealthSdkError("protocol");
  return { native: raw, bytes };
}
var bp = { systolic: "HIGH_BLOOD_PRESSURE_BP", diastolic: "LOW_BLOOD_PRESSURE_BP", pulseRate: "PULSE_BP", irregular: "MEASUREMENT_AHR_BP", hsd: "MEASUREMENT_HSD_BP", historyIrregular: "MEASUREMENT_IHB_BP5S", historyHsd: "MEASUREMENT_HSD_BP5S", timeRight: "TIME_RIGHT", startAngle: "MEASUREMENT_STRAT_ANGLE_BP", angleChange: "MEASUREMENT_ANGLE_CHANGE_BP", hand: "MEASUREMENT_HAND_BP", pressure: "BLOOD_PRESSURE_BP", pressureWave: "PULSEWAVE_BP", heartbeat: "FLAG_HEARTBEAT_BP", dataId: "DATAID", measurementDate: "MEASUREMENT_DATE_BP", measurementTime: "MEASUREMENT_TIME_BP", battery: "BATTERY_BP", historyCount: "HISTORICAL_NUM_BP", errorCode: "ERROR_NUM_BP", errorDescription: "ERROR_DESCRIPTION_BP" };
var hs = { weight: "WEIGHT_HS", unstableWeight: "LIVEDATA_HS", fat: "FAT_HS", water: "WATER_HS", muscle: "MUSCLE_HS", skeleton: "SKELETON_HS", visceralFat: "FATELEVEL_HS", dailyCalories: "DCI_HS", dataId: "DATAID", measurementDate: "MEASUREMENT_DATE_HS", battery: "BATTERY_HS", errorCode: "ERROR_NUM_HS", errorDescription: "ERROR_DESCRIPTION_HS" };
var po = { ppgWave: "PULSE_WAVE_PO", oxygenSaturation: "BLOOD_OXYGEN_PO", pulseRate: "PULSE_RATE_PO", perfusionIndex: "PI_PO", pulseStrength: "PULSE_STRENGTH_PO", dataId: "DATAID", measurementDate: "MEASURE_DATE_PO", battery: "BATTERY_PO" };
function createIHealthSdkDecoder(model, profile, maxRecords, platform) {
  const mapping = model === "HS2" ? hs : model === "PO3" ? po : bp;
  const fields = Object.entries(mapping).flatMap(([name, key]) => {
    const field = model === "PO3" && platform === "ios" && name === "measurementDate" ? "measureDate" : profile[key];
    if (typeof field !== "string") return [];
    const type = name === "pressureWave" || name === "ppgWave" ? "wave" : ["dataId", "measurementDate", "measurementTime", "errorCode"].includes(name) ? "text-number" : name === "errorDescription" ? "text" : ["irregular", "hsd", "heartbeat", "historyIrregular", "historyHsd", "timeRight"].includes(name) ? "flag" : "number";
    return [{ name, field, type }];
  });
  function values(raw) {
    const output = {};
    for (const { name, field, type } of fields) {
      if (!Object.hasOwn(raw, field)) continue;
      const v = raw[field];
      let valid = false;
      switch (type) {
        case "wave":
          valid = typeof v === "number" || Array.isArray(v) && v.every((n) => typeof n === "number" && Number.isFinite(n));
          break;
        case "text-number":
          valid = typeof v === "number" || typeof v === "string";
          break;
        case "text":
          valid = typeof v === "string";
          break;
        case "flag":
          valid = typeof v === "number" || typeof v === "boolean";
          break;
        default:
          valid = typeof v === "number";
      }
      if (!valid) throw new IHealthSdkError("protocol");
      output[name] = v;
    }
    return output;
  }
  const candidates = model === "PO3" ? [
    ["live", ["ACTION_LIVEDA_PO"]],
    ["result", ["ACTION_RESULTDATA_PO"]],
    ["history", ["ACTION_OFFLINEDATA_PO"]],
    ["history-empty", ["ACTION_NO_OFFLINEDATA_PO"]],
    ["battery", ["ACTION_BATTERY_PO"]],
    ["device-error", ["ACTION_ERROR_PO"]]
  ] : model === "HS2" ? [
    ["live", ["ACTION_LIVEDATA_HS"]],
    ["result", ["ACTION_ONLINE_RESULT_HS"]],
    ["history", ["ACTION_HISTORICAL_DATA_HS"]],
    ["history-complete", ["ACTION_HISTORICAL_DATA_COMPLETE_HS"]],
    ["history-empty", ["ACTION_NO_HISTORICALDATA"]],
    ["device-error", ["ACTION_ERROR_HS"]],
    ["battery", ["ACTION_BATTERY_HS"]]
  ] : [["result", ["ACTION_ONLINE_RESULT_BP"]], ["pressure", ["ACTION_ONLINE_PRESSURE_BP"]], ["wave", ["ACTION_ONLINE_PULSEWAVE_BP"]], ["history", ["ACTION_HISTORICAL_DATA_BP"]], ["history-count", ["ACTION_HISTORICAL_NUM_BP"]], ["history-complete", ["ACTION_HISTORICAL_OVER_BP", "ACTION_GETHISTORY_OVER_BP"]], ["battery", ["ACTION_BATTERY_BP"]], ["device-error", ["ACTION_ERROR_BP"]]];
  const actions = /* @__PURE__ */ new Map();
  for (const [k, keys] of candidates) for (const key of keys) {
    const action = profile[key];
    if (typeof action !== "string") continue;
    if (actions.has(action) && actions.get(action) !== k) throw new IHealthSdkError("native");
    actions.set(action, k);
  }
  const historyField = profile[model === "HS2" ? "HISTORDATA_HS" : model === "PO3" ? "OFFLINEDATA_PO" : "HISTORICAL_DATA_BP"];
  return (native) => {
    const action = native.action;
    if (typeof action !== "string" || !action.length) throw new IHealthSdkError("protocol");
    const kind = actions.get(action) ?? "status";
    const history = kind === "history" && typeof historyField === "string" ? native[historyField] : void 0;
    if (history !== void 0 && (!Array.isArray(history) || history.length > maxRecords)) throw new IHealthSdkError("capacity");
    const records = Array.isArray(history) ? history.map((r) => {
      if (!r || typeof r !== "object" || Array.isArray(r)) throw new IHealthSdkError("protocol");
      return { values: values(r), native: r };
    }) : void 0;
    return { kind, values: values(native), ...records === void 0 ? {} : { records } };
  };
}

// src/integrations/ihealth/native/client.ts
var owners = /* @__PURE__ */ new WeakMap();
var bound = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new IHealthSdkError("input");
  return v;
};
var text = (v, max = 256) => {
  if (typeof v !== "string" || !v.trim() || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new IHealthSdkError("input");
  return v;
};
async function connectIHealthSdk(model, input) {
  const selected = iHealthSdkModel(model), options = { ...input }, id = text(input.deviceId), workflow = input.workflow ?? "measurement", clock = input.clock ?? Date.now;
  const source = createSource({ targetUserId: text(input.targetUserId), connectionId: text(input.connectionId), deviceId: id, transport: "ihealth-sdk" }), authorize = input.authorize, onPacket = input.onPacket, onError = input.onError, onDisconnect = input.onDisconnect;
  const timeout = bound(input.operationTimeoutMs ?? 15e3, 1, 12e4), closeTimeout = bound(input.closeTimeoutMs ?? 2e3, 1, 3e4), maxPackets = bound(input.maxPendingPackets ?? 16, 1, 256), maxBytes = bound(input.maxPendingBytes ?? 1048576, 1024, 16777216), maxEvent = bound(input.maxEventBytes ?? 262144, 256, 4194304), maxRecords = bound(input.maxHistoryRecords ?? 1e3, 1, 1e4);
  if (typeof authorize !== "function" || typeof onPacket !== "function" || typeof input.runtime !== "function" || typeof clock !== "function" || !["measurement", "history", "observe"].includes(workflow)) throw new IHealthSdkError("input");
  if (workflow === "history" && (model === "BP3L" || input.acknowledgeHistorySideEffects !== true)) throw new IHealthSdkError("input");
  const scale = model === "HS2" ? { unit: bound(input.scale?.unit, 0, 255), deviceUserId: bound(input.scale?.deviceUserId, 0, 65535) } : void 0;
  const controller = new AbortController(), signal = input.signal, pending = /* @__PURE__ */ new Set(), cancels = /* @__PURE__ */ new Set();
  let runtime, leased = false, closed = false, closing, resolveClose, closeTimer;
  let profile, native, connected = false, connectPending = false, connectIssued = false, preflightPending = false, finalCheckPending = false, finalConfirmed = false, cleanupChecks = 0, commandBusy = false, started, measurementSubmitted = false, stopped = false, resultSeen = false, sequence = 0, queueBytes = 0, pumping = false;
  const queue = [], subscriptions = [];
  let decode;
  let preflightReply, connectedReply;
  const report = (error) => {
    try {
      onError?.(error);
    } catch {
    }
  };
  const methods = /* @__PURE__ */ new Map();
  function method(name) {
    const found = methods.get(name);
    if (!found) throw new IHealthSdkError("native");
    return found;
  }
  function check() {
    if (closed || controller.signal.aborted) throw new IHealthSdkError(signal?.aborted ? "aborted" : "closed");
  }
  function finish() {
    if (!closed || !leased || pending.size || preflightPending || connectPending || connected) return;
    if (connectIssued && !finalConfirmed) {
      if (finalCheckPending || cleanupChecks >= 2) return;
      cleanupChecks++;
      finalCheckPending = true;
      preflightPending = true;
      const p = track(Promise.resolve().then(() => method("getAllConnectedDevices")()));
      void p.catch(() => {
      });
      return;
    }
    for (const sub of subscriptions.splice(0)) try {
      sub.remove();
    } catch {
    }
    signal?.removeEventListener("abort", abort);
    if (runtime && owners.get(runtime.manager) === lease) owners.delete(runtime.manager);
    leased = false;
    clearTimeout(closeTimer);
    resolveClose?.({ forced: false });
  }
  function track(promise) {
    pending.add(promise);
    void promise.finally(() => {
      pending.delete(promise);
      finish();
    }).catch(() => {
    });
    return promise;
  }
  function wait(promise) {
    return new Promise((resolve, reject) => {
      let done = false;
      const end = (e, v) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        e ? reject(e) : resolve(v);
      };
      const cancel = (e) => end(e);
      cancels.add(cancel);
      const timer = setTimeout(() => {
        const e = new IHealthSdkError("deadline");
        end(e);
        fatal(e);
      }, timeout);
      promise.then((v) => end(void 0, v), (e) => end(e instanceof IHealthSdkError ? e : new IHealthSdkError("native")));
      if (closed) cancel(new IHealthSdkError("closed"));
    });
  }
  function invoke(name, args = []) {
    return track(Promise.resolve().then(() => {
      check();
      if (name === "startMeasure" || name === "measureOnline") measurementSubmitted = true;
      if (name === "stopMeasure") stopped = true;
      return method(name)(...args);
    }));
  }
  function disconnectNative() {
    if (!runtime || !methods.has("disconnect")) return;
    const p = track(Promise.resolve().then(() => method("disconnect")(id)));
    void p.catch(() => {
    });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    controller.abort();
    queue.length = 0;
    queueBytes = 0;
    closing = new Promise((resolve) => {
      resolveClose = resolve;
    });
    for (const cancel of [...cancels]) cancel(new IHealthSdkError(signal?.aborted ? "aborted" : "closed"));
    cancels.clear();
    closeTimer = setTimeout(() => resolveClose?.({ forced: true }), closeTimeout);
    if (connected || connectPending) {
      if (connected && measurementSubmitted && !resultSeen && !stopped && methods.has("stopMeasure")) {
        stopped = true;
        const p = track(Promise.resolve().then(() => method("stopMeasure")(id)));
        void p.catch(() => {
        });
      }
      disconnectNative();
    }
    if (!leased) {
      signal?.removeEventListener("abort", abort);
      clearTimeout(closeTimer);
      resolveClose({ forced: false });
    } else finish();
    try {
      onDisconnect?.();
    } catch {
    }
    return closing;
  }
  function fatal(error) {
    if (!closed) {
      report(error);
      void close();
    }
  }
  function abort() {
    void close();
  }
  const lease = {};
  if (signal?.aborted) throw new IHealthSdkError("aborted");
  signal?.addEventListener("abort", abort, { once: true });
  async function policy(operation) {
    check();
    await wait(track(Promise.resolve().then(() => {
      check();
      return authorize(Object.freeze({ targetUserId: source.targetUserId, deviceId: id, model, operation }));
    })));
    check();
  }
  function pump() {
    if (pumping || closed) return;
    pumping = true;
    void (async () => {
      try {
        while (queue.length && !closed) {
          const packet = queue.shift();
          await onPacket(packet);
          queueBytes = Math.max(0, queueBytes - packet.retainedBytes);
        }
      } catch {
        fatal(new IHealthSdkError("native"));
      } finally {
        pumping = false;
      }
    })();
  }
  function receive(value) {
    try {
      const copy = copyIHealthSdkEvent(value, maxEvent), raw = copy.native;
      if (preflightPending) {
        const action = runtime.platform === "ios" && (model === "HS2" || model === "BP5S") ? "action_get_all_connected_devices" : profile.ACTION_GET_ALL_CONNECTED_DEVICES;
        if (raw.action === action || runtime.platform === "android" && Object.keys(raw).length === 0) {
          preflightPending = false;
          const devices = runtime.platform === "android" && Object.keys(raw).length === 0 ? [] : raw.devices;
          if (!Array.isArray(devices) || devices.some((v) => typeof v !== "string")) throw new IHealthSdkError("protocol");
          if (finalCheckPending) {
            finalCheckPending = false;
            if (devices.includes(id)) {
              connected = true;
              disconnectNative();
            } else finalConfirmed = true;
          } else preflightReply?.(devices);
          finish();
          return;
        }
      }
      if (closed) return;
      if (!connected) throw new IHealthSdkError("ownership");
      if (raw.mac !== void 0 && raw.mac !== id) return;
      if (raw.type !== void 0 && raw.type !== model) throw new IHealthSdkError("protocol");
      const data = decode(raw), time = clock();
      if (!Number.isFinite(time) || time < 0) throw new IHealthSdkError("protocol");
      if (data.kind === "result") resultSeen = true;
      const packet = { model, platform: runtime.platform, source, sequence: sequence++, receivedTimeMs: time, ...data, native: raw, retainedBytes: copy.bytes + 4096 + (data.records?.length ?? 0) * 2048 };
      if (queue.length + (pumping ? 1 : 0) >= maxPackets || queueBytes + packet.retainedBytes > maxBytes) throw new IHealthSdkError("capacity");
      queue.push(packet);
      queueBytes += packet.retainedBytes;
      pump();
    } catch (e) {
      fatal(e instanceof IHealthSdkError ? e : new IHealthSdkError("protocol"));
    }
  }
  function managerEvent(kind, value) {
    try {
      const raw = copyIHealthSdkEvent(value, 16384).native;
      if (raw.mac !== id) {
        if (!closed && kind === "connected" && raw.type === model) throw new IHealthSdkError("ownership");
        return;
      }
      if (raw.type !== void 0 && raw.type !== model) throw new IHealthSdkError("protocol");
      if (kind === "connected") {
        if (!connectPending && !connected && !closed) throw new IHealthSdkError("ownership");
        connectPending = false;
        connected = true;
        if (closed) disconnectNative();
        else connectedReply?.();
      } else if (kind === "failed") {
        connectPending = false;
        connected = false;
        if (!closed) fatal(new IHealthSdkError("native"));
        finish();
      } else {
        connected = false;
        if (!closed) fatal(new IHealthSdkError("closed"));
        finish();
      }
    } catch (e) {
      fatal(e instanceof IHealthSdkError ? e : new IHealthSdkError("protocol"));
    }
  }
  try {
    await policy("connect");
    runtime = await wait(track(Promise.resolve().then(() => {
      check();
      return options.runtime(model);
    })));
    check();
    if (!runtime || !["ios", "android"].includes(runtime.platform) || !runtime.manager || typeof runtime.manager.connectDevice !== "function" || typeof runtime.manager.getDevicesIDPS !== "function" || !runtime.module || typeof runtime.managerEvents?.addListener !== "function" || typeof runtime.deviceEvents?.addListener !== "function") throw new IHealthSdkError("native");
    if (owners.has(runtime.manager)) throw new IHealthSdkError("ownership");
    owners.set(runtime.manager, lease);
    leased = true;
    native = runtime.module;
    profile = Object.freeze(Object.fromEntries(Object.entries(runtime.profile).filter(([, v]) => typeof v === "string")));
    const required = ["getAllConnectedDevices", "getBattery", "disconnect", ...model === "HS2" ? ["measureOnline", "getOfflineData"] : ["startMeasure"], ...model === "BP3L" || model === "BP5S" ? ["stopMeasure"] : [], ...model === "BP5S" ? ["getOffLineNum", "getOffLineData", "getFunctionInfo", "getHardwareVersion"] : [], ...model === "PO3" ? ["getHistoryData"] : []];
    for (const name of required) {
      const fn = native[name];
      if (typeof fn !== "function") throw new IHealthSdkError("native");
      methods.set(name, fn.bind(native));
    }
    const constants = ["ACTION_GET_ALL_CONNECTED_DEVICES", ...model === "PO3" ? ["ACTION_LIVEDA_PO", "ACTION_RESULTDATA_PO", "ACTION_ERROR_PO", "ACTION_OFFLINEDATA_PO", "OFFLINEDATA_PO", "PULSE_WAVE_PO", "BLOOD_OXYGEN_PO", "PULSE_RATE_PO"] : model === "HS2" ? ["ACTION_ONLINE_RESULT_HS", "WEIGHT_HS", "ACTION_ERROR_HS", "ACTION_HISTORICAL_DATA_HS", "HISTORDATA_HS"] : ["ACTION_ONLINE_RESULT_BP", "HIGH_BLOOD_PRESSURE_BP", "LOW_BLOOD_PRESSURE_BP", "PULSE_BP", "ACTION_ERROR_BP", "ACTION_ONLINE_PRESSURE_BP", "BLOOD_PRESSURE_BP", "ACTION_ONLINE_PULSEWAVE_BP", "PULSEWAVE_BP", ...model === "BP5S" ? ["ACTION_HISTORICAL_DATA_BP", "HISTORICAL_DATA_BP"] : []]];
    if (constants.some((key) => typeof profile[key] !== "string" || !profile[key] || profile[key].length > 256)) throw new IHealthSdkError("native");
    decode = createIHealthSdkDecoder(model, profile, maxRecords, runtime.platform);
    if (options.prepare) await wait(track(Promise.resolve().then(() => {
      check();
      return options.prepare(runtime, controller.signal);
    })));
    check();
    for (const [k, event] of [["connected", "event_device_connected"], ["failed", "event_device_connect_failed"], ["disconnected", "event_device_disconnect"]]) subscriptions.push(runtime.managerEvents.addListener(event, (value) => managerEvent(k, value)));
    subscriptions.push(runtime.deviceEvents.addListener(runtime.platform === "ios" ? selected.iosEvent : selected.androidEvent, receive));
    preflightPending = true;
    const existing = new Promise((resolve) => {
      preflightReply = resolve;
    });
    await Promise.all([wait(existing), wait(invoke("getAllConnectedDevices"))]).then(([devices]) => {
      if (!Array.isArray(devices) || devices.length !== 0) throw new IHealthSdkError("ownership");
    });
    check();
    const connectedEvent = new Promise((resolve) => {
      connectedReply = resolve;
    });
    await Promise.all([wait(connectedEvent), wait(track(Promise.resolve().then(() => {
      check();
      connectPending = true;
      connectIssued = true;
      return runtime.manager.connectDevice(id, model);
    })))]);
    check();
  } catch (e) {
    await close();
    throw e instanceof IHealthSdkError ? e : new IHealthSdkError("native");
  }
  async function command(operation, methodName, args = []) {
    check();
    if (commandBusy) throw new IHealthSdkError("busy");
    commandBusy = true;
    try {
      await policy(operation);
      await wait(invoke(methodName, [id, ...args]));
      check();
      return { operation, submitted: true, acknowledged: false, repeated: false };
    } catch (e) {
      if (e instanceof IHealthSdkError && ["deadline", "native"].includes(e.code)) fatal(e);
      throw e;
    } finally {
      commandBusy = false;
    }
  }
  let startedReceipt;
  function startMeasurement() {
    check();
    if (workflow === "history") return Promise.reject(new IHealthSdkError("busy"));
    if (startedReceipt) {
      if (started !== "measurement") return Promise.reject(new IHealthSdkError("busy"));
      return startedReceipt.then((r) => ({ ...r, repeated: true }));
    }
    started = "measurement";
    const p = command("startMeasurement", model === "HS2" ? "measureOnline" : "startMeasure", scale ? [scale.unit, scale.deviceUserId] : []);
    startedReceipt = p;
    return p;
  }
  function requestHistory(input2) {
    check();
    if (model === "BP3L" || input2?.acknowledgeSdkSideEffects !== true) return Promise.reject(new IHealthSdkError("input"));
    if (workflow === "measurement") return Promise.reject(new IHealthSdkError("busy"));
    if (startedReceipt) {
      if (started !== "history") return Promise.reject(new IHealthSdkError("busy"));
      return startedReceipt.then((r) => ({ ...r, repeated: true }));
    }
    started = "history";
    const p = command("requestHistory", model === "BP5S" ? "getOffLineData" : model === "HS2" ? "getOfflineData" : "getHistoryData");
    startedReceipt = p;
    return p;
  }
  const connection = {
    model,
    source,
    workflow,
    native,
    profile,
    get closed() {
      return closed;
    },
    close,
    startMeasurement,
    async getDeviceInfo() {
      check();
      if (commandBusy) throw new IHealthSdkError("busy");
      commandBusy = true;
      try {
        await policy("getDeviceInfo");
        let reply;
        const response = new Promise((resolve) => {
          reply = resolve;
        });
        const result = await Promise.all([wait(track(response)), wait(track(Promise.resolve().then(() => {
          check();
          return runtime.manager.getDevicesIDPS(id, reply);
        })))]);
        check();
        const raw = copyIHealthSdkEvent(result[0], 16384).native;
        if (raw.serialNumber !== void 0 && raw.serialNumber !== id || raw.serialnumber !== void 0 && raw.serialnumber !== id) throw new IHealthSdkError("protocol");
        return raw;
      } catch (e) {
        if (e instanceof IHealthSdkError && ["deadline", "native", "protocol", "capacity"].includes(e.code)) fatal(e);
        throw e;
      } finally {
        commandBusy = false;
      }
    },
    begin() {
      if (workflow === "observe") return Promise.resolve(void 0);
      return workflow === "history" ? requestHistory({ acknowledgeSdkSideEffects: true }) : startMeasurement();
    },
    getBattery(input2 = {}) {
      if (runtime.platform === "ios" && model === "PO3" && input2.acknowledgeClockSync !== true) return Promise.reject(new IHealthSdkError("input"));
      return command("getBattery", "getBattery");
    },
    ...model === "BP3L" || model === "BP5S" ? { stopMeasurement: () => command("stopMeasurement", "stopMeasure") } : {},
    ...model === "BP3L" ? {} : { requestHistory },
    ...model === "BP5S" ? { getHistoryCount: () => command("getHistoryCount", "getOffLineNum"), getFunctionInfo: () => command("getFunctionInfo", "getFunctionInfo"), getHardwareVersion: () => command("getHardwareVersion", "getHardwareVersion") } : {}
  };
  return connection;
}

// src/integrations/ihealth/native/device.ts
import { callbackDevice } from "../api/local.js";
function iHealthSdkDevice(model, input) {
  iHealthSdkModel(model);
  const options = { ...input, ...model === "HS2" ? { scale: { ...input.scale } } : {} };
  const keys = model === "HS2" ? ["weight"] : model === "PO3" ? ["ppg", "oxygenSaturation", "heartRate"] : ["bloodPressure", "pressure", "heartRate"];
  const routes = Object.fromEntries(keys.map((key) => [key, { start: (c) => c.begin(), select: (p) => {
    if (p.kind === "device-error") throw new IHealthSdkError("device-error");
    if (p.kind === "history" || p.kind === "history-empty") return p;
    if (key === "pressure") return p.kind === "pressure" || p.kind === "wave" ? p : void 0;
    return p.kind === "result" || model === "PO3" && p.kind === "live" ? p : void 0;
  } }]));
  routes.events = { select: (p) => p };
  return callbackDevice({
    id: "ihealth-sdk:" + model,
    transport: "native",
    maxBufferedReadings: input.maxBufferedReadings,
    maxBufferedBytes: input.maxBufferedBytes,
    bufferWhileIdle: false,
    connect: (setup, events, signal) => connectIHealthSdk(model, { ...options, targetUserId: setup.targetUserId, connectionId: setup.connectionId, signal, onPacket: events.push, onError: events.fail, onDisconnect: () => events.fail() }),
    routes,
    retainedBytes: (p) => p.retainedBytes
  });
}
export {
  IHealthSdkError,
  connectIHealthSdk,
  createIHealthSdkRuntime,
  iHealthSdkDevice,
  iHealthSdkModels
};
