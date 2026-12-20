// src/integrations/dexcom/cloud/dexcom-node.mjs
import { Agent, request } from "node:https";
import { CloudError } from "./helpers.js";
function createDexcomTlsTransport(options = {}) {
  const integer = (v, min, max) => {
    if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
    return v;
  };
  const maxConcurrent = integer(options.maxConcurrent ?? 2, 1, 16), maxQueued = integer(options.maxQueued ?? 16, 0, 128), maxResponseBytes = integer(options.maxResponseBytes ?? 1048576, 1, 4194304), timeoutMs = integer(options.timeoutMs ?? 3e4, 50, 12e4);
  const origins = /* @__PURE__ */ new Set(["https://sandbox-api.dexcom.com", "https://api.dexcom.com", "https://api.dexcom.eu", "https://api.dexcom.jp"]);
  let testOrigin;
  if (options.testOrigin !== void 0) {
    let u;
    try {
      u = new URL(options.testOrigin);
    } catch {
      throw new CloudError("invalid-input");
    }
    if (u.protocol !== "https:" || !["127.0.0.1", "[::1]"].includes(u.hostname) || u.href !== u.origin + "/" || typeof options.testCa !== "string" || !options.testCa.length || options.testCa.length > 65536) throw new CloudError("invalid-input");
    testOrigin = u.origin;
    origins.add(testOrigin);
  } else if (options.testCa !== void 0) throw new CloudError("invalid-input");
  const agent = new Agent({ keepAlive: true, minVersion: "TLSv1.3", maxVersion: "TLSv1.3", maxSockets: maxConcurrent, maxTotalSockets: maxConcurrent, maxFreeSockets: maxConcurrent, timeout: timeoutMs, maxCachedSessions: 16 }), pending = [], active = /* @__PURE__ */ new Set();
  let closed = false;
  function pump() {
    while (!closed && active.size < maxConcurrent && pending.length) {
      const job = pending.shift();
      if (!job.done) run(job);
    }
  }
  function finish(job, error, response) {
    if (job.done) return;
    job.done = true;
    clearTimeout(job.timer);
    job.signal?.removeEventListener("abort", job.abort);
    const i = pending.indexOf(job);
    if (i !== -1) pending.splice(i, 1);
    active.delete(job);
    if (error) {
      job.response?.destroy();
      job.request?.destroy();
      job.reject(error instanceof CloudError ? error : new CloudError("transient"));
    } else job.resolve(response);
    pump();
  }
  function run(job) {
    active.add(job);
    try {
      const req = request(job.url, { agent, method: job.method, headers: job.headers, minVersion: "TLSv1.3", maxVersion: "TLSv1.3", rejectUnauthorized: true, maxHeaderSize: 32768, ...job.url.origin === testOrigin ? { ca: options.testCa } : {} }, (res) => {
        job.response = res;
        const chunks = [];
        let bytes = 0;
        try {
          const n = res.headers["content-length"];
          if (n !== void 0 && (!/^\d+$/.test(n) || Number(n) > maxResponseBytes)) throw new CloudError("capacity");
          if (res.headers["content-encoding"] && res.headers["content-encoding"] !== "identity") throw new CloudError("protocol");
        } catch (e) {
          finish(job, e);
          return;
        }
        res.on("data", (chunk) => {
          if (job.done) return;
          bytes += chunk.length;
          if (bytes > maxResponseBytes) return finish(job, new CloudError("capacity"));
          chunks.push(chunk);
        });
        res.on("error", () => finish(job, new CloudError("transient")));
        res.on("aborted", () => finish(job, new CloudError("transient")));
        res.on("end", () => {
          if (job.done) return;
          try {
            if (!res.complete || !res.statusCode) throw new CloudError("protocol");
            const headers = new Headers();
            for (let i = 0; i < res.rawHeaders.length; i += 2) headers.append(res.rawHeaders[i], res.rawHeaders[i + 1]);
            finish(job, null, new Response([204, 205, 304].includes(res.statusCode) ? null : Buffer.concat(chunks, bytes), { status: res.statusCode, headers }));
          } catch (e) {
            finish(job, e);
          }
        });
      });
      job.request = req;
      req.on("error", () => finish(job, new CloudError("transient")));
      req.end(job.body);
    } catch (e) {
      finish(job, e);
    }
  }
  async function fetch(input, init = {}) {
    if (closed) throw new CloudError("closed");
    if (typeof input !== "string" && !(input instanceof URL)) throw new CloudError("invalid-input");
    let url;
    try {
      url = new URL(input);
    } catch {
      throw new CloudError("invalid-input");
    }
    const method = init.method ?? "GET";
    if (!origins.has(url.origin) || url.username || url.password || url.hash || url.href.length > 8192 || init.redirect !== void 0 && init.redirect !== "error" || init.credentials !== void 0 && init.credentials !== "omit" || !["GET", "POST"].includes(method) || init.body !== void 0 && init.body !== null && typeof init.body !== "string") throw new CloudError("invalid-input");
    if (url.origin !== testOrigin && !(method === "POST" && url.pathname === "/v3/oauth2/token" || method === "GET" && /^\/v3\/users\/self\/(egvs|events|calibrations|alerts|devices|dataRange)$/.test(url.pathname))) throw new CloudError("forbidden");
    const body = init.body ?? void 0;
    if (body !== void 0 && (method !== "POST" || Buffer.byteLength(body) > 65536)) throw new CloudError("invalid-input");
    const headers = {};
    try {
      new Headers(init.headers).forEach((v, k) => {
        if (/^(host|cookie|set-cookie|connection|proxy-authorization|proxy-connection|transfer-encoding|upgrade|te|content-length)$/i.test(k) || k.startsWith(":")) throw new CloudError("invalid-input");
        headers[k] = v;
      });
    } catch (e) {
      throw e instanceof CloudError ? e : new CloudError("invalid-input");
    }
    headers["accept-encoding"] = "identity";
    if (Object.keys(headers).length > 32 || Object.entries(headers).reduce((n, [k, v]) => n + k.length + v.length, 0) > 32768) throw new CloudError("invalid-input");
    if (init.signal?.aborted) throw new CloudError("closed");
    if (active.size >= maxConcurrent && pending.length >= maxQueued) throw new CloudError("capacity");
    return new Promise((resolve, reject) => {
      const job = { url, method, headers, body, signal: init.signal, resolve, reject, done: false };
      job.abort = () => finish(job, new CloudError("closed"));
      job.timer = setTimeout(() => finish(job, new CloudError("deadline")), timeoutMs);
      job.signal?.addEventListener("abort", job.abort, { once: true });
      pending.push(job);
      pump();
    });
  }
  const sockets = (m) => Object.values(m).reduce((n, list) => n + list.length, 0);
  return Object.freeze({ fetch, stats: () => ({ active: active.size, queued: pending.length, sockets: sockets(agent.sockets), idleSockets: sockets(agent.freeSockets), closed }), async close() {
    if (closed) return;
    closed = true;
    for (const j of [...pending, ...active]) finish(j, new CloudError("closed"));
    agent.destroy();
  } });
}
export {
  createDexcomTlsTransport
};
