// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/airthings/session.ts
import { openCommandGattChannels } from "./command-gatt.js";
import { AirthingsError } from "./airthings-error.js";
var sig = (x) => `0000${x}-0000-1000-8000-00805f9b34fb`;
var ids = { model: sig("2a24"), serial: sig("2a25"), firmware: sig("2a26"), hardware: sig("2a27"), manufacturer: sig("2a29") };
async function openAirthingsSession(o, selection) {
  const life = new AbortController(), timeout = o.operationTimeoutMs ?? 1e4, spacing = o.minReadIntervalMs ?? 1e3, clock = o.clock ?? Date.now;
  let closed = false, busy = false, lastReadAt, link, closing;
  const cancels = /* @__PURE__ */ new Set(), check = () => {
    if (closed || life.signal.aborted) throw new AirthingsError(o.signal?.aborted ? "aborted" : "closed");
  };
  const bounded = (p) => new Promise((resolve, reject) => {
    let done = false;
    const finish = (e, v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancels.delete(cancel);
      e ? reject(e) : resolve(v);
    }, cancel = (e) => finish(e), timer = setTimeout(() => {
      finish(new AirthingsError("deadline"));
      void close();
    }, timeout);
    cancels.add(cancel);
    p.then((v) => finish(void 0, v), (e) => finish(e instanceof AirthingsError ? e : new AirthingsError("transport")));
    if (closed) cancel(new AirthingsError("closed"));
  });
  const abort = () => {
    void close();
  };
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    for (const cancel of [...cancels]) cancel(new AirthingsError(o.signal?.aborted ? "aborted" : "closed"));
    life.abort();
    closing = Promise.resolve().then(async () => {
      if (!link) return { forced: false };
      let timer;
      try {
        return await Promise.race([link.close(), new Promise((resolve) => {
          timer = setTimeout(() => resolve({ forced: true }), Math.min(timeout, 2e3));
        })]);
      } catch {
        return { forced: true };
      } finally {
        clearTimeout(timer);
      }
    });
    return closing;
  }
  const read = async (service, characteristic, maxBytes) => {
    const raw = await bounded(link.read(service, characteristic, { maxBytes }));
    check();
    return raw;
  };
  const receiptClock = () => {
    const t = clock();
    if (!Number.isFinite(t)) throw new AirthingsError("input");
    return t;
  };
  async function information(field) {
    if (!Object.hasOwn(ids, field)) throw new AirthingsError("input");
    const raw = await read(sig("180a"), ids[field], 128);
    let value;
    try {
      value = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new AirthingsError("format");
    }
    return { field, value, raw };
  }
  o.signal?.addEventListener("abort", abort, { once: true });
  try {
    if (o.signal?.aborted) throw new AirthingsError("aborted");
    const bluetooth = o.bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
    if (!o.device && (!bluetooth || !o.bluetooth && !globalThis.isSecureContext)) throw new AirthingsError("unsupported");
    const device = o.device ?? await bounded(bluetooth.requestDevice({ filters: [selection.filterService ? { services: [selection.filterService] } : { namePrefix: selection.modelCode.slice(0, 3) }], optionalServices: [.../* @__PURE__ */ new Set([...selection.services, sig("180a")])] }));
    check();
    link = openCommandGattChannels({ device, expectedDeviceId: device.id, Error: AirthingsError, channels: selection.channels }, life.signal, () => {
      void close();
    });
    await bounded(link.ready);
    check();
    if ((await information("model")).value !== selection.modelCode) throw new AirthingsError("identity");
    if (o.expectedSerial && (await information("serial")).value !== o.expectedSerial) throw new AirthingsError("identity");
    const source = createSource({ targetUserId: o.targetUserId, connectionId: o.connectionId, deviceId: device.id, transport: o.bluetooth?.transport ?? device.transport ?? "web-bluetooth" });
    return Object.freeze({
      get closed() {
        return closed;
      },
      source,
      signal: life.signal,
      clock: receiptClock,
      read,
      information,
      async transaction(run) {
        check();
        if (busy) throw new AirthingsError("busy");
        busy = true;
        try {
          const r = await run();
          check();
          return r;
        } catch (e) {
          void close();
          throw e instanceof AirthingsError ? e : new AirthingsError("transport");
        } finally {
          busy = false;
        }
      },
      async pace() {
        check();
        if (lastReadAt !== void 0) {
          const remaining = spacing - (performance.now() - lastReadAt);
          if (remaining > 0) await new Promise((resolve, reject) => {
            const cancel = () => {
              clearTimeout(timer);
              life.signal.removeEventListener("abort", cancel);
              reject(new AirthingsError("closed"));
            }, timer = setTimeout(() => {
              life.signal.removeEventListener("abort", cancel);
              resolve();
            }, remaining);
            life.signal.addEventListener("abort", cancel, { once: true });
            if (life.signal.aborted) cancel();
          });
        }
        check();
      },
      markRead() {
        lastReadAt = performance.now();
      },
      async exchange(command, push) {
        check();
        let complete = false, settled = false, callbackError, resolve, reject;
        const response = new Promise((yes, no) => {
          resolve = yes;
          reject = no;
        });
        void response.catch(() => {
        });
        try {
          await bounded(link.subscribe((bytes) => {
            if (complete) return;
            try {
              const value = push(bytes);
              if (value !== null) {
                complete = true;
                resolve(value);
              }
            } catch (e) {
              complete = true;
              callbackError = e;
              reject(e);
              void close();
            }
          }));
          await bounded(link.write(command));
          const result = await bounded(response);
          settled = true;
          await bounded(link.unsubscribe());
          check();
          return result;
        } catch (e) {
          void close();
          throw callbackError ?? e;
        } finally {
          if (!settled) reject(new AirthingsError("closed"));
          complete = true;
        }
      },
      close
    });
  } catch (e) {
    const closeResult = await close(), error = e instanceof AirthingsError ? e : new AirthingsError("transport");
    Object.defineProperty(error, "closeResult", { value: closeResult });
    throw error;
  }
}
export {
  openAirthingsSession
};
