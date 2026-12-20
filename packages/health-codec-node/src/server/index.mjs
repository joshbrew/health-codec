import { Worker } from "node:worker_threads";
import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { loadNodeBackend } from "../backends/load.mjs";
import { OptionalBackendError, nodeBackendRequirements } from "../backends/requirements.mjs";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import { HealthRpcError, HealthRpcAdmission } from "health-codec/rpc/types";
import {applyRequiredHealthResources} from './resource-policy.mjs';
export {withRequiredHealthResources} from './resource-policy.mjs';
const bytesError = (code) => encodeHealthWire({ ok: false, error: { code } });
const bound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new TypeError("Invalid server bounds");
  return n;
};
const identity = (s) =>
  typeof s === "string" &&
  s.length > 0 &&
  s.length <= 256 &&
  !/[\x00-\x1f\x7f]/.test(s);
const same = (a, b) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
export const exposeHealthDevice = (device, setup, options = {}) =>
  Object.freeze({ ...options, device, setup });
/** Trusted module factory + host authorization. No network request can supply executable code or native library paths. */
export function createHealthService(options) {
  const moduleUrl = String(options.moduleUrl);
  if (new URL(moduleUrl).protocol !== "file:")
    throw new TypeError("Use a trusted local module URL");
  if (typeof options.authorize !== "function")
    throw new TypeError("Provide host authorization");
  const maxSessions = bound(options.maxSessions ?? 8, 1, 128),
    maxPending = bound(options.maxPending ?? 4, 1, 32),
    timeoutMs = bound(options.timeoutMs ?? 30000, 100, 300000),
    cleanupTimeoutMs = bound(options.cleanupTimeoutMs ?? 3000, 100, 60000),
    idleMs = bound(options.idleMs ?? 60000, 1000, 600000),
    maxStreams = bound(options.maxStreams ?? 4, 1, 32);
  // Pin host resource aliases before any worker starts. Lifecycle replies must
  // never consult a caller-mutated map or release another handle's reservation.
  const resourceKeys = Object.create(null);
  if (options.resourceKeys !== undefined) {
    const source = options.resourceKeys;
    if (!source || typeof source !== "object" ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(source)))
      throw new TypeError("Invalid resource aliases");
    for (const key of Reflect.ownKeys(source)) {
      const descriptor = Object.getOwnPropertyDescriptor(source, key);
      if (typeof key !== "string" || !descriptor.enumerable || !("value" in descriptor))
        throw new TypeError("Invalid resource aliases");
      if (descriptor.value === undefined) continue;
      if (!identity(key) || typeof descriptor.value !== "string" || !descriptor.value.length)
        throw new TypeError("Invalid resource aliases");
      resourceKeys[key] = descriptor.value;
    }
  }
  applyRequiredHealthResources(moduleUrl,resourceKeys);
  Object.freeze(resourceKeys);
  const sessions = new Map(),
    leases = new Map(),
    closing = new Set();
  let closed = false,
    unconfirmedCleanup = false;
  async function grant(auth) {
    let g;
    try {
      g = await options.authorize(auth);
    } catch {
      throw new HealthRpcError("unauthorized");
    }
    if (
      !g ||
      !identity(g.subject) ||
      !identity(g.targetUserId) ||
      !Array.isArray(g.deviceIds) ||
      g.deviceIds.length > 128 ||
      g.deviceIds.some((id) => !identity(id))
    )
      throw new HealthRpcError("unauthorized");
    return {
      subject: g.subject,
      targetUserId: g.targetUserId,
      deviceIds: [...g.deviceIds],
    };
  }
  async function destroy(s) {
    if (s.closing) return s.closing;
    s.closed = true;
    sessions.delete(s.id);
    s.closing = (async () => {
      // Host-selected total cleanup budget;the worker's adapter receipts decide confirmation.
      let confirmed = false;
      let cleanupTimer;
      try {
        await Promise.race([
          new Promise((resolve) => {
            s.cleanup = (clean) => {
              confirmed = clean;
              resolve();
            };
            s.worker.postMessage({ id: 0, command: { operation: "close" } });
          }),
          new Promise((resolve) => {
            cleanupTimer = setTimeout(resolve, cleanupTimeoutMs);
            cleanupTimer.unref();
          }),
        ]);
      } catch {
      } finally {
        clearTimeout(cleanupTimer);
      }
      if (!confirmed) unconfirmedCleanup = true;
      await s.worker.terminate();
      for (const p of s.pending.values()) {
        clearTimeout(p.timer);
        p.reject(new HealthRpcError("closed"));
      }
      s.pending.clear();
      for (const [key, owner] of leases)
        if (owner === s.id) {
          if (confirmed) leases.delete(key);
          else {
            const quarantine = `quarantine:${s.id}`;
            leases.set(key, quarantine);
            // Worker termination/time passing cannot acknowledge a physical/native stop.
            // Retain this resource until the service is intentionally replaced after recovery.
          }
        }
      return { forced: !confirmed };
    })().finally(() => closing.delete(s.closing));
    closing.add(s.closing);
    return s.closing;
  }
  const sweep = setInterval(
    () => {
      for (const s of sessions.values())
        if (!s.pending.size && Date.now() - s.last > idleMs) void destroy(s);
    },
    Math.min(idleMs, 1000),
  );
  sweep.unref();
  function spawn(g) {
    if (closed) throw new HealthRpcError("closed");
    if (sessions.size + closing.size >= maxSessions)
      throw new HealthRpcError("capacity");
    const id = randomBytes(24).toString("base64url"),
      worker = new Worker(new URL("./device-worker.mjs", import.meta.url), {
        workerData: {
          moduleUrl,
          grant: g,
          sessionId: id,
          timeoutMs,
          maxStreams,
        },
        stdout: true,
        stderr: true,
      });
    // Drain private SDK diagnostics without forwarding patient data or credentials to server logs.
    worker.stdout.resume();
    worker.stderr.resume();
    const s = {
      id,
      grant: g,
      worker,
      pending: new Map(),
      admission: new HealthRpcAdmission(maxPending),
      resources: new Map(),
      sequence: 0,
      last: Date.now(),
      closed: false,
    };
    sessions.set(id, s);
    worker.on("message", ({ id, bytes, fatal, cleanup, released }) => {
      if (id === 0) {
        s.cleanup?.(cleanup === true);
        return;
      }
      const p = s.pending.get(id);
      if (!p) return;
      s.pending.delete(id);
      clearTimeout(p.timer);
      s.last = Date.now();
      const key = p.resourceBinding?.key;
      if (released && s.resources.get(p.deviceId) === p.resourceBinding) {
        s.resources.delete(p.deviceId);
        if (leases.get(key) === s.id &&
          ![...s.resources.values()].some(binding => binding.key === key)) leases.delete(key);
      }
      if (fatal) {
        p.reject(
          new HealthRpcError(fatal === "source" ? "source" : "deadline"),
        );
        void destroy(s);
      } else {
        if (p.operation === "list") {
          try {
            const reply = decodeHealthWire(bytes);
            if (reply.ok) s.admission.learn(reply.value);
          } catch {
            p.reject(new HealthRpcError("source"));
            void destroy(s);
            return;
          }
        }
        p.resolve(bytes);
      }
    });
    worker.on("error", () => void destroy(s));
    worker.on("exit", () => {
      void destroy(s);
    });
    return s;
  }
  async function request(auth, sessionId, command, { signal } = {}) {
    if (closed) throw new HealthRpcError("closed");
    const g = await grant(auth);
    if (
      !command ||
      typeof command !== "object" ||
      Array.isArray(command) ||
      typeof command.operation !== "string"
    )
      throw new HealthRpcError("input");
    let s = sessionId ? sessions.get(sessionId) : undefined;
    if (sessionId && !s) throw new HealthRpcError("session");
    if (
      s &&
      (s.grant.subject !== g.subject || s.grant.targetUserId !== g.targetUserId)
    )
      throw new HealthRpcError("forbidden");
    if (command.deviceId && !g.deviceIds.includes(command.deviceId)) {
      if (s) void destroy(s);
      throw new HealthRpcError("forbidden");
    }
    if (!s) {
      if (command.operation !== "list") throw new HealthRpcError("session");
      s = spawn(g);
    }
    if (s.closed) throw new HealthRpcError("closed");
    if (command.operation === "close") {
      await destroy(s);
      return {
        sessionId: s.id,
        bytes: encodeHealthWire({ ok: true, value: undefined }),
      };
    }
    const release = s.admission.acquire(command);
    try {
      const resource =
        command.deviceId && resourceKeys[command.deviceId];
      if (
        resource &&
        ["start", "setup", "beginLogin", "completeLogin"].includes(
          command.operation,
        )
      ) {
        if (leases.has(resource) && leases.get(resource) !== s.id)
          throw new HealthRpcError("busy");
        leases.set(resource, s.id);
        s.resources.set(command.deviceId, { key: resource });
      }
      const active = s;
      const abort = () => void destroy(active);
      if (signal?.aborted) {
        await destroy(active);
        throw new HealthRpcError("closed");
      }
      signal?.addEventListener("abort", abort, { once: true });
      try {
        const bytes = await new Promise((resolve, reject) => {
          const id = ++active.sequence,
            timer = setTimeout(() => {
              reject(new HealthRpcError("deadline"));
              void destroy(active);
            }, timeoutMs + 250);
          timer.unref();
          active.pending.set(id, {
            resolve,
            reject,
            timer,
            deviceId: command.deviceId,
            operation: command.operation,
            resourceBinding: active.resources.get(command.deviceId),
          });
          active.worker.postMessage({ id, command });
        });
        if (active.closed) throw new HealthRpcError("closed");
        let current;
        try {
          current = await grant(auth);
        } catch (error) {
          void destroy(active);
          throw error;
        }
        if (
          current.subject !== g.subject ||
          current.targetUserId !== g.targetUserId ||
          (command.deviceId && !current.deviceIds.includes(command.deviceId))
        ) {
          void destroy(active);
          throw new HealthRpcError("forbidden");
        }
        // A changed allowlist cannot reveal stale list entries or retain removed sources.
        if (
          current.deviceIds.join("\0") !== active.grant.deviceIds.join("\0")
        ) {
          void destroy(active);
          throw new HealthRpcError("forbidden");
        }
        return { sessionId: active.id, bytes };
      } finally {
        signal?.removeEventListener("abort", abort);
      }
    } finally {
      release();
    }
  }
  return Object.freeze({
    request,
    async close() {
      closed = true;
      clearInterval(sweep);
      await Promise.all([...sessions.values()].map(destroy));
      await Promise.all([...closing]);
      return { forced: unconfirmedCleanup };
    },
    stats: () => ({
      sessions: sessions.size,
      pending: [...sessions.values()].reduce((n, s) => n + s.pending.size, 0),
      quarantinedResources: [...leases.values()].filter((owner) =>
        owner.startsWith("quarantine:"),
      ).length,
    }),
  });
}
/** Mount on an existing HTTP(S) server. Authorization is supplied by the host; cookies are not interpreted. */
export function createHealthRequestHandler(service, options = {}) {
  const path = options.path ?? "/health-codec",
    maxBody = bound(options.maxBodyBytes ?? 65536, 1024, 1048576);
  return async (req, res) => {
    if (req.url !== path) return false;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", "application/vnd.health-codec+json");
    const controller = new AbortController();
    const abort = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.on("close", abort);
    try {
      const origin = req.headers.origin;
      if (origin && !(options.allowedOrigins ?? []).includes(origin))
        throw new HealthRpcError("forbidden");
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Expose-Headers", "Health-Codec-Session");
      }
      if (req.method === "OPTIONS") {
        res.setHeader("Access-Control-Allow-Methods", "POST");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "Authorization, Content-Type, Health-Codec-Session",
        );
        res.statusCode = 204;
        res.end();
        return true;
      }
      if (req.method !== "POST") throw new HealthRpcError("input");
      const chunks = [];
      let count = 0;
      for await (const chunk of req) {
        count += chunk.length;
        if (count > maxBody) throw new HealthRpcError("capacity");
        chunks.push(chunk);
      }
      const command = decodeHealthWire(Buffer.concat(chunks), {
          maxBytes: maxBody,
        }),
        result = await service.request(
          { token: bearer(req), transport: "http" },
          req.headers["health-codec-session"],
          command,
          { signal: controller.signal },
        );
      res.setHeader("Health-Codec-Session", result.sessionId);
      res.statusCode = 200;
      res.end(result.bytes);
    } catch (error) {
      res.statusCode = error?.code === "unauthorized" ? 401 : 400;
      res.end(
        bytesError(error instanceof HealthRpcError ? error.code : "input"),
      );
    } finally {
      res.off("close", abort);
    }
    return true;
  };
}
function bearer(req) {
  const header = req.headers.authorization;
  return typeof header === "string" && header.startsWith("Bearer ")
    ? header.slice(7)
    : undefined;
}
/** Request/response socket protocol. Each stream.next is one credit; no native stream is pushed without demand. */
export function attachHealthSockets(server, service, options = {}) {
  const { WebSocketServer } = loadNodeBackend("websocket");
  const wss = new WebSocketServer({
      noServer: true,
      maxPayload: 65536,
      perMessageDeflate: false,
    }),
    path = options.path ?? "/health-codec/socket";
  const upgrade = (req, socket, head) => {
    if (req.url !== path) return;
    if (
      options.allowedHosts &&
      !options.allowedHosts.includes(req.headers.host?.split(":")[0])
    ) {
      socket.destroy();
      return;
    }
    if (
      req.headers.origin &&
      !(options.allowedOrigins ?? []).includes(req.headers.origin)
    ) {
      socket.destroy();
      return;
    }
    if (wss.clients.size >= (options.maxConnections ?? 16)) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws));
  };
  server.on("upgrade", upgrade);
  wss.on("connection", (ws) => {
    let token,
      sessionId,
      pending = 0,
      closed = false;
    const admission = new HealthRpcAdmission(),
      ids = new Set(),
      controller = new AbortController();
    const authTimer = setTimeout(() => ws.terminate(), 5000);
    authTimer.unref();
    ws.on("error", () => ws.terminate());
    ws.on("close", () => {
      closed = true;
      clearTimeout(authTimer);
      controller.abort();
      if (sessionId)
        void service
          .request({ token, transport: "socket" }, sessionId, {
            operation: "close",
          })
          .catch(() => {});
    });
    ws.on("message", async (data) => {
      let id,
        reserved = false,
        release;
      try {
        const message = decodeHealthWire(new Uint8Array(data), {
          maxBytes: 65536,
        });
        id = message?.id;
        if (!Number.isSafeInteger(id) || id < 1 || ids.has(id))
          throw new HealthRpcError("busy");
        if (
          !message.command ||
          typeof message.command !== "object" ||
          typeof message.command.operation !== "string"
        )
          throw new HealthRpcError("input");
        release = admission.acquire(message.command);
        ids.add(id);
        pending++;
        reserved = true;
        if (!sessionId) {
          if (
            pending !== 1 ||
            message.command?.operation !== "list" ||
            typeof message.token !== "string"
          )
            throw new HealthRpcError("unauthorized");
          token = message.token;
        }
        const result = await service.request(
          { token, transport: "socket" },
          sessionId,
          message.command,
          {
            signal: controller.signal,
          },
        );
        sessionId = result.sessionId;
        if (message.command.operation === "list") {
          const reply = decodeHealthWire(result.bytes);
          if (reply.ok) admission.learn(reply.value);
        }
        clearTimeout(authTimer);
        if (!closed) {
          if (ws.bufferedAmount > 16 * 1024 ** 2)
            throw new HealthRpcError("capacity");
          ws.send(
            encodeHealthWire(
              { id, bytes: result.bytes },
              { maxBytes: 16 * 1024 ** 2 },
            ),
          );
        }
      } catch (error) {
        if (!closed)
          ws.send(
            encodeHealthWire({
              id,
              bytes: bytesError(
                error instanceof HealthRpcError ? error.code : "input",
              ),
            }),
          );
      } finally {
        release?.();
        if (reserved) {
          ids.delete(id);
          pending--;
        }
      }
    });
  });
  return {
    async close() {
      server.off("upgrade", upgrade);
      for (const ws of wss.clients) ws.terminate();
      await new Promise((resolve) => wss.close(resolve));
    },
  };
}
/** Single-owner loopback demo. Use createHealthService + your own authorization/TLS for shared or LAN deployments. */
export async function startHealthDemoServer({
  moduleUrl,
  ownerId = "demo-owner",
  port = 0,
  allowedOrigins = [],
  sockets: enableSockets = false,
  ...limits
}) {
  if (!identity(ownerId)) throw new TypeError("Invalid owner");
  if (typeof enableSockets !== "boolean")
    throw new TypeError("Invalid sockets setting");
  if (enableSockets) loadNodeBackend("websocket");
  const token = randomBytes(32).toString("base64url");
  const deviceIds = limits.deviceIds;
  if (!Array.isArray(deviceIds))
    throw new TypeError("Declare supported device IDs");
  const service = createHealthService({
    ...limits,
    moduleUrl,
    authorize: ({ token: provided }) =>
      typeof provided === "string" && same(provided, token)
        ? { subject: ownerId, targetUserId: ownerId, deviceIds }
        : null,
  });
  const handler = createHealthRequestHandler(service, { allowedOrigins });
  const server = createServer((req, res) => {
    const host = req.headers.host;
    if (!host || !["127.0.0.1", "localhost"].includes(host.split(":")[0])) {
      res.writeHead(403).end();
      return;
    }
    void handler(req, res).then((handled) => {
      if (!handled) res.writeHead(404).end();
    });
  });
  server.requestTimeout = 10000;
  server.headersTimeout = 5000;
  server.maxConnections = 32;
  const sockets = enableSockets
    ? attachHealthSockets(server, service, {
        allowedOrigins,
        allowedHosts: ["127.0.0.1", "localhost"],
      })
    : { async close() {} };
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", resolve);
    });
  } catch (error) {
    await sockets.close();
    await service.close();
    throw error;
  }
  return Object.freeze({
    url: `http://127.0.0.1:${server.address().port}/health-codec`,
    token,
    service,
    async close() {
      await sockets.close();
      const receipt = await service.close();
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      return receipt;
    },
  });
}
/** Run HTTP, sockets and their coordinators off the caller thread; per-session acquisition/serialization use child workers. */
export async function startHealthDemoWorker(options) {
  const cleanupTimeoutMs = bound(options.cleanupTimeoutMs ?? 3000, 100, 60000);
  const worker = new Worker(
    new URL("./host-worker.mjs", import.meta.url),
    {
      workerData: { ...options, moduleUrl: String(options.moduleUrl) },
      stdout: true,
      stderr: true,
    },
  );
  worker.stdout.resume();
  worker.stderr.resume();
  let closed = false,
    closePromise,
    statsPending;
  const ready = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      void worker.terminate();
      reject(new HealthRpcError("deadline"));
    }, 5000);
    const finish = (error, value) => {
      clearTimeout(timer);
      worker.off("message", message);
      worker.off("error", errorHandler);
      worker.off("exit", exitHandler);
      if (error) reject(error);
      else resolve(value);
    };
    const message = (m) => {
      if (m.type === "ready") finish(undefined, m);
      else if (m.type === "failed") {
        void worker.terminate();
        finish(
          Object.hasOwn(nodeBackendRequirements, m.backend) &&
            ["BACKEND_MISSING", "BACKEND_LOAD_FAILED"].includes(m.code)
            ? new OptionalBackendError(m.backend, m.code)
            : new HealthRpcError("source"),
        );
      }
    };
    const errorHandler = () => finish(new HealthRpcError("source")),
      exitHandler = () => finish(new HealthRpcError("closed"));
    worker.on("message", message);
    worker.once("error", errorHandler);
    worker.once("exit", exitHandler);
  });
  worker.on("error", () => {
    closed = true;
    statsPending?.reject(new HealthRpcError("closed"));
  });
  worker.on("exit", () => {
    closed = true;
    statsPending?.reject(new HealthRpcError("closed"));
  });
  worker.on("message", (m) => {
    if (m.type === "stats" && statsPending) {
      clearTimeout(statsPending.timer);
      statsPending.resolve(m.value);
      statsPending = undefined;
    }
  });
  return Object.freeze({
    url: ready.url,
    token: ready.token,
    stats() {
      if (closed) return Promise.reject(new HealthRpcError("closed"));
      if (statsPending) return Promise.reject(new HealthRpcError("busy"));
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          statsPending = undefined;
          reject(new HealthRpcError("deadline"));
        }, 1000);
        statsPending = { resolve, reject, timer };
        worker.postMessage("stats");
      });
    },
    close() {
      if (closePromise) return closePromise;
      closePromise = (async () => {
        if (closed) {
          await worker.terminate();
          return { forced: true };
        }
        closed = true;
        let forced = true;
        let closeTimer, closeMessage;
        await Promise.race([
          new Promise((resolve) => {
            const message = (m) => {
              if (m.type === "closed") {
                forced = m.forced !== false;
                worker.off("message", message);
                resolve();
              }
            };
            worker.on("message", message);
            closeMessage = message;
            worker.postMessage("close");
          }),
          new Promise((resolve) => {
            closeTimer = setTimeout(resolve, cleanupTimeoutMs + 2000);
            closeTimer.unref();
          }),
        ]);
        clearTimeout(closeTimer);
        if (closeMessage) worker.off("message", closeMessage);
        await worker.terminate();
        return { forced };
      })();
      return closePromise;
    },
  });
}
