// src/integrations/google-health/cloud/google-health-admin.ts
import { CloudError } from "./helpers.js";
import { googleHealthDataTypes } from "./google-health.js";
function text(v, max = 8192) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function segment(v) {
  const s = text(v, 63);
  if (!/^[A-Za-z0-9-]+$/.test(s)) throw new CloudError("invalid-input");
  return s;
}
function page(input) {
  const size = input.pageSize ?? 50;
  if (!Number.isSafeInteger(size) || size < 1 || size > 1e3) throw new CloudError("invalid-input");
  const q = new URLSearchParams({ pageSize: String(size) });
  if (input.pageToken) q.set("pageToken", text(input.pageToken));
  return q;
}
function types(values) {
  if (!Array.isArray(values) || !values.length || values.length > 44 || new Set(values).size !== values.length || values.some((t) => !Object.hasOwn(googleHealthDataTypes, t) || !googleHealthDataTypes[t].webhook)) throw new CloudError("invalid-input");
  return [...values];
}
function configuration(c) {
  let u;
  try {
    u = new URL(c.endpointUri);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (u.protocol !== "https:" || u.username || u.password || u.hash || u.search || !Array.isArray(c.configs) || !c.configs.length || c.configs.length > 44) throw new CloudError("invalid-input");
  const seen = /* @__PURE__ */ new Set();
  return { endpointUri: u.href, endpointAuthorization: { secret: text(c.authorizationSecret, 512) }, subscriberConfigs: c.configs.map((x) => {
    if (!["AUTOMATIC", "MANUAL"].includes(x.policy)) throw new CloudError("invalid-input");
    const list = types(x.dataTypes);
    for (const t of list) {
      if (seen.has(t)) throw new CloudError("invalid-input");
      seen.add(t);
    }
    return { dataTypes: list, subscriptionCreatePolicy: x.policy };
  }) };
}
function createGoogleHealthAdminClient(options) {
  const project = text(options.projectNumber, 32), access = text(options.accessToken, 16384);
  if (!/^[1-9][0-9]{0,31}$/.test(project) || /\s/.test(access) || typeof options.request !== "function") throw new CloudError("invalid-input");
  const root = "projects/" + project;
  const sanitize = (v) => {
    if (Array.isArray(v)) return v.map(sanitize);
    if (v && typeof v === "object") {
      const out = /* @__PURE__ */ Object.create(null);
      for (const [k, x] of Object.entries(v)) if (!["endpointAuthorization", "access_token", "refresh_token", "secret"].includes(k)) out[k] = sanitize(x);
      return out;
    }
    return v;
  };
  const send = async (path, method = "GET", body) => sanitize((await options.request({ url: "https://health.googleapis.com/v4/" + path, method, headers: { authorization: "Bearer " + access, accept: "application/json", ...body ? { "content-type": "application/json" } : {} }, ...body ? { body: JSON.stringify(body) } : {}, allowEmptyResponse: method === "DELETE", numericMode: "lossless-integers" })).data);
  const subscriber = (value) => root + "/subscribers/" + segment(value);
  const client = Object.freeze({
    subscribers: Object.freeze({ list: (input = {}) => send(root + "/subscribers?" + page(input)), create(value, c) {
      const key = segment(value);
      if (!/^[a-z][a-z0-9-]{2,34}[a-z0-9]$/.test(key)) throw new CloudError("invalid-input");
      return send(root + "/subscribers?" + new URLSearchParams({ subscriberId: key }), "POST", configuration(c));
    }, update(value, c) {
      const name = subscriber(value);
      return send(name + "?updateMask=endpointUri,subscriberConfigs,endpointAuthorization", "PATCH", { name, ...configuration(c) });
    }, remove: (value, force = false) => {
      if (typeof force !== "boolean") throw new CloudError("invalid-input");
      return send(subscriber(value) + "?force=" + force, "DELETE");
    } }),
    subscriptions: Object.freeze({ list(value, input = {}) {
      const q = page(input);
      if (input.healthUserId) q.set("filter", 'user = "users/' + segment(input.healthUserId) + '"');
      return send(subscriber(value) + "/subscriptions?" + q);
    }, create(value, healthUserId, dataTypes, subscriptionId) {
      const q = new URLSearchParams();
      if (subscriptionId !== void 0) {
        const key = segment(subscriptionId);
        if (!/^[a-z][a-z0-9-]{2,34}[a-z0-9]$/.test(key)) throw new CloudError("invalid-input");
        q.set("subscriptionId", key);
      }
      return send(subscriber(value) + "/subscriptions" + (q.size ? "?" + q : ""), "POST", { user: "users/" + segment(healthUserId), dataTypes: types(dataTypes) });
    }, update(value, subscriptionId, healthUserId, dataTypes) {
      const name = subscriber(value) + "/subscriptions/" + segment(subscriptionId);
      return send(name + "?updateMask=dataTypes", "PATCH", { name, user: "users/" + segment(healthUserId), dataTypes: types(dataTypes) });
    }, remove: (value, subscriptionId) => send(subscriber(value) + "/subscriptions/" + segment(subscriptionId), "DELETE") })
  });
  return client;
}
export {
  createGoogleHealthAdminClient
};
