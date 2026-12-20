// src/integrations/trainingpeaks/cloud/trainingpeaks-admin.ts
import { CloudError } from "./helpers.js";
function text(v, max = 16384) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function id(v) {
  const s = text(v, 10);
  if (!/^[1-9][0-9]{0,9}$/.test(s) || BigInt(s) > 2147483647n) throw new CloudError("invalid-input");
  return s;
}
function uuid(v) {
  const s = text(v, 36);
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s)) throw new CloudError("invalid-input");
  return s;
}
function tracking(v) {
  const s = text(v, 128);
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new CloudError("invalid-input");
  return s;
}
function root(env) {
  if (env !== "sandbox" && env !== "production") throw new CloudError("invalid-input");
  return env === "production" ? "https://api.trainingpeaks.com" : "https://api.sandbox.trainingpeaks.com";
}
function headers(v) {
  const s = text(v);
  if (/\s/.test(s)) throw new CloudError("invalid-input");
  return { authorization: "Bearer " + s, accept: "application/json", "user-agent": "health-codec/0.1.0", "content-type": "application/json" };
}
function event(v) {
  if (!["workout-created", "workout-updated", "workout-deleted"].includes(v)) throw new CloudError("invalid-input");
  return v;
}
function endpoint(v) {
  let u;
  try {
    u = new URL(v);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (u.protocol !== "https:" || u.username || u.password || u.hash || u.search || u.href.length > 2048) throw new CloudError("invalid-input");
  return u.href;
}
function sanitize(v) {
  if (Array.isArray(v)) return v.map(sanitize);
  if (v && typeof v === "object") {
    const out = /* @__PURE__ */ Object.create(null);
    for (const [k, x] of Object.entries(v)) if (!["webhookurl", "access_token", "refresh_token", "client_secret", "authorization", "password"].includes(k.toLowerCase())) out[k] = sanitize(x);
    return out;
  }
  return v;
}
function createTrainingPeaksSubscriptionAdmin(options) {
  const origin = root(options.environment), athlete = id(options.athleteId), auth = headers(options.accessToken);
  if (!options.grantedScopes.includes("webhook:write-subscriptions") || typeof options.request !== "function" || typeof options.authorize !== "function") throw new CloudError("forbidden");
  const send = async (action, subscriptionId, body) => {
    const key = subscriptionId === void 0 ? void 0 : uuid(subscriptionId);
    await options.authorize(action, athlete, key);
    return sanitize((await options.request({ url: origin + "/v1/webhook/subscriptions" + (key ? "/" + key : ""), method: action === "create" ? "POST" : action === "update" ? "PUT" : "DELETE", headers: auth, ...body ? { body: JSON.stringify(body) } : {}, allowEmptyResponse: action === "remove", numericMode: "lossless-integers" })).data);
  };
  const client = Object.freeze({ create: (eventType, webhookUrl) => send("create", void 0, { AthleteId: Number(athlete), EventType: event(eventType), WebhookUrl: endpoint(webhookUrl) }), update: (subscriptionId, input) => {
    if (typeof input.active !== "boolean") throw new CloudError("invalid-input");
    return send("update", subscriptionId, { EventType: event(input.eventType), WebhookUrl: endpoint(input.webhookUrl), Active: input.active });
  }, remove: (subscriptionId) => send("remove", subscriptionId) });
  return client;
}
function createTrainingPeaksUploadLogClient(options) {
  const origin = root(options.environment), auth = headers(options.accessToken);
  if (!options.grantedScopes.includes("file:write") || typeof options.request !== "function" || typeof options.authorize !== "function") throw new CloudError("forbidden");
  return Object.freeze({ async status(trackingId, version = 4) {
    const key = tracking(trackingId);
    if (version !== 3 && version !== 4) throw new CloudError("invalid-input");
    await options.authorize(key);
    return sanitize((await options.request({ url: origin + "/v" + version + "/status/" + key, headers: auth, numericMode: "lossless-integers" })).data);
  } });
}
export {
  createTrainingPeaksSubscriptionAdmin,
  createTrainingPeaksUploadLogClient
};
