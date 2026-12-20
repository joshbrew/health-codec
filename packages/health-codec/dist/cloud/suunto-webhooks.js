// src/integrations/suunto/cloud/suunto-webhooks.ts
import { CloudError } from "./helpers.js";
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
async function createSuuntoWebhookVerifier(options) {
  const secret = text(options.notificationSecret, 4096), max = options.maxBodyBytes ?? 256 * 1024;
  if (!Number.isSafeInteger(max) || max < 1 || max > 1024 * 1024) throw new CloudError("invalid-input");
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return Object.freeze({ async verify(input) {
    if (!(input.body instanceof Uint8Array) || input.body.length > max) throw new CloudError("capacity");
    const body = Uint8Array.from(input.body), headers = /* @__PURE__ */ new Map();
    for (const [k, v] of Object.entries(input.headers)) {
      const name = k.toLowerCase();
      if (headers.has(name)) throw new CloudError("unauthorized");
      headers.set(name, v);
    }
    const signature = headers.get("x-hmac-sha256-signature");
    if (!signature || !/^[0-9a-fA-F]{64}$/.test(signature) || !await crypto.subtle.verify("HMAC", key, Uint8Array.from(signature.match(/../g), (h) => parseInt(h, 16)), body)) throw new CloudError("unauthorized");
    let raw;
    const type = headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    try {
      const s = decoder.decode(body);
      if (type === "application/x-www-form-urlencoded") {
        const q = new URLSearchParams(s);
        if ([...q.keys()].length !== 2 || q.getAll("workoutid").length !== 1 || q.getAll("username").length !== 1) throw new CloudError("protocol");
        raw = { type: "WORKOUT_CREATED", username: q.get("username"), workout: { workoutKey: q.get("workoutid") } };
      } else if (type === "application/json") raw = JSON.parse(s);
      else throw new CloudError("protocol");
    } catch {
      throw new CloudError("protocol");
    }
    let nodes = 0;
    const walk = (v, depth = 0) => {
      if (++nodes > 65536 || depth > 32) throw new CloudError("capacity");
      if (v && typeof v === "object") for (const x of Object.values(v)) walk(x, depth + 1);
    };
    walk(raw);
    const row = object(raw), user = text(row.username, 256);
    if (user.trim() !== user) throw new CloudError("protocol");
    const event = text(row.type), map = { WORKOUT_CREATED: "workouts", ROUTE_CREATED: "routes", SUUNTO_247_ACTIVITY_CREATED: "activity", SUUNTO_247_SLEEP_CREATED: "sleep", SUUNTO_247_RECOVERY_CREATED: "recovery" };
    if (!Object.hasOwn(map, event)) throw new CloudError("protocol");
    let objectId, first = Infinity, last = -Infinity;
    let legacyWorkoutId;
    if (event === "WORKOUT_CREATED") {
      const value = text(object(row.workout).workoutKey, 32);
      if (/^[A-Fa-f0-9]{24}$/.test(value)) objectId = value;
      else if (type === "application/x-www-form-urlencoded" && /^[1-9][0-9]{0,31}$/.test(value)) legacyWorkoutId = value;
      else throw new CloudError("protocol");
    } else if (event === "ROUTE_CREATED") {
      objectId = text(object(row.route).id, 128);
      if (!/^[A-Za-z0-9_-]+$/.test(objectId)) throw new CloudError("protocol");
    } else {
      if (!Array.isArray(row.samples) || !row.samples.length || row.samples.length > 1e4) throw new CloudError("capacity");
      for (const sample of row.samples) {
        const r = object(sample), stamp = text(r.timestamp, 64);
        if (!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(stamp) || !Number.isFinite(Date.parse(stamp))) throw new CloudError("protocol");
        object(r.entryData);
        const t = Date.parse(stamp);
        first = Math.min(first, t);
        last = Math.max(last, t);
      }
    }
    return { type: event, providerUserId: user, metric: map[event], ...legacyWorkoutId !== void 0 ? { legacyWorkoutId } : objectId === void 0 ? { sampleRangeMs: { first, last } } : { objectId }, fingerprint: Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", body)), (b) => b.toString(16).padStart(2, "0")).join(""), signedFreshness: false, hintOnly: true, raw };
  } });
}
export {
  createSuuntoWebhookVerifier
};
