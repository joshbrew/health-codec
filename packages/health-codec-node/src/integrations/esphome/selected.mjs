import { EsphomeNativeError as E } from "health-codec/local/esphome/native";
import { connectEsphomeNative } from "./client.mjs";
import { esphomeEntityProfiles as profiles } from "./profiles.mjs";
export const selectedOptionKeys = [
  "host",
  "port",
  "encryption",
  "targetUserId",
  "connectionId",
  "expectedName",
  "expectedMac",
  "clientInfo",
  "signal",
  "startupTimeoutMs",
  "readTimeoutMs",
  "frameTimeoutMs",
  "writeTimeoutMs",
  "closeTimeoutMs",
  "maxPayloadBytes",
  "maxChunkBytes",
  "maxBufferedBytes",
  "maxPendingWrites",
  "maxPendingWriteBytes",
  "discoveryTimeoutMs",
  "firstStateTimeoutMs",
  "maxEntities",
  "maxRetainedBytes",
  "maxPendingCallbacks",
  "maxPendingCallbackBytes",
  "includeLogs",
  "logLevel",
  "includeNativeEvents",
  "camera",
];
const own = (v, k) => Object.hasOwn(v, k);
export function selectedFields(v, keys) {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("input");
  const out = {};
  for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(v))) {
    if (
      !keys.includes(k) ||
      ["__proto__", "prototype", "constructor"].includes(k) ||
      !own(d, "value")
    )
      throw new E("input");
    out[k] = d.value;
  }
  if (Object.getOwnPropertySymbols(v).length) throw new E("input");
  return out;
}
const integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new E("input");
  return v;
};
export function selectEsphomeEntities(bindings) {
  const b = selectedFields(bindings, Object.keys(bindings ?? {}));
  if (Object.keys(b).length > 256) throw new E("capacity");
  const out = {};
  for (const [key, value] of Object.entries(b)) {
    if (
      !key ||
      key.length > 128 ||
      ["__proto__", "prototype", "constructor"].includes(key)
    )
      throw new E("input");
    const s = selectedFields(value, [
      "domain",
      "name",
      "objectId",
      "key",
      "deviceId",
    ]);
    if (
      typeof s.domain !== "string" ||
      !own(profiles, s.domain) ||
      ["name", "objectId", "key"].filter((k) => own(s, k)).length !== 1
    )
      throw new E("input");
    if (s.key !== undefined) integer(s.key, 0, 4294967295);
    else {
      const t = s.name ?? s.objectId;
      if (
        typeof t !== "string" ||
        !t.trim() ||
        new TextEncoder().encode(t).length > 120 ||
        /[\x00-\x1f\x7f]/.test(t)
      )
        throw new E("input");
    }
    if (
      (own(s, "key") && s.key === undefined) ||
      (own(s, "name") && s.name === undefined) ||
      (own(s, "objectId") && s.objectId === undefined)
    )
      throw new E("input");
    if (s.deviceId !== undefined) integer(s.deviceId, 0, 4294967295);
    if (s.domain === "service" && own(s, "objectId")) throw new E("input");
    out[key] = Object.freeze(s);
  }
  return Object.freeze(out);
}
const infoNames = new Map(
    Object.entries(profiles).map(([d, p]) => [p.info, d]),
  ),
  stateNames = new Map();
for (const [d, p] of Object.entries(profiles))
  if (p.state) stateNames.set(p.state, [...(stateNames.get(p.state) ?? []), d]);
const identity = (d, deviceId, key) => `${d}/${deviceId}/${key}`;
const cost = (r) =>
  r.wireBytes.byteLength +
  r.event.packet.bytes.byteLength +
  (r.event.kind === "message"
    ? r.event.message.retainedBytes
    : r.event.packet.payload.byteLength) +
  512;
/** One owner continuously handles the native cursor. Only selected data are cached;all native tools and opt-in raw subscribers remain accessible. */
export async function connectEsphomeDevice(bindings, input, callbacks = {}) {
  const entities = selectEsphomeEntities(bindings),
    o = selectedFields(input, selectedOptionKeys),
    hooks = selectedFields(callbacks, [
      "filter",
      "push",
      "fail",
      "onRecord",
      "onRecordFilter",
    ]);
  for (const f of Object.values(hooks))
    if (f !== undefined && typeof f !== "function") throw new E("input");
  for (const k of ["includeLogs", "includeNativeEvents"])
    if (o[k] !== undefined && typeof o[k] !== "boolean") throw new E("input");
  const discoveryTimeout = integer(o.discoveryTimeoutMs ?? 10000, 1, 300000),
    firstTimeout = integer(o.firstStateTimeoutMs ?? 10000, 1, 300000),
    closeTimeout = integer(o.closeTimeoutMs ?? 2000, 1, 30000),
    entityLimit = integer(o.maxEntities ?? 512, 1, 4096),
    retainedLimit = integer(o.maxRetainedBytes ?? 4194304, 1024, 67108864),
    callbackLimit = integer(o.maxPendingCallbacks ?? 4, 1, 64),
    callbackBytesLimit = integer(
      o.maxPendingCallbackBytes ?? 1048576,
      1024,
      67108864,
    ),
    logLevel = integer(o.logLevel ?? 3, 0, 7);
  if (o.logLevel !== undefined && o.includeLogs !== true) throw new E("input");
  let camera;
  if (o.camera !== undefined) {
    camera = selectedFields(o.camera, ["single", "stream"]);
    if (
      Object.values(camera).some((v) => typeof v !== "boolean") ||
      (camera.single !== true && camera.stream !== true) ||
      (camera.single === true && camera.stream === true)
    )
      throw new E("input");
  }
  const native = Object.fromEntries(
      Object.entries(o).filter(
        ([k]) =>
          ![
            "discoveryTimeoutMs",
            "firstStateTimeoutMs",
            "maxEntities",
            "maxRetainedBytes",
            "maxPendingCallbacks",
            "maxPendingCallbackBytes",
            "includeLogs",
            "logLevel",
            "includeNativeEvents",
            "camera",
          ].includes(k),
      ),
    ),
    controller = new AbortController(),
    life = o.signal;
  if (life !== undefined && !(life instanceof AbortSignal))
    throw new E("input");
  if (life?.aborted) throw new E("closed");
  native.signal = controller.signal;
  if (o.readTimeoutMs === undefined) native.readTimeoutMs = null;
  const early = [],
    catalog = [],
    byIdentity = new Map(),
    chosen = new Map(),
    matches = new Map(),
    latest = new Map(),
    refs = new Map(),
    waiters = new Set(),
    listeners = new Set();
  let session,
    closed = false,
    reason,
    closing,
    closeResult,
    ready = false,
    resolved = false,
    retained = 1024 + Object.keys(entities).length * 512,
    earlyBytes = 0,
    pending = 0,
    pendingBytes = 0,
    workDone = false,
    doneResolve,
    discoveredResolve,
    discoveredReject;
  const done = new Promise((r) => (doneResolve = r)),
    discovered = new Promise((r, j) => {
      discoveredResolve = r;
      discoveredReject = j;
    });
  void discovered.catch(() => {});
  let timer,
    cameraTimer,
    cameraRenewals = 0;
  const check = () => {
    if (closed || session?.closed) throw reason ?? new E("closed");
  };
  function hold(record) {
    const n = refs.get(record) ?? 0;
    if (n === 0) retained += cost(record);
    refs.set(record, n + 1);
    if (retained > retainedLimit) throw new E("capacity");
  }
  function release(record) {
    const n = refs.get(record);
    if (n === 1) {
      refs.delete(record);
      retained -= cost(record);
    } else if (n) refs.set(record, n - 1);
  }
  function close(error = new E("closed")) {
    if (closing) return closing;
    closed = true;
    reason = error;
    let resolve;
    closing = new Promise((r) => (resolve = r));
    clearTimeout(timer);
    clearTimeout(cameraTimer);
    cameraTimer = undefined;
    life?.removeEventListener("abort", aborted);
    discoveredReject(error);
    for (const w of waiters) {
      w.cleanup();
      w.reject(error);
    }
    waiters.clear();
    latest.clear();
    chosen.clear();
    matches.clear();
    catalog.length = 0;
    byIdentity.clear();
    refs.clear();
    retained = 0;
    listeners.clear();
    early.length = 0;
    earlyBytes = 0;
    controller.abort();
    let settled = false,
      timeout;
    const cleanup = Promise.resolve().then(async () => {
      const receipt = await session?.close();
      await done;
      settled = true;
      return receipt;
    });
    void Promise.race([
      cleanup.catch(() => ({ forced: true, pendingRequests: 1 })),
      new Promise(
        (r) =>
          (timeout = setTimeout(
            () => r({ forced: true, pendingRequests: 1 }),
            closeTimeout,
          )),
      ),
    ]).then((r) => {
      clearTimeout(timeout);
      closeResult = Object.freeze({
        forced: !settled || r?.forced === true,
        pendingRequests: !settled ? 1 : (r?.pendingRequests ?? 0),
      });
      resolve(closeResult);
    });
    return closing;
  }
  function fail(error) {
    if (closed) return;
    const e = error instanceof E ? error : new E("transport");
    void close(e);
    try {
      hooks.fail?.(e);
    } catch {}
  }
  function aborted() {
    void close(new E("closed"));
  }
  life?.addEventListener("abort", aborted, { once: true });
  if (life?.aborted) aborted();
  function invoke(fn, args, size) {
    check();
    if (pending >= callbackLimit || pendingBytes + size > callbackBytesLimit)
      throw new E("capacity");
    const result = fn(...args);
    if (result && typeof result.then === "function") {
      pending++;
      pendingBytes += size;
      void Promise.resolve(result).then(
        () => {
          pending--;
          pendingBytes -= size;
        },
        () => {
          pending--;
          pendingBytes -= size;
          fail(new E("transport"));
        },
      );
    }
  }
  function emit(value) {
    if (!ready || !hooks.push || closed) return;
    if (hooks.filter) {
      const accept = hooks.filter(value);
      if (typeof accept !== "boolean") throw new E("input");
      if (!accept) return;
    }
    invoke(hooks.push, [value], value.retainedBytes);
  }
  function nativeObservers(record) {
    const size = cost(record),
      observers = [...listeners];
    let observe = true;
    if (hooks.onRecordFilter) {
      observe = hooks.onRecordFilter(record);
      if (typeof observe !== "boolean") throw new E("input");
    }
    if (hooks.onRecord && observe)
      invoke(hooks.onRecord, [record, session], size);
    for (const l of observers) {
      if (!listeners.has(l)) continue;
      if (l.filter) {
        const yes = l.filter(record);
        if (typeof yes !== "boolean") throw new E("input");
        if (!yes) continue;
      }
      invoke(l.callback, [record, session], size);
    }
  }
  function renewCameraLease() {
    if (closed || !camera?.stream) return;
    cameraTimer = setTimeout(async () => {
      cameraTimer = undefined;
      if (closed) return;
      try {
        await session.send("CameraImageRequest", { stream: true });
        check();
        cameraRenewals++;
        renewCameraLease();
      } catch (e) {
        fail(e);
      }
    }, 2000);
  }
  function resolveBindings() {
    for (const [key, s] of Object.entries(entities)) {
      const match = catalog.filter(
        (d) =>
          d.domain === s.domain &&
          d.deviceId === (s.deviceId ?? 0) &&
          (own(s, "key")
            ? d.key === s.key
            : own(s, "name")
              ? d.data.name === s.name
              : d.data.object_id === s.objectId),
      );
      if (match.length !== 1) throw new E("identity");
      const d = match[0];
      chosen.set(key, d);
      const id = identity(d.domain, d.deviceId, d.key);
      matches.set(id, [...(matches.get(id) ?? []), key]);
    }
    resolved = true;
  }
  function handle(record, replay = false) {
    check();
    if (!replay) nativeObservers(record);
    check();
    const e = record.event;
    if (e.kind === "message") {
      const domain = infoNames.get(e.name);
      if (domain) {
        if (resolved) return;
        const data = e.message.data,
          key = data.key ?? 0,
          deviceId = data.device_id ?? 0;
        integer(key, 0, 4294967295);
        integer(deviceId, 0, 4294967295);
        const id = identity(domain, deviceId, key);
        if (byIdentity.has(id)) throw new E("identity");
        if (catalog.length >= entityLimit) throw new E("capacity");
        const d = Object.freeze({ domain, key, deviceId, data, raw: record });
        hold(record);
        retained += 512;
        if (retained > retainedLimit) throw new E("capacity");
        catalog.push(d);
        byIdentity.set(id, d);
        return;
      }
      if (e.name === "ListEntitiesDoneResponse") {
        if (resolved) return;
        resolveBindings();
        for (const record of early) {
          handle(record, true);
          release(record);
        }
        early.length = 0;
        earlyBytes = 0;
        clearTimeout(timer);
        discoveredResolve();
        return;
      }
      const domains = stateNames.get(e.name);
      if (domains) {
        if (!resolved) {
          const size = cost(record);
          if (early.length >= 16 || earlyBytes + size > 65536)
            throw new E("capacity");
          hold(record);
          early.push(record);
          earlyBytes += size;
          return;
        }
        const data = e.message.data,
          key = data.key ?? 0,
          deviceId = data.device_id ?? 0,
          all = domains.flatMap(
            (d) => matches.get(identity(d, deviceId, key)) ?? [],
          );
        if (
          all.length > 0 &&
          domains.length > 1 &&
          domains.filter((d) => byIdentity.has(identity(d, deviceId, key)))
            .length > 1
        )
          throw new E("identity");
        for (const binding of all) {
          const d = chosen.get(binding),
            before = latest.get(binding);
          if (before) release(before.raw);
          else retained += 512;
          const value = Object.freeze({
            kind: profiles[d.domain].kind,
            key: binding,
            domain: d.domain,
            data,
            entity: d,
            raw: record,
            retainedBytes: cost(record) + cost(d.raw) + 1024,
          });
          hold(record);
          latest.set(binding, value);
          for (const w of waiters)
            if (w.key === binding) {
              w.cleanup();
              waiters.delete(w);
              w.resolve(value);
            }
          emit(value);
        }
        return;
      }
      if (e.name === "SubscribeLogsResponse" && o.includeLogs !== true) return;
    }
    if (
      o.includeNativeEvents === true ||
      (e.kind === "message" &&
        e.name === "SubscribeLogsResponse" &&
        o.includeLogs === true)
    )
      emit(
        Object.freeze({
          kind: "native",
          raw: record,
          retainedBytes: cost(record),
        }),
      );
  }
  let work;
  try {
    session = await connectEsphomeNative(native);
    delete native.encryption;
    delete o.encryption;
    check();
    hold(session.peer.hello);
    hold(session.peer.deviceInfo);
    timer = setTimeout(() => fail(new E("deadline")), discoveryTimeout);
    work = (async () => {
      try {
        for await (const record of session.messages) {
          if (closed) break;
          handle(record);
        }
        if (!closed) fail(new E("closed"));
      } catch (e) {
        fail(e);
      } finally {
        workDone = true;
        doneResolve();
      }
    })();
    void work.catch(() => {});
    await session.send("ListEntitiesRequest", {});
    await discovered;
    check();
    if (Object.values(entities).some((s) => profiles[s.domain].state))
      await session.send("SubscribeStatesRequest", {});
    if (o.includeLogs === true)
      await session.send("SubscribeLogsRequest", {
        level: logLevel,
        dump_config: false,
      });
    if (camera) await session.send("CameraImageRequest", camera);
    check();
    ready = true;
    renewCameraLease();
  } catch (error) {
    if (!work) {
      workDone = true;
      doneResolve();
    }
    const e = error instanceof E ? error : new E("transport"),
      receipt = await close(e);
    if (!Object.hasOwn(e, "closeResult"))
      Object.defineProperty(e, "closeResult", { value: receipt });
    throw e;
  }
  function snapshot() {
    check();
    return Object.freeze({
      kind: "cache-replay",
      peer: session.peer,
      catalog: Object.freeze([...catalog]),
      selected: Object.freeze(Object.fromEntries(chosen)),
      entities: Object.freeze(Object.fromEntries(latest)),
      unobservedKeys: Object.freeze(
        Object.keys(entities).filter(
          (k) => profiles[entities[k].domain].state && !latest.has(k),
        ),
      ),
      metadataOnlyKeys: Object.freeze(
        Object.keys(entities).filter(
          (k) => !profiles[entities[k].domain].state,
        ),
      ),
      events: Object.freeze([...latest.values()]),
      retainedBytes: retained,
    });
  }
  return Object.freeze({
    session,
    entities,
    source: session.source,
    get closed() {
      return closed || session.closed;
    },
    get closeResult() {
      return closeResult;
    },
    snapshot,
    entity(key) {
      check();
      if (!own(entities, key)) throw new E("input");
      return latest.get(key);
    },
    async current(key, request = {}) {
      check();
      if (!own(entities, key)) throw new E("input");
      if (!profiles[entities[key].domain].state) throw new E("unsupported");
      const q = selectedFields(request, ["signal"]);
      if (q.signal !== undefined && !(q.signal instanceof AbortSignal))
        throw new E("input");
      if (q.signal?.aborted) {
        void close();
        throw new E("closed");
      }
      const cached = latest.get(key);
      if (cached) return cached;
      if (waiters.size >= 64) throw new E("capacity");
      return new Promise((resolve, reject) => {
        const aborted = () => {
            w.cleanup();
            waiters.delete(w);
            reject(new E("closed"));
            void close();
          },
          timeout = setTimeout(() => {
            w.cleanup();
            waiters.delete(w);
            reject(new E("deadline"));
            fail(new E("deadline"));
          }, firstTimeout),
          w = {
            key,
            resolve,
            reject,
            cleanup() {
              clearTimeout(timeout);
              q.signal?.removeEventListener("abort", aborted);
            },
          };
        waiters.add(w);
        q.signal?.addEventListener("abort", aborted, { once: true });
        if (q.signal?.aborted) aborted();
      });
    },
    subscribe(callback, options = {}) {
      check();
      if (typeof callback !== "function") throw new E("input");
      const q = selectedFields(options, ["filter"]);
      if (q.filter !== undefined && typeof q.filter !== "function")
        throw new E("input");
      if (listeners.size >= 16) throw new E("capacity");
      const entry = { callback, filter: q.filter };
      listeners.add(entry);
      return () => listeners.delete(entry);
    },
    close: () => close(),
    stats() {
      return Object.freeze({
        closed: closed || session.closed,
        discoveryComplete: resolved,
        catalogEntities: catalog.length,
        retainedBytes: retained,
        pendingCallbacks: pending,
        pendingCallbackBytes: pendingBytes,
        firstStateWaiters: waiters.size,
        nativeSubscribers: listeners.size,
        readerDone: workDone,
        cameraRenewals,
        cameraRenewalScheduled: cameraTimer !== undefined && !closed,
      });
    },
  });
}
