// src/integrations/biostrap/cloud/biostrap-node.mjs
import { connect, constants } from "node:http2";
import { CloudError } from "./helpers.js";
function createBiostrapHttp2Transport(options = {}) {
  const integer = (v, min, max) => {
    if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
    return v;
  };
  const maxConcurrent = integer(options.maxConcurrent ?? 4, 1, 32), maxQueued = integer(options.maxQueued ?? 32, 0, 256), maxResponseBytes = integer(options.maxResponseBytes ?? 1048576, 1, 33554432), timeoutMs = integer(options.timeoutMs ?? 3e4, 50, 12e4), idleTimeoutMs = integer(options.idleTimeoutMs ?? 3e4, 50, 12e4);
  const origins = /* @__PURE__ */ new Set(["https://api.sensorbio.com", "https://auth.sensorbio.com"]);
  if (options.testOrigin !== void 0) {
    let u;
    try {
      u = new URL(options.testOrigin);
    } catch {
      throw new CloudError("invalid-input");
    }
    if (u.protocol !== "https:" || !["127.0.0.1", "[::1]"].includes(u.hostname) || u.href !== u.origin + "/") throw new CloudError("invalid-input");
    if (typeof options.testCa !== "string" || options.testCa.length > 65536) throw new CloudError("invalid-input");
    origins.add(u.origin);
  } else if (options.testCa !== void 0) throw new CloudError("invalid-input");
  const sessions = /* @__PURE__ */ new Map(), pending = [], active = /* @__PURE__ */ new Set();
  let closed = false, connecting = 0;
  function entry(origin) {
    let e = sessions.get(origin);
    if (e && !e.session.closed && !e.session.destroyed && !e.draining) {
      clearTimeout(e.idle);
      return e;
    }
    if (e) throw new CloudError("transient");
    const session = connect(origin, { ALPNProtocols: ["h2"], rejectUnauthorized: true, ...options.testOrigin && origin === new URL(options.testOrigin).origin ? { ca: options.testCa } : {}, settings: { enablePush: false, maxHeaderListSize: 32768 } });
    connecting++;
    e = { session, streams: 0, idle: null, draining: false, connected: false, closed: false };
    sessions.set(origin, e);
    session.on("connect", () => {
      connecting--;
      e.connected = true;
      if (session.alpnProtocol !== "h2") session.destroy();
    });
    session.on("error", () => {
    });
    session.on("goaway", () => {
      e.draining = true;
      if (!e.streams) session.destroy();
    });
    session.on("stream", (stream) => stream.close(constants.NGHTTP2_CANCEL));
    session.on("close", () => {
      e.closed = true;
      clearTimeout(e.idle);
      if (!e.connected) connecting--;
      if (sessions.get(origin) === e) sessions.delete(origin);
    });
    session.setTimeout(timeoutMs, () => session.destroy());
    return e;
  }
  function idle(e) {
    if (e.streams) return;
    if (e.draining || closed) e.session.destroy();
    else {
      e.idle = setTimeout(() => e.session.destroy(), idleTimeoutMs);
      e.idle.unref?.();
    }
  }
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
    const queued = pending.indexOf(job);
    if (queued !== -1) pending.splice(queued, 1);
    active.delete(job);
    if (job.entry) {
      job.entry.streams--;
      idle(job.entry);
    }
    if (error) {
      job.stream?.close(constants.NGHTTP2_CANCEL);
      job.reject(error instanceof CloudError ? error : new CloudError("transient"));
    } else job.resolve(response);
    pump();
  }
  function run(job) {
    if (closed) return finish(job, new CloudError("closed"));
    active.add(job);
    try {
      const e = entry(job.url.origin);
      job.entry = e;
      e.streams++;
      job.stream = e.session.request({ ":method": job.method, ":path": job.url.pathname + job.url.search, ":scheme": "https", ":authority": job.url.host, ...job.headers }, { endStream: job.body === void 0 });
      const chunks = [];
      let bytes = 0, status, headers;
      job.stream.on("response", (h) => {
        try {
          status = Number(h[":status"]);
          if (!Number.isInteger(status) || status < 200 || status > 599) throw new CloudError("protocol");
          headers = new Headers();
          let size = 0;
          for (const [k, v] of Object.entries(h)) {
            if (k.startsWith(":")) continue;
            const values = Array.isArray(v) ? v : [v];
            for (const x of values) {
              size += k.length + String(x).length;
              if (size > 32768) throw new CloudError("capacity");
              if (x !== void 0) headers.append(k, String(x));
            }
          }
          const len = headers.get("content-length");
          if (len !== null && (!/^\d+$/.test(len) || Number(len) > maxResponseBytes)) throw new CloudError("capacity");
        } catch (error) {
          finish(job, error);
        }
      });
      job.stream.on("data", (chunk) => {
        if (job.done) return;
        bytes += chunk.length;
        if (bytes > maxResponseBytes) return finish(job, new CloudError("capacity"));
        chunks.push(chunk);
      });
      job.stream.on("end", () => {
        if (job.done) return;
        try {
          if (job.stream.rstCode) throw new CloudError("transient");
          if (!status || !headers) throw new CloudError("protocol");
          if (headers.get("content-encoding") && !["identity"].includes(headers.get("content-encoding"))) throw new CloudError("protocol");
          const body = Buffer.concat(chunks, bytes);
          if ([204, 205, 304].includes(status) && body.length) throw new CloudError("protocol");
          finish(job, null, new Response([204, 205, 304].includes(status) ? null : body, { status, headers }));
        } catch (error) {
          finish(job, error);
        }
      });
      job.stream.on("error", () => finish(job, new CloudError("transient")));
      job.stream.on("close", () => {
        if (!job.done) finish(job, new CloudError("transient"));
      });
      if (job.body !== void 0) job.stream.end(job.body);
    } catch (error) {
      finish(job, error);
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
    if (!origins.has(url.origin) || url.username || url.password || url.hash || url.href.length > 16384 || init.redirect !== void 0 && init.redirect !== "error" || init.credentials !== void 0 && init.credentials !== "omit") throw new CloudError("invalid-input");
    const method = init.method ?? "GET";
    if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method) || init.body !== void 0 && init.body !== null && typeof init.body !== "string") throw new CloudError("invalid-input");
    const body = init.body === null ? void 0 : init.body;
    if (body !== void 0 && (Buffer.byteLength(body) > 65536 || method === "GET")) throw new CloudError("invalid-input");
    const headers = {};
    new Headers(init.headers).forEach((v, k) => {
      if (k.startsWith(":") || /^(host|cookie|set-cookie|connection|proxy-authorization|proxy-connection|transfer-encoding|upgrade|te|content-length)$/i.test(k)) throw new CloudError("invalid-input");
      headers[k] = v;
    });
    headers["accept-encoding"] = "identity";
    if (Object.keys(headers).length > 32 || Object.entries(headers).reduce((n, [k, v]) => n + k.length + v.length, 0) > 65536) throw new CloudError("invalid-input");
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
  return Object.freeze({ fetch, stats: () => ({ active: active.size, queued: pending.length, sessions: sessions.size, connecting, closed }), async close() {
    if (closed) return;
    closed = true;
    for (const j of [...pending, ...active]) finish(j, new CloudError("closed"));
    const waits = [...sessions.values()].map((e) => new Promise((resolve) => {
      if (e.closed) return resolve();
      e.session.once("close", resolve);
      e.session.destroy();
    }));
    await Promise.all(waits);
  } });
}
export {
  createBiostrapHttp2Transport
};
