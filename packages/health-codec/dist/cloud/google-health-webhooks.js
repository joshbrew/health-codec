// src/integrations/google-health/cloud/google-health-webhooks.ts
import { CloudError } from "./helpers.js";
import { googleHealthDataTypes } from "./google-health.js";
var googleHealthWebhookKeysetUrl = "https://www.gstatic.com/googlehealthapi/webhooks/webhooks_public_keyset.json";
var encoder = new TextEncoder();
var decoder = new TextDecoder("utf-8", { fatal: true });
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("protocol");
  return v;
}
function number(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("protocol");
  return v;
}
function base64(v, max = 4096) {
  const s = text(v, max);
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s)) throw new CloudError("protocol");
  try {
    return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  } catch {
    throw new CloudError("protocol");
  }
}
var b64url = (v) => btoa(String.fromCharCode(...v)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
function proto(data) {
  let offset = 0;
  const fields = /* @__PURE__ */ new Map();
  const varint = () => {
    let value = 0, shift = 0;
    for (let i = 0; i < 5; i++) {
      if (offset >= data.length) throw new CloudError("protocol");
      const b = data[offset++];
      value += (b & 127) * 2 ** shift;
      if (!(b & 128)) return value;
      shift += 7;
    }
    throw new CloudError("protocol");
  };
  while (offset < data.length) {
    const tag = varint(), field = Math.floor(tag / 8), wire = tag % 8;
    if (!field || fields.has(field)) throw new CloudError("protocol");
    if (wire === 0) fields.set(field, varint());
    else if (wire === 2) {
      const length = varint();
      if (length > 256 || offset + length > data.length) throw new CloudError("protocol");
      fields.set(field, data.slice(offset, offset + length));
      offset += length;
    } else throw new CloudError("protocol");
  }
  return fields;
}
function coordinate(v) {
  if (!(v instanceof Uint8Array) || v.length < 1 || v.length > 33 || v.length === 33 && v[0] !== 0) throw new CloudError("protocol");
  const out = new Uint8Array(32), raw = v.length === 33 ? v.slice(1) : v;
  out.set(raw, 32 - raw.length);
  return b64url(out);
}
function derSignature(v) {
  if (v.length < 8 || v.length > 72 || v[0] !== 48 || v[1] !== v.length - 2) throw new CloudError("unauthorized");
  let offset = 2;
  const raw = new Uint8Array(64);
  for (let i = 0; i < 2; i++) {
    if (v[offset++] !== 2) throw new CloudError("unauthorized");
    const size = v[offset++];
    if (size < 1 || size > 33 || offset + size > v.length) throw new CloudError("unauthorized");
    let n = v.slice(offset, offset + size);
    offset += size;
    if (n[0] & 128 || n.length > 1 && n[0] === 0 && !(n[1] & 128)) throw new CloudError("unauthorized");
    if (n[0] === 0 && n.length > 1) n = n.slice(1);
    if (n.length > 32 || n.every((b) => b === 0)) throw new CloudError("unauthorized");
    raw.set(n, i * 32 + 32 - n.length);
  }
  if (offset !== v.length) throw new CloudError("unauthorized");
  return raw;
}
async function createGoogleHealthWebhookVerifier(options) {
  const keys = /* @__PURE__ */ new Map(), now = options.now ?? Date.now, expires = number(options.keysetExpiresAtMs), max = number(options.maxBodyBytes ?? 256 * 1024, 1, 1024 * 1024);
  if (expires <= now() || expires > now() + 864e5 || !Array.isArray(options.authorizationSecrets) || !options.authorizationSecrets.length || options.authorizationSecrets.length > 2 || !Array.isArray(options.subscriptionNames) || !options.subscriptionNames.length || options.subscriptionNames.length > 2e3) throw new CloudError("invalid-input");
  const secrets = await Promise.all(options.authorizationSecrets.map((s) => crypto.subtle.digest("SHA-256", encoder.encode(text(s, 512))))), names = new Set(options.subscriptionNames.map((s) => text(s, 512))), root = object(options.keyset);
  if (!Array.isArray(root.key) || root.key.length > 32) throw new CloudError("protocol");
  for (const value of root.key) {
    const row = object(value);
    if (row.status !== "ENABLED") continue;
    const data = object(row.keyData), keyId = number(row.keyId, 1, 4294967295);
    if (keys.has(keyId) || row.outputPrefixType !== "TINK" || data.typeUrl !== "type.googleapis.com/google.crypto.tink.EcdsaPublicKey" || data.keyMaterialType !== "ASYMMETRIC_PUBLIC") throw new CloudError("protocol");
    const fields = proto(base64(data.value)), params = fields.get(2);
    if (fields.get(1) !== void 0 && fields.get(1) !== 0 || !(params instanceof Uint8Array)) throw new CloudError("protocol");
    const p = proto(params);
    if (p.get(1) !== 3 || p.get(2) !== 2 || p.get(3) !== 2) throw new CloudError("protocol");
    try {
      keys.set(keyId, await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: coordinate(fields.get(3)), y: coordinate(fields.get(4)), ext: true, key_ops: ["verify"] }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]));
    } catch {
      throw new CloudError("protocol");
    }
  }
  if (!keys.size) throw new CloudError("protocol");
  return Object.freeze({ async verify(input) {
    if (!(input.body instanceof Uint8Array) || input.body.length > max) throw new CloudError("capacity");
    const body = Uint8Array.from(input.body), headers = /* @__PURE__ */ new Map();
    for (const [k, v] of Object.entries(input.headers)) {
      const key2 = k.toLowerCase();
      if (headers.has(key2)) throw new CloudError("unauthorized");
      headers.set(key2, v);
    }
    const auth = headers.get("authorization");
    if (!auth || auth.length > 512) throw new CloudError("unauthorized");
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(auth)));
    let matched = 0;
    for (const expected of secrets) {
      const bytes = new Uint8Array(expected);
      let difference = 0;
      for (let i = 0; i < 32; i++) difference |= digest[i] ^ bytes[i];
      matched |= Number(difference === 0);
    }
    if (!matched) throw new CloudError("unauthorized");
    let raw;
    try {
      raw = JSON.parse(decoder.decode(body));
    } catch {
      throw new CloudError("protocol");
    }
    let nodes = 0;
    const walk = (v, depth = 0) => {
      if (++nodes > 65536 || depth > 32) throw new CloudError("capacity");
      if (v && typeof v === "object") for (const child of Object.values(v)) walk(child, depth + 1);
    };
    walk(raw);
    if (raw && !Array.isArray(raw) && typeof raw === "object" && raw.type === "verification") {
      if (Object.keys(raw).length !== 1) throw new CloudError("protocol");
      return { kind: "verification" };
    }
    if (now() >= expires) throw new CloudError("stale");
    let signature;
    try {
      signature = base64(headers.get("google-health-api-signature"), 256);
    } catch {
      throw new CloudError("unauthorized");
    }
    if (signature.length < 13 || signature[0] !== 1) throw new CloudError("unauthorized");
    const keyId = new DataView(signature.buffer, signature.byteOffset, signature.byteLength).getUint32(1), key = keys.get(keyId);
    if (!key || !await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, derSignature(signature.slice(5)), body)) throw new CloudError("unauthorized");
    const list = Array.isArray(raw) ? raw : [raw];
    if (!list.length || list.length > 100) throw new CloudError("capacity");
    const hints = list.map((value) => {
      const data = object(object(value).data), user = text(data.healthUserId, 63), type = text(data.dataType, 128), subscription = text(data.clientProvidedSubscriptionName);
      if (!/^[A-Za-z0-9-]+$/.test(user) || user === "me" || data.version !== "1" || !names.has(subscription) || !Object.hasOwn(googleHealthDataTypes, type) || !googleHealthDataTypes[type].webhook || !["UPSERT", "DELETE"].includes(data.operation) || !Array.isArray(data.intervals) || data.intervals.length > 100) throw new CloudError("forbidden");
      const recordId = data.recordId === void 0 ? void 0 : text(data.recordId, 128);
      if (recordId !== void 0 && !/^[A-Za-z0-9-]+$/.test(recordId)) throw new CloudError("protocol");
      return { healthUserId: user, dataType: type, operation: data.operation, subscriptionName: subscription, ...recordId === void 0 ? {} : { recordId }, intervals: data.intervals, raw: data };
    });
    return { kind: "notifications", fingerprint: Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", body)), (b) => b.toString(16).padStart(2, "0")).join(""), signedFreshness: false, hints };
  } });
}
export {
  createGoogleHealthWebhookVerifier,
  googleHealthWebhookKeysetUrl
};
