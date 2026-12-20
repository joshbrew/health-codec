import {
  Glasses3Error,
  type Glasses3Client,
  type Glasses3Options,
  type Glasses3Response,
  type Glasses3Signal,
  type Glasses3JsonObject,
  type Glasses3Subscription,
  type Glasses3ObjectDescription,
} from "./types.js";
import type { Glasses3Signals } from "./api-types.js";
import { utf8Length } from "../../files/binary.js";
import { parseBoundedJson } from "../../files/json.js";
import {
  g3Integer,
  g3Parse,
  g3Entry,
  g3Args,
  g3Action,
  g3Value,
  g3Signal,
  g3Property,
  g3Object,
  g3ObjectPath,
} from "./wire.js";
const sockets = new WeakSet<object>();
/** Explicit native connection. Device registration is inert;this function opens one selected standard WebSocket. */
export async function connectGlasses3(
  input: Glasses3Options,
): Promise<Glasses3Client> {
  const options = { ...input },
    timeout = g3Integer(options.timeoutMs ?? 5000, 1, 120000),
    closeTimeout = g3Integer(options.closeTimeoutMs ?? 2000, 1, 30000),
    maxBytes = g3Integer(options.maxMessageBytes ?? 1048576, 256, 8388608),
    maxPending = g3Integer(options.maxPendingRequests ?? 16, 1, 128),
    maxSubs = g3Integer(options.maxSubscriptions ?? 32, 1, 128),
    maxSend = g3Integer(options.maxSendBytes ?? 65536, 256, 1048576),
    maxFlight = g3Integer(options.maxInFlightSignals ?? 64, 1, 256),
    maxFlightBytes = g3Integer(
      options.maxInFlightSignalBytes ?? 8388608,
      1024,
      67108864,
    );
  let url: URL;
  try {
    url = new URL(options.url);
  } catch {
    throw new Glasses3Error("input");
  }
  if (
    !["ws:", "wss:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !url.hostname
  )
    throw new Glasses3Error("input");
  if (options.signal?.aborted) throw new Glasses3Error("aborted");
  const factory =
      options.socketFactory ??
      ((url, protocol) => new WebSocket(url, protocol)),
    socket = factory(url.href, "g3api");
  if (
    !socket ||
    typeof socket !== "object" ||
    sockets.has(socket) ||
    socket.readyState !== 0 ||
    socket.url !== url.href ||
    typeof socket.send !== "function" ||
    typeof socket.close !== "function" ||
    typeof socket.addEventListener !== "function" ||
    typeof socket.removeEventListener !== "function"
  )
    throw new Glasses3Error("ownership");
  sockets.add(socket);
  let closed = false,
    opened = false,
    nextId = 0,
    ignored = 0,
    inFlight = 0,
    inFlightBytes = 0,
    httpPending = 0,
    closing: Promise<{ forced: boolean }> | undefined,
    closeResolve: ((v: { forced: boolean }) => void) | undefined,
    closeTimer: ReturnType<typeof setTimeout> | undefined;
  const life = new AbortController(),
    failures = new Set<(e: Glasses3Error) => void>(),
    pending = new Map<
      number,
      {
        resolve: (v: Glasses3Response<unknown>) => void;
        reject: (e: unknown) => void;
        timer: ReturnType<typeof setTimeout>;
        abort?: () => void;
        signal?: AbortSignal;
        validate: (v: unknown) => void;
        accepted?: (v: unknown) => void;
      }
    >(),
    subscriptions = new Map<
      number,
      { path: string; handler: (v: Glasses3Signal) => void | Promise<void> }
    >(),
    paths = new Set<string>();
  let openResolve!: () => void, openReject!: (e: unknown) => void;
  const ready = new Promise<void>((a, b) => {
    openResolve = a;
    openReject = b;
  });
  const cleanupPending = (
    p: typeof pending extends Map<number, infer P> ? P : never,
  ) => {
    clearTimeout(p.timer);
    if (p.abort) p.signal?.removeEventListener("abort", p.abort);
  };
  const cleanListeners = () => {
    socket.removeEventListener("open", onOpen);
    socket.removeEventListener("message", onMessage);
    socket.removeEventListener("error", onError);
    socket.removeEventListener("close", onClose);
    options.signal?.removeEventListener("abort", onAbort);
  };
  function finish(forced: boolean) {
    if (closeTimer) clearTimeout(closeTimer);
    cleanListeners();
    closeResolve?.({ forced });
  }
  function closeWith(error: Glasses3Error): Promise<{ forced: boolean }> {
    if (closing) return closing;
    closed = true;
    life.abort();
    clearTimeout(openTimer);
    openReject(error);
    for (const p of pending.values()) {
      cleanupPending(p);
      p.reject(error);
    }
    pending.clear();
    subscriptions.clear();
    paths.clear();
    failures.clear();
    closing = new Promise((resolve) => {
      closeResolve = resolve;
    });
    if (socket.readyState === 3) finish(false);
    else {
      closeTimer = setTimeout(() => {
        socket.removeEventListener("message", onMessage);
        socket.removeEventListener("error", onError);
        options.signal?.removeEventListener("abort", onAbort);
        closeResolve?.({ forced: true });
      }, closeTimeout);
      try {
        socket.close(1000);
      } catch {
        /* The open handler retries close for a late opening connecting socket. */
      }
    }
    return closing;
  }
  function fail(error: unknown) {
    const e =
      error instanceof Glasses3Error ? error : new Glasses3Error("transport");
    for (const cb of [...failures]) {
      try {
        cb(e);
      } catch {}
    }
    void closeWith(e);
  }
  function onOpen() {
    if (closed) {
      try {
        socket.close(1000);
      } catch {}
      return;
    }
    if (socket.protocol !== "g3api") {
      fail(new Glasses3Error("transport"));
      return;
    }
    opened = true;
    clearTimeout(openTimer);
    openResolve();
  }
  function onError() {
    fail(new Glasses3Error("transport"));
  }
  function onClose() {
    if (!closed) fail(new Glasses3Error("closed"));
    finish(false);
  }
  function onAbort() {
    fail(new Glasses3Error("aborted"));
  }
  function onMessage(event: Event) {
    if (closed) return;
    try {
      const raw = g3Parse((event as MessageEvent).data, maxBytes),
        text = (event as MessageEvent).data as string;
      if (Object.hasOwn(raw, "id")) {
        const id = raw.id;
        if (
          !Number.isSafeInteger(id) ||
          typeof id !== "number" ||
          id < 1 ||
          id > nextId
        )
          throw new Glasses3Error("format");
        const p = pending.get(id);
        if (!p) {
          ignored++;
          return;
        }
        pending.delete(id);
        cleanupPending(p);
        if (
          Object.hasOwn(raw, "signal") ||
          (Object.hasOwn(raw, "body") && Object.hasOwn(raw, "error"))
        ) {
          p.reject(new Glasses3Error("format"));
          throw new Glasses3Error("format");
        }
        if (Object.hasOwn(raw, "error")) {
          if (
            !Number.isSafeInteger(raw.error) ||
            typeof raw.error !== "number" ||
            typeof raw.message !== "string"
          ) {
            p.reject(new Glasses3Error("format"));
            throw new Glasses3Error("format");
          }
          p.reject(
            new Glasses3Error("remote", {
              code: raw.error,
              message: raw.message,
            }),
          );
          return;
        }
        if (!Object.hasOwn(raw, "body")) {
          p.reject(new Glasses3Error("format"));
          throw new Glasses3Error("format");
        }
        try {
          p.validate(raw.body);
          p.accepted?.(raw.body);
          p.resolve({ data: raw.body, raw, text });
        } catch (e) {
          p.reject(e);
          throw e;
        }
      } else if (Object.hasOwn(raw, "signal") && Object.hasOwn(raw, "body")) {
        const id = raw.signal;
        if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 0)
          throw new Glasses3Error("format");
        const sub = subscriptions.get(id);
        if (!sub) {
          ignored++;
          return;
        }
        const e = g3Entry(sub.path, "signal");
        g3Signal(e, raw.body);
        const signalBytes = text.length * 8 + 1024;
        if (
          inFlight >= maxFlight ||
          inFlightBytes + signalBytes > maxFlightBytes
        )
          throw new Glasses3Error("capacity");
        inFlight++;
        inFlightBytes += signalBytes;
        let result;
        try {
          result = sub.handler({
            path: sub.path,
            signalId: id,
            body: raw.body,
            raw,
            text,
          } as Glasses3Signal);
        } catch (e) {
          inFlight--;
          inFlightBytes -= signalBytes;
          throw e;
        }
        Promise.resolve(result).then(
          () => {
            inFlight--;
            inFlightBytes -= signalBytes;
          },
          (e) => {
            inFlight--;
            inFlightBytes -= signalBytes;
            fail(e);
          },
        );
      } else throw new Glasses3Error("format");
    } catch (e) {
      fail(e);
    }
  }
  const openTimer = setTimeout(
    () => fail(new Glasses3Error("deadline")),
    timeout,
  );
  socket.addEventListener("open", onOpen);
  socket.addEventListener("message", onMessage);
  socket.addEventListener("error", onError);
  socket.addEventListener("close", onClose);
  options.signal?.addEventListener("abort", onAbort, { once: true });
  if (options.signal?.aborted) onAbort();
  try {
    await ready;
  } catch (e) {
    await closeWith(
      e instanceof Glasses3Error ? e : new Glasses3Error("transport"),
    );
    throw e;
  }
  const request = (
    path: string,
    method: "GET" | "POST",
    body: unknown,
    validate: (v: unknown) => void,
    signal?: AbortSignal,
    accepted?: (v: unknown) => void,
  ): Promise<Glasses3Response<unknown>> => {
    if (closed || !opened || socket.readyState !== 1)
      return Promise.reject(new Glasses3Error("closed"));
    if (signal?.aborted) return Promise.reject(new Glasses3Error("aborted"));
    if (pending.size + httpPending >= maxPending)
      return Promise.reject(new Glasses3Error("capacity"));
    const id = ++nextId;
    if (!Number.isSafeInteger(id))
      return Promise.reject(new Glasses3Error("capacity"));
    let text: string;
    try {
      text = JSON.stringify({
        path,
        method,
        id,
        ...(method === "POST" ? { body } : {}),
      });
      g3Parse(text, maxBytes);
      if (
        !Number.isFinite(socket.bufferedAmount) ||
        socket.bufferedAmount < 0 ||
        utf8Length(text) + socket.bufferedAmount > maxSend
      )
        throw new Glasses3Error("capacity");
    } catch (e) {
      return Promise.reject(e);
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
          () => fail(new Glasses3Error("deadline")),
          timeout,
        ),
        p = {
          resolve,
          reject,
          timer,
          validate,
          accepted,
          signal,
          abort: signal ? () => fail(new Glasses3Error("aborted")) : undefined,
        };
      pending.set(id, p);
      if (p.abort) signal!.addEventListener("abort", p.abort, { once: true });
      try {
        socket.send(text);
      } catch (e) {
        fail(e);
      }
    });
  };
  const http = async (path: string, signal?: AbortSignal) => {
    if (closed) throw new Glasses3Error("closed");
    if (signal?.aborted) throw new Glasses3Error("aborted");
    if (pending.size + httpPending >= maxPending)
      throw new Glasses3Error("capacity");
    httpPending++;
    const controller = new AbortController(),
      abort = () => controller.abort(),
      timer = setTimeout(abort, timeout);
    life.signal.addEventListener("abort", abort, { once: true });
    signal?.addEventListener("abort", abort, { once: true });
    try {
      const endpoint = new URL(path, url);
      endpoint.protocol = url.protocol === "wss:" ? "https:" : "http:";
      const response = await (options.fetch ?? globalThis.fetch)(endpoint, {
        signal: controller.signal,
        redirect: "error",
        credentials: "omit",
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => {});
        throw new Glasses3Error("remote", {
          code: response.status,
          message: response.statusText,
        });
      }
      const reader = response.body?.getReader(),
        chunks: Uint8Array[] = [];
      let total = 0;
      if (reader)
        try {
          for (;;) {
            const r = await reader.read();
            if (r.done) break;
            total += r.value.byteLength;
            if (total > maxBytes) throw new Glasses3Error("capacity");
            chunks.push(new Uint8Array(r.value));
          }
        } finally {
          await reader.cancel().catch(() => {});
          reader.releaseLock();
        }
      const data = new Uint8Array(total);
      let at = 0;
      for (const chunk of chunks) {
        data.set(chunk, at);
        at += chunk.byteLength;
      }
      return { data, contentType: response.headers.get("content-type") };
    } catch (e) {
      if (controller.signal.aborted)
        throw new Glasses3Error(
          signal?.aborted || life.signal.aborted ? "aborted" : "deadline",
        );
      throw e;
    } finally {
      httpPending--;
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
      signal?.removeEventListener("abort", abort);
    }
  };
  const client: Glasses3Client = {
    get closed() {
      return closed;
    },
    get: (path, opts) => {
      const e = g3Entry(path, "property");
      return request(
        path,
        "GET",
        undefined,
        (v) => g3Property(e, v),
        opts?.signal,
      ) as never;
    },
    set: (path, value, opts) => {
      const e = g3Entry(path, "property");
      if (!e.writable) throw new Glasses3Error("input");
      g3Property(e, value);
      return request(
        path,
        "POST",
        value,
        (v) => g3Value("boolean", v),
        opts?.signal,
      ) as never;
    },
    call: (path, args, opts) => {
      const e = g3Entry(path, "action");
      g3Args(e, args);
      return request(
        path,
        "POST",
        args,
        (v) => g3Action(e, v),
        opts?.signal,
      ) as never;
    },
    async subscribe(path, handler, opts) {
      const e = g3Entry(path, "signal");
      if (typeof handler !== "function") throw new Glasses3Error("input");
      if (paths.has(path)) throw new Glasses3Error("busy");
      if (paths.size >= maxSubs) throw new Glasses3Error("capacity");
      paths.add(path);
      let signalId = -1;
      try {
        await request(
          path,
          "POST",
          null,
          (v) => {
            if (
              typeof v !== "number" ||
              !Number.isSafeInteger(v) ||
              v < 0 ||
              subscriptions.has(v)
            )
              throw new Glasses3Error("format");
          },
          opts?.signal,
          (v) => {
            signalId = v as number;
            subscriptions.set(signalId, {
              path,
              handler: handler as (v: Glasses3Signal) => void | Promise<void>,
            });
          },
        );
      } catch (err) {
        paths.delete(path);
        throw err;
      }
      let stopping: Promise<Glasses3Response<boolean>> | undefined;
      return {
        path,
        signalId,
        stop() {
          if (stopping) return stopping;
          subscriptions.delete(signalId);
          stopping = request(path, "POST", signalId, (v) => {
            g3Value("boolean", v);
            if (v !== true) throw new Glasses3Error("remote");
          })
            .then((r) => {
              paths.delete(path);
              return r as Glasses3Response<boolean>;
            })
            .catch((error) => {
              fail(error);
              throw error;
            });
          return stopping;
        },
      } as Glasses3Subscription<typeof path>;
    },
    async describe(path, opts) {
      g3ObjectPath(path);
      const result = await http("/rest" + path + "?help=true", opts?.signal),
        text = new TextDecoder("utf-8", { fatal: true }).decode(result.data),
        data = parseBoundedJson(
          text,
          32768,
          32,
          (code) => new Glasses3Error(code),
          { unsafeIntegers: "bigint" },
        );
      if (
        !g3Object(data) ||
        !g3Object(data.properties) ||
        !g3Object(data.actions) ||
        !g3Object(data.signals) ||
        !Array.isArray(data.children) ||
        data.children.some((v) => typeof v !== "string")
      )
        throw new Glasses3Error("format");
      return { data: data as unknown as Glasses3ObjectDescription, text };
    },
    downloadLogs: (opts) => http("/logs", opts?.signal),
    onFailure(cb) {
      if (closed) throw new Glasses3Error("closed");
      failures.add(cb);
      return () => failures.delete(cb);
    },
    stats: () =>
      Object.freeze({
        pendingRequests: pending.size + httpPending,
        subscriptions: paths.size,
        inFlightSignals: inFlight,
        ignoredMessages: ignored,
      }),
    close: () => closeWith(new Glasses3Error("closed")),
  };
  return Object.freeze(client);
}
