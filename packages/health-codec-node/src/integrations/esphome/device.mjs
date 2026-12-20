import { callbackDevice } from "health-codec/api/local";
import { healthAction, healthReading, healthGetters } from "health-codec/api";
import { EsphomeNativeError as E } from "health-codec/local/esphome/native";
import {
  connectEsphomeDevice,
  selectEsphomeEntities,
  selectedFields,
  selectedOptionKeys,
} from "./selected.mjs";
import { esphomeEntityProfiles as profiles } from "./profiles.mjs";
/** Inert familiar common device definition. Guided setup,selected cached getters and full .api.connection().session preserve native capabilities without pulling another backend. */
export function esphomeNativeDevice(bindings, input) {
  const map = selectEsphomeEntities(
      selectedFields(
        bindings,
        Object.keys(healthGetters).filter(
          (k) => !["events", "profile", "devices"].includes(k),
        ),
      ),
    ),
    o = selectedFields(input, [
      ...selectedOptionKeys.filter((k) => k !== "signal"),
      "onRecord",
      "onRecordFilter",
      "maxBufferedReadings",
      "maxBufferedBytes",
    ]);
  for (const s of Object.values(map))
    if (!profiles[s.domain].state) throw new E("unsupported");
  if (o.onRecord !== undefined && typeof o.onRecord !== "function")
    throw new E("input");
  if (o.onRecordFilter !== undefined && typeof o.onRecordFilter !== "function")
    throw new E("input");
  const {
    onRecord,
    onRecordFilter,
    maxBufferedReadings,
    maxBufferedBytes,
    ...native
  } = o;
  let callbacks, activeAccept, connection, lastCloseResult;
  const route = (select, accept = () => true) => ({
      select,
      start(c) {
        activeAccept = accept;
        void callbacks.push(c.snapshot()).catch(() => {});
      },
      stop() {
        activeAccept = undefined;
      },
    }),
    routes = {
      profile: route((_r, c) => c.snapshot()),
      events: route((r) => (r.kind === "cache-replay" ? r.events : [r])),
      devices: route((_r, c) => c.session.peer.deviceInfo.event.message.data),
    };
  for (const key of Object.keys(map))
    routes[key] = route(
      (r) =>
        r.kind === "cache-replay"
          ? r.entities[key]?.data
          : r.kind !== "native" && r.key === key
            ? r.data
            : undefined,
      (r) =>
        r.kind === "cache-replay"
          ? r.entities[key] !== undefined
          : r.kind !== "native" && r.key === key,
    );
  const base = callbackDevice({
    id: "esphome-native",
    transport: "native",
    bufferWhileIdle: false,
    maxBufferedReadings,
    maxBufferedBytes,
    routes,
    retainedBytes: (r) => r.retainedBytes,
    async connect(setup, cb, signal) {
      callbacks = cb;
      connection = undefined;
      activeAccept = undefined;
      lastCloseResult = undefined;
      let c;
      try {
        c = await connectEsphomeDevice(
          map,
          {
            ...native,
            ...(setup.encryption === undefined
              ? {}
              : { encryption: setup.encryption }),
            signal,
          },
          {
            filter: (r) => !!connection && !!activeAccept && activeAccept(r),
            push: cb.push,
            fail: cb.fail,
            onRecord,
            onRecordFilter,
          },
        );
      } catch (e) {
        lastCloseResult = e?.closeResult;
        throw e;
      }
      connection = Object.freeze({
        ...c,
        get closed() {
          return c.closed;
        },
        get closeResult() {
          return c.closeResult;
        },
        async close() {
          const receipt = await c.close();
          lastCloseResult = receipt;
          return receipt;
        },
      });
      return connection;
    },
  });
  const signal = (request, c) => {
      const q = selectedFields(request ?? {}, ["signal"]);
      if (q.signal !== undefined && !(q.signal instanceof AbortSignal))
        throw new E("input");
      if (c.signal.aborted) throw new E("closed");
      return q.signal ? AbortSignal.any([q.signal, c.signal]) : c.signal;
    },
    readers = {};
  for (const key of Object.keys(map))
    readers[healthGetters[key]] = async (request, c) => {
      const sample = await base.api
        .connection()
        .current(key, { signal: signal(request, c) });
      return healthReading(sample.data, sample);
    };
  function snapshot(request, c) {
    if (signal(request, c).aborted) throw new E("closed");
    return base.api.connection().snapshot();
  }
  return Object.freeze({
    ...base,
    ...readers,
    api: Object.freeze({
      ...base.api,
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    async setup(input, c) {
      const setup = selectedFields(input, ["apiReady", "encryption"]);
      if (setup.apiReady !== undefined && typeof setup.apiReady !== "boolean")
        throw new E("input");
      if (setup.encryption !== undefined && native.encryption !== undefined)
        throw new E("input");
      if (setup.apiReady === false)
        return healthAction({
          kind: "native-permission",
          description:
            "Enable the selected node native api and its intended encryption mode;authorize the host/network and supply the existing node PSK. No firmware,network settings or encryption key is changed by this library.",
        });
      if (setup.encryption === undefined && native.encryption === undefined)
        return healthAction({
          kind: "token",
          description:
            'Supply the existing32-byte ESPHome encryption PSK using encryption:{mode:"noise",psk};or explicitly choose an authorized local plaintext route. Keep the key in host-owned credentials;no password login or provisioning key is inferred.',
        });
      return base.setup(setup, c);
    },
    async getProfile(request, c) {
      const s = snapshot(request, c);
      return healthReading(s);
    },
    async getEvents(request, c) {
      const s = snapshot(request, c);
      return healthReading(s.events, s);
    },
    async getDevices(request, c) {
      snapshot(request, c);
      const r = base.api.connection().session.peer.deviceInfo;
      return healthReading(r.event.message.data, r);
    },
  });
}
