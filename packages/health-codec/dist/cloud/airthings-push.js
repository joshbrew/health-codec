// src/integrations/airthings/cloud/publisher.ts
import { callbackDevice } from "../api/local.js";
import { healthAction } from "../api/index.js";

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/airthings/cloud/publisher.ts
import { CloudError as CloudError3 } from "./helpers.js";

// src/integrations/airthings/cloud/common.ts
import { CloudError } from "./helpers.js";
var airthingsCloudOrigins = Object.freeze({ consumer: "https://consumer-api.airthings.com", business: "https://ext-api.airthings.com", accounts: "https://accounts-api.airthings.com" });
var text = (v, max = 2048) => {
  if (typeof v !== "string" || /[\x00-\x1f\x7f]/.test(v))
    throw new CloudError("invalid-input");
  if (!v.length || v.length > max)
    throw new CloudError("invalid-input");
  return v;
};
var int = (v, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new CloudError("invalid-input");
  return v;
};
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new CloudError("protocol");
  return v;
}
function fields(v, allowed) {
  const o = object(v), out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(o)) {
    const d = Object.getOwnPropertyDescriptor(o, k);
    if (typeof k !== "string" || !allowed.includes(k) || !d.enumerable || !("value" in d))
      throw new CloudError("invalid-input");
    out[k] = d.value;
  }
  return out;
}

// src/integrations/airthings/cloud/push-codec.ts
import { CloudError as CloudError2 } from "./helpers.js";

// src/integrations/airthings/cloud/push-types.ts
var airthingsWebhookTypes = Object.freeze({
  sample: "airthings-webhook-cloudevent-sample-feed",
  metadata: "airthings-webhook-cloudevent-hub-meta-data-feed",
  mold: "airthings-webhook-cloudevent-mold-sample-feed",
  virusRisk: "airthings-webhook-cloudevent-virus-risk-sample-feed",
  hourlyRadon: "airthings-webhook-cloudevent-hourly-radon-sample-feed",
  occupancy: "airthings-webhook-cloudevent-occupancy-sample-feed",
  ventilation: "airthings-webhook-cloudevent-ventilation-sample-feed"
});

// src/integrations/airthings/cloud/push-codec.ts
var sampleFields = [
  "temp",
  "humidity",
  "co2",
  "tvoc",
  "pressure",
  "pressureDifference",
  "radonShortTermAvg",
  "pm1",
  "pm25",
  "pm10",
  "light",
  "lux",
  "soundLevelA",
  "rssi",
  "batteryPercentage"
];
function pushObject(v) {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new CloudError2("protocol");
  return v;
}
function pushText(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new CloudError2("protocol");
  return v;
}
function pushArray(v, max = 1024) {
  if (!Array.isArray(v) || v.length > max) throw new CloudError2("protocol");
  return v;
}
function numberFields(v, keys) {
  for (const k of keys)
    if (Object.hasOwn(v, k) && v[k] !== null && (typeof v[k] !== "number" || !Number.isFinite(v[k])))
      throw new CloudError2("protocol");
}
function dictionary(v) {
  const o = pushObject(v);
  for (const value of Object.values(o))
    if (value !== null && typeof value !== "string")
      throw new CloudError2("protocol");
}
function row(v, metadata = false, keys = sampleFields) {
  const o = pushObject(v);
  pushText(o.serialNumber, 128);
  pushText(o.recorded, 128);
  for (const k of ["sensorUnits", "ratings"])
    if (Object.hasOwn(o, k)) dictionary(o[k]);
  for (const k of ["deviceName", "locationName", "connectionType"])
    if (Object.hasOwn(o, k) && o[k] !== null) pushText(o[k]);
  numberFields(o, keys);
  if (metadata) {
    if (o.lastSeenDevices !== void 0)
      for (const s of pushArray(o.lastSeenDevices)) pushText(s, 128);
    if (o.devices !== void 0) {
      for (const [k, value] of Object.entries(pushObject(o.devices))) {
        pushText(k, 128);
        const d = pushObject(value);
        for (const name of ["type", "productName"])
          if (Object.hasOwn(d, name) && d[name] !== null) pushText(d[name]);
        numberFields(d, ["rssi"]);
        if (Object.hasOwn(d, "lastSeen") && d.lastSeen !== null && typeof d.lastSeen !== "string" && (typeof d.lastSeen !== "number" || !Number.isFinite(d.lastSeen)))
          throw new CloudError2("protocol");
      }
    }
  }
}
function parseAirthingsPush(input) {
  if (!(input instanceof Uint8Array) || input.length < 2)
    throw new CloudError2("protocol");
  if (input.length > 65536) throw new CloudError2("capacity");
  const raw = Uint8Array.from(input);
  let message;
  try {
    message = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  } catch {
    throw new CloudError2("protocol");
  }
  let nodes = 0;
  const walk = (v, depth) => {
    if (++nodes > 4096 || depth > 16) throw new CloudError2("capacity");
    if (typeof v === "number" && !Number.isFinite(v))
      throw new CloudError2("protocol");
    if (v && typeof v === "object")
      for (const value of Object.values(v)) walk(value, depth + 1);
  };
  walk(message, 0);
  return {
    message: pushObject(message),
    raw,
    retainedBytes: raw.byteLength * 8 + nodes * 128 + 1024
  };
}
function decodeAirthingsPublisher(kind, input) {
  if (kind !== "sample" && kind !== "metadata")
    throw new CloudError2("invalid-input");
  const decoded = parseAirthingsPush(input);
  row(
    decoded.message,
    kind === "metadata",
    kind === "metadata" ? [] : sampleFields
  );
  return decoded;
}
function decodeAirthingsWebhook(input) {
  const decoded = parseAirthingsPush(input), e = decoded.message, type = pushText(e.type);
  if (!Object.values(airthingsWebhookTypes).includes(
    type
  ) || e.specVersion !== "0.2" || e.dataContentType !== "application/json")
    throw new CloudError2("protocol");
  pushText(e.id, 128);
  pushText(e.source, 2048);
  pushText(e.time, 128);
  if (e.labels !== void 0) pushObject(e.labels);
  const rows = pushArray(e.data), fields2 = type === airthingsWebhookTypes.mold ? ["mold"] : type === airthingsWebhookTypes.virusRisk ? ["virusRisk"] : type === airthingsWebhookTypes.hourlyRadon ? ["hourlyRadon"] : type === airthingsWebhookTypes.occupancy ? ["occupants", "occupantsLower", "occupantsUpper"] : type === airthingsWebhookTypes.ventilation ? ["airflow", "airExchangeRate"] : sampleFields;
  for (const r of rows)
    row(
      r,
      type === airthingsWebhookTypes.metadata,
      type === airthingsWebhookTypes.metadata ? [] : fields2
    );
  return decoded;
}
function canonicalAirthingsPush(value) {
  const visit = (v) => v && typeof v === "object" ? Array.isArray(v) ? v.map(visit) : Object.fromEntries(
    Object.keys(v).sort().map((k) => [k, visit(v[k])])
  ) : v;
  return JSON.stringify(visit(value));
}

// src/integrations/airthings/cloud/publisher.ts
var owners = /* @__PURE__ */ new WeakMap();
function airthingsPublisherTopic(input) {
  const o = fields(input, [
    "accountId",
    "locationId",
    "serialNumber",
    "kind",
    "topicTemplate"
  ]), values = {};
  for (const k of ["accountId", "locationId", "serialNumber"]) {
    const v = text(o[k], 128);
    if (!/^[A-Za-z0-9_-]+$/.test(v)) throw new CloudError3("invalid-input");
    values[k] = v;
  }
  if (o.kind !== "sample" && o.kind !== "metadata")
    throw new CloudError3("invalid-input");
  const template = text(
    o.topicTemplate ?? "${account_id}/${location_id}/${serial_number}/${message_type}",
    512
  );
  if (!template.includes("${serial_number}"))
    throw new CloudError3("invalid-input");
  const variables = {
    account_id: values.accountId,
    location_id: values.locationId,
    serial_number: values.serialNumber,
    message_type: o.kind
  };
  const topic = template.replace(/\$\{([^}]+)\}/g, (_m, k) => {
    if (!Object.hasOwn(variables, k)) throw new CloudError3("invalid-input");
    return variables[k];
  });
  if (!/^[A-Za-z0-9_\/-]+$/.test(topic) || topic.length > 1024)
    throw new CloudError3("invalid-input");
  return topic;
}
function airthingsPublisherDevice(input) {
  const o = fields(input, [
    "kind",
    "client",
    "accountId",
    "locationId",
    "serialNumber",
    "targetUserId",
    "connectionId",
    "topicTemplate",
    "clock",
    "operationTimeoutMs",
    "closeTimeoutMs",
    "allowRetained",
    "maxBufferedReadings",
    "maxBufferedBytes"
  ]), kind = o.kind, client = o.client, topic = airthingsPublisherTopic({
    kind,
    accountId: o.accountId,
    locationId: o.locationId,
    serialNumber: o.serialNumber,
    ...o.topicTemplate === void 0 ? {} : { topicTemplate: o.topicTemplate }
  }), serial = text(o.serialNumber, 128), source = createSource({
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    deviceId: serial,
    transport: "mqtt"
  }), timeout = int(o.operationTimeoutMs ?? 1e4, 1, 6e4), closeTimeout = int(o.closeTimeoutMs ?? 2e3, 1, 1e4), clock = o.clock ?? Date.now;
  if (!client || typeof client !== "object" || ["on", "removeListener", "subscribe", "unsubscribe"].some(
    (k) => typeof client[k] !== "function"
  ) || typeof clock !== "function" || o.allowRetained !== void 0 && typeof o.allowRetained !== "boolean")
    throw new CloudError3("invalid-input");
  let lastCloseResult;
  const events = { select: (r) => r.message };
  const quantity = (field) => (r) => {
    const m = r.message;
    return {
      present: Object.hasOwn(m, field),
      value: m[field],
      unit: m.sensorUnits?.[field],
      recorded: m.recorded
    };
  };
  const routes = {
    events,
    ...kind === "sample" ? {
      temperature: { select: quantity("temp") },
      pressure: { select: quantity("pressure") }
    } : { profile: events }
  };
  const base = callbackDevice({
    id: "airthings-publisher-" + kind,
    transport: "mqtt",
    routes,
    maxBufferedReadings: o.maxBufferedReadings,
    maxBufferedBytes: o.maxBufferedBytes,
    retainedBytes: (r) => r.retainedBytes + r.topic.length * 2,
    bufferWhileIdle: true,
    async connect(_input, callbacks, signal) {
      lastCloseResult = void 0;
      let leases = owners.get(client);
      if (!leases) {
        leases = /* @__PURE__ */ new Map();
        owners.set(client, leases);
      }
      if (leases.has(topic)) throw new CloudError3("forbidden");
      const lease = {};
      leases.set(topic, lease);
      let closed = false, notifications = 0, ignoredRetained = 0, sequence = 0, result, closing, subscribed = false, detached = true;
      let settle;
      const subscription = new Promise((resolve, reject) => {
        settle = (e, grants) => {
          if (e) reject(new CloudError3("provider-error"));
          else if (!grants || grants.length !== 1 || grants[0].topic !== topic || grants[0].qos !== 0)
            reject(new CloudError3("protocol"));
          else resolve();
        };
      });
      void subscription.catch(() => {
      });
      const cancelWaits = /* @__PURE__ */ new Set();
      const bounded = (p) => new Promise((resolve, reject) => {
        let done = false;
        const finish = (error, value) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cancelWaits.delete(cancel);
          error ? reject(error) : resolve(value);
        }, cancel = () => finish(new CloudError3("closed")), timer = setTimeout(() => {
          finish(new CloudError3("deadline"));
          void close();
        }, timeout);
        cancelWaits.add(cancel);
        p.then(
          (v) => finish(void 0, v),
          (e) => finish(
            e instanceof CloudError3 ? e : new CloudError3("provider-error")
          )
        );
        if (closed) cancel();
      });
      const release = () => {
        if (detached && leases.get(topic) === lease) leases.delete(topic);
      };
      const fail = () => {
        void close();
        callbacks.fail(new CloudError3("closed"));
      };
      const onMessage = (received, payload, packet) => {
        if (closed || received !== topic) return;
        notifications++;
        if (packet?.retain && !o.allowRetained) {
          ignoredRetained++;
          return;
        }
        try {
          if (packet?.qos !== 0) throw new CloudError3("protocol");
          const decoded = decodeAirthingsPublisher(kind, payload);
          if (decoded.message.serialNumber !== serial)
            throw new CloudError3("forbidden");
          const time = clock();
          if (!Number.isFinite(time)) throw new CloudError3("invalid-input");
          void callbacks.push({
            ...decoded,
            kind,
            topic,
            source,
            receivedTimeMs: time,
            sequence: sequence++,
            packet: { qos: 0, retain: !!packet.retain, dup: !!packet.dup }
          }).catch(fail);
        } catch {
          fail();
        }
      };
      const onError = (_error) => fail(), onClose = () => fail(), abort = () => {
        void close();
      };
      function close() {
        if (closing) return closing;
        closed = true;
        signal.removeEventListener("abort", abort);
        for (const cancel of [...cancelWaits]) cancel();
        for (const [event, fn] of [
          ["message", onMessage],
          ["close", onClose],
          ["error", onError]
        ])
          try {
            client.removeListener(
              event,
              fn
            );
          } catch {
            detached = false;
          }
        const cleanup = (subscribed ? subscription.catch(() => {
        }) : Promise.resolve()).then(
          () => new Promise((resolve) => {
            if (!subscribed) {
              release();
              resolve();
              return;
            }
            try {
              client.unsubscribe([topic], (error) => {
                if (!error) {
                  release();
                  resolve();
                } else resolve();
              });
            } catch {
              resolve();
            }
          })
        );
        closing = new Promise((resolve) => {
          let done = false;
          const finish = (forced) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            result = Object.freeze({ forced });
            lastCloseResult = result;
            resolve(result);
          }, timer = setTimeout(() => finish(true), closeTimeout);
          cleanup.then(
            () => finish(!detached || leases.get(topic) === lease),
            () => finish(true)
          );
        });
        return closing;
      }
      try {
        if (signal.aborted || !client.connected) throw new CloudError3("closed");
        client.on("message", onMessage);
        client.on("close", onClose);
        client.on("error", onError);
        signal.addEventListener("abort", abort, { once: true });
        subscribed = true;
        try {
          client.subscribe([topic], { qos: 0 }, settle);
        } catch {
          settle(new Error());
        }
        await bounded(subscription);
        if (closed) throw new CloudError3("closed");
        return Object.freeze({
          client,
          topic,
          get closed() {
            return closed;
          },
          get closeResult() {
            return result;
          },
          stats: () => ({ notifications, ignoredRetained }),
          close
        });
      } catch (e) {
        const closeResult = await close(), error = e instanceof CloudError3 ? e : new CloudError3("provider-error");
        Object.defineProperty(error, "closeResult", { value: closeResult });
        throw error;
      }
    }
  });
  return Object.freeze({
    ...base,
    api: Object.freeze({
      ...base.api,
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    async setup(input2, context) {
      fields(input2, []);
      if (!client.connected)
        return healthAction({
          kind: "bridge",
          description: "Connect an explicitly selected MQTT client to your broker,configure current Airthings MQTT Publisher with matching account/location/device topic and units,and restrict publishing ACLs to its authorized principal. Browser hosts need a broker WebSocket endpoint;Node may use MQTT/TLS. The retired Airthings-hosted broker is not used."
        });
      return base.setup(input2, context);
    }
  });
}

// src/integrations/airthings/cloud/webhooks.ts
import { CloudError as CloudError4 } from "./helpers.js";
var digest = async (bytes) => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes.slice().buffer));
var encoder = new TextEncoder();
var hex = (bytes) => [...bytes].map((v) => v.toString(16).padStart(2, "0")).join("");
function createAirthingsWebhookVerifier(input) {
  const o = fields(input, [
    "accountId",
    "source",
    "serialNumbers",
    "headerName",
    "secret",
    "metricsByEventType",
    "maximumAgeMs",
    "futureSkewMs"
  ]), accountId = text(o.accountId, 128), source = text(o.source, 2048), header = text(o.headerName, 128).toLowerCase(), secret = text(o.secret, 4096), age = int(o.maximumAgeMs ?? 9e5, 1e3, 864e5), future = int(o.futureSkewMs ?? 6e4, 0, 36e5);
  if (!/^[a-z][a-z0-9-]*$/.test(header) || [
    "content-type",
    "content-length",
    "host",
    "cookie",
    "authorization"
  ].includes(header) || secret.length < 32)
    throw new CloudError4("invalid-input");
  let url;
  try {
    url = new URL(source);
  } catch {
    throw new CloudError4("invalid-input");
  }
  if (url.origin !== "https://dashboard.airthings.com" || !url.pathname.startsWith("/integrations/") || url.username || url.password || url.hash)
    throw new CloudError4("invalid-input");
  if (!Array.isArray(o.serialNumbers) || !o.serialNumbers.length || o.serialNumbers.length > 1024)
    throw new CloudError4("invalid-input");
  const serials = new Set(o.serialNumbers.map((v) => text(v, 128)));
  if (serials.size !== o.serialNumbers.length)
    throw new CloudError4("invalid-input");
  const nativeTypes = Object.values(airthingsWebhookTypes), mapping = fields(o.metricsByEventType, nativeTypes), metrics = /* @__PURE__ */ new Map();
  for (const [k, v] of Object.entries(mapping)) {
    if (!Array.isArray(v) || !v.length || v.length > 64)
      throw new CloudError4("invalid-input");
    const names = v.map((s) => text(s, 128));
    if (new Set(names).size !== names.length || names.some((s) => !/^[a-zA-Z0-9][a-zA-Z0-9._:@-]*$/.test(s)))
      throw new CloudError4("invalid-input");
    metrics.set(k, Object.freeze(names));
  }
  if (!metrics.size) throw new CloudError4("invalid-input");
  const expected = digest(encoder.encode(secret));
  async function verify(input2) {
    if (!input2 || !(input2.body instanceof Uint8Array))
      throw new CloudError4("invalid-input");
    if (input2.body.length > 65536) throw new CloudError4("capacity");
    const headers = pushObject(input2.headers), names = Reflect.ownKeys(headers);
    if (names.length > 64) throw new CloudError4("capacity");
    let token;
    const seen = /* @__PURE__ */ new Set();
    for (const k of names) {
      const d = Object.getOwnPropertyDescriptor(headers, k);
      if (typeof k !== "string" || !("value" in d) || !d.enumerable || typeof d.value !== "string" || d.value.length > 4096)
        throw new CloudError4("unauthorized");
      const key = k.toLowerCase();
      if (seen.has(key)) throw new CloudError4("unauthorized");
      seen.add(key);
      if (key === header) token = d.value;
    }
    if (token === void 0) throw new CloudError4("unauthorized");
    const body = Uint8Array.from(input2.body), actual = await digest(encoder.encode(token)), wanted = await expected;
    let mismatch = 0;
    for (let i = 0; i < 32; i++) mismatch |= actual[i] ^ wanted[i];
    if (mismatch) throw new CloudError4("unauthorized");
    const decoded = decodeAirthingsWebhook(body), event = decoded.message;
    if (event.source !== source || !metrics.has(event.type) || event.data.some((row2) => !serials.has(row2.serialNumber)))
      throw new CloudError4("forbidden");
    const fingerprint = hex(
      await digest(
        encoder.encode(canonicalAirthingsPush({ accountId, event }))
      )
    );
    return {
      event,
      raw: decoded.raw,
      fingerprint,
      authentication: "configured-static-header",
      signedFreshness: false,
      hintOnly: true
    };
  }
  return Object.freeze({
    verify,
    /** Attach to the selected Business provider's verifyWebhook. Durable engine dedup/quotas apply;only fixed host metrics are re-read. */
    async verifyForReconciliation(input2) {
      if (input2.signal.aborted) throw new CloudError4("closed");
      const now = int(input2.nowMs, 0, 864e13), hint = await verify(input2);
      if (input2.signal.aborted) throw new CloudError4("closed");
      const native = hint.event.time;
      if (!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(native))
        throw new CloudError4("protocol");
      const time = Date.parse(native);
      if (!Number.isFinite(time) || time < now - age || time > now + future)
        throw new CloudError4("forbidden");
      return {
        id: hint.fingerprint,
        providerUserId: accountId,
        metrics: metrics.get(hint.event.type)
      };
    }
  });
}
export {
  airthingsPublisherDevice,
  airthingsPublisherTopic,
  airthingsWebhookTypes,
  createAirthingsWebhookVerifier,
  decodeAirthingsPublisher,
  decodeAirthingsWebhook
};
