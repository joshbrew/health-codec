// src/integrations/biostrap/cloud/biostrap-admin.ts
import { CloudError as CloudError2 } from "./helpers.js";

// src/integrations/biostrap/cloud/biostrap-data.ts
import { CloudError } from "./helpers.js";
var biostrapRedactedKeys = Object.freeze(["access_token", "refresh_token", "client_secret", "authorization", "api_key", "apikey", "password", "repeat_password", "token", "sdk_token", "sdk_key", "activation_code", "invite_link", "invitation_link"]);
function sanitizeBiostrapData(v, depth = 0) {
  if (depth > 32) throw new CloudError("capacity");
  if (Array.isArray(v)) return v.map((x) => sanitizeBiostrapData(x, depth + 1));
  if (v && typeof v === "object") {
    const out = /* @__PURE__ */ Object.create(null);
    for (const [k, x] of Object.entries(v)) if (!biostrapRedactedKeys.includes(k.toLowerCase())) out[k] = sanitizeBiostrapData(x, depth + 1);
    return out;
  }
  if (typeof v === "string" && /^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      let changed = !!(u.username || u.password);
      u.username = "";
      u.password = "";
      for (const k of [...u.searchParams.keys()]) if (biostrapRedactedKeys.includes(k.toLowerCase()) || /signature|credential|security-token|^sig$/i.test(k)) {
        u.searchParams.delete(k);
        changed = true;
      }
      return changed ? u.href : v;
    } catch {
    }
  }
  return v;
}

// src/integrations/biostrap/cloud/biostrap-admin.ts
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError2("invalid-input");
  return v;
}
function id(v) {
  const s = text(v, 128);
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new CloudError2("invalid-input");
  return s;
}
function integer(v, min = 1, max = 86400) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError2("invalid-input");
  return v;
}
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError2("protocol");
  return v;
}
function credential(v) {
  const s = text(v, 16384);
  if (/\s/.test(s)) throw new CloudError2("invalid-input");
  return s;
}
function timestamp(v) {
  const s = text(v, 64);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/.test(s) || !Number.isFinite(Date.parse(s)) || (/* @__PURE__ */ new Date(s.slice(0, 19) + "Z")).toISOString().slice(0, 19) !== s.slice(0, 19)) throw new CloudError2("invalid-input");
  return s;
}
function createBiostrapExportClient(options) {
  const key = credential(options.apiKey);
  if (typeof options.request !== "function" || typeof options.authorize !== "function" || options.legacyEvoAccess !== true) throw new CloudError2("invalid-input");
  const headers = { authorization: "APIKey " + key, accept: "application/json" };
  const client = Object.freeze({
    async requestRaw(input) {
      if (!Array.isArray(input.userIds) || !input.userIds.length || input.userIds.length > 10 || new Set(input.userIds).size !== input.userIds.length) throw new CloudError2("invalid-input");
      const users = input.userIds.map(id), email = text(input.targetEmail, 254), from = timestamp(input.from), to = timestamp(input.to);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (Date.parse(to) <= Date.parse(from) || Date.parse(to) - Date.parse(from) > 7 * 864e5) || input.anonymizeIds !== void 0 && typeof input.anonymizeIds !== "boolean") throw new CloudError2("invalid-input");
      for (const [v, allowed] of [[input.sensors, ["ppg", "accel", "gyro"]], [input.formats, ["csv", "parquet"]]]) if (!Array.isArray(v) || !v.length || v.length > allowed.length || new Set(v).size !== v.length || v.some((x) => !allowed.includes(x))) throw new CloudError2("invalid-input");
      const exportRequest = Object.freeze({ userIds: Object.freeze(users), targetEmail: email, from, to, sensors: Object.freeze([...input.sensors]), formats: Object.freeze([...input.formats]), anonymizeIds: input.anonymizeIds ?? true });
      await options.authorize({ action: "request", export: exportRequest });
      const q = new URLSearchParams({ target_email: email, start_time: from, end_time: to, user_ids: users.join(","), data_to_download: exportRequest.sensors.join(","), output_file_formats: exportRequest.formats.join(","), anonymize_ids: String(exportRequest.anonymizeIds) }), raw = sanitizeBiostrapData((await options.request({ url: "https://api.sensorbio.com/v1/organizations/data-download/raw/send-request?" + q, method: "POST", headers, numericMode: "lossless-integers" })).data);
      id(object(raw).job_id);
      return raw;
    },
    async status(jobId) {
      const job = id(jobId);
      await options.authorize({ action: "status", jobId: job });
      const raw = sanitizeBiostrapData((await options.request({ url: "https://api.sensorbio.com/v1/organizations/job-status?" + new URLSearchParams({ job_id: job }), headers, numericMode: "lossless-integers" })).data);
      if (id(object(raw).job_id) !== job) throw new CloudError2("protocol");
      return raw;
    }
  });
  return client;
}
function createBiostrapSdkTokenClient(options) {
  const organization = id(options.organizationId), auth = options.authentication;
  if (!auth || !["sdk-key", "organization-key"].includes(auth.kind) || typeof options.request !== "function" || typeof options.authorize !== "function") throw new CloudError2("invalid-input");
  const key = credential(auth.key), headers = { authorization: (auth.kind === "sdk-key" ? "SDKKey " : "APIKey ") + key, "content-type": "application/json", accept: "application/json" };
  return Object.freeze({ async mint(input) {
    const principal = id(input.principalId), body = {};
    if (input.expiresInSeconds !== void 0) body.expires_in_seconds = integer(input.expiresInSeconds);
    if (input.sdkKeyId !== void 0) {
      if (auth.kind !== "organization-key") throw new CloudError2("invalid-input");
      body.sdk_key_id = id(input.sdkKeyId);
    }
    await options.authorize(principal);
    const raw = object((await options.request({ url: "https://api.sensorbio.com/sdk/v1/token", method: "POST", headers, body: JSON.stringify(body), numericMode: "lossless-integers" })).data);
    if (id(raw.organization_id) !== organization) throw new CloudError2("forbidden");
    const token = credential(raw.sdk_token), expiry = timestamp(raw.expires_at), seconds = integer(raw.expires_in_seconds), now = integer((options.clock ?? Date.now)(), 1, Number.MAX_SAFE_INTEGER);
    if (Date.parse(expiry) <= now || Date.parse(expiry) > now + 864e5) throw new CloudError2("protocol");
    return { sdkToken: token, organizationId: organization, sdkKeyId: id(raw.sdk_key_id), expiresAt: expiry, expiresInSeconds: seconds, singleUse: true };
  } });
}
export {
  createBiostrapExportClient,
  createBiostrapSdkTokenClient
};
