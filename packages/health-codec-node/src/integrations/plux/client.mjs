import { spawn } from "node:child_process";
import { isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import { pluxControls } from "./controls.mjs";
const leases = new Set(),
  codes = new Set([
    "input",
    "schema",
    "capacity",
    "busy",
    "closed",
    "aborted",
    "deadline",
    "backend",
    "backend-missing",
    "backend-version",
    "overflow",
    "disconnected",
    "ownership",
    "unsupported",
  ]);
export class PluxError extends Error {
  constructor(code) {
    super(`PLUX ${code}`);
    this.code = code;
    this.name = "PluxError";
  }
}
const bound = (v, d, min, max) => {
  v ??= d;
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new PluxError("input");
  return v;
};
const text = (v, max = 4096) =>
  typeof v === "string" &&
  v.length > 0 &&
  v.length <= max &&
  !/[\x00-\x1f\x7f]/.test(v);
const unsigned = (v) =>
  (typeof v === "bigint" && v >= 0n && v <= 18446744073709551615n) ||
  (Number.isSafeInteger(v) && v >= 0);
const sameReplayHeader = (a, b) =>
  a.baseFreq === b.baseFreq &&
  BigInt(a.nFrames) === BigInt(b.nFrames) &&
  Object.keys(a.startTime).every((k) => a.startTime[k] === b.startTime[k]) &&
  a.sources.length === b.sources.length &&
  a.sources.every((s, i) =>
    ["port", "chMask", "nBits", "freqDivisor"].every(
      (k) => s[k] === b.sources[i][k],
    ),
  );
function selector(p) {
  if (
    !text(p, 256) ||
    !(
      /^(?:(?:BTH|BLE)?(?:[0-9A-F]{2}:){5}[0-9A-F]{2}|COM[1-9]\d*|USB\d*)$/i.test(
        p,
      ) ||
      (/^\/dev\/[A-Za-z0-9_./-]+$/.test(p) && !p.split("/").includes(".."))
    )
  )
    throw new PluxError("input");
  return p.startsWith("/dev/")
    ? p
    : p.replace(/^(?:BTH|BLE)/i, "").toLowerCase();
}
export function pluxAcquisition(input) {
  if (
    !input ||
    typeof input !== "object" ||
    !Array.isArray(input.sources) ||
    !input.sources.length ||
    input.sources.length > 16
  )
    throw new PluxError("input");
  const baseFreq = input.baseFreq,
    ports = new Set(),
    columns = [];
  if (
    typeof baseFreq !== "number" ||
    !Number.isFinite(baseFreq) ||
    baseFreq <= 0 ||
    baseFreq > 100000
  )
    throw new PluxError("input");
  const sources = input.sources.map((s) => {
    if (!s || typeof s !== "object") throw new PluxError("input");
    const port = bound(s.port, undefined, 1, 255),
      freqDivisor = bound(s.freqDivisor, 1, 1, 65535),
      nBits = s.nBits ?? 16,
      chMask = bound(s.chMask, 1, 1, 255);
    if (
      ports.has(port) ||
      ![8, 16].includes(nBits) ||
      (port <= 8 && chMask !== 1)
    )
      throw new PluxError("input");
    ports.add(port);
    if (baseFreq / freqDivisor <= 0) throw new PluxError("input");
    for (let channel = 0; channel < 8; channel++)
      if (chMask & (1 << channel))
        columns.push({
          index: columns.length,
          port,
          channel,
          freqDivisor,
          nBits,
          sampleRateHz: baseFreq / freqDivisor,
          unit: "adc-count",
        });
    return Object.freeze({ port, freqDivisor, nBits, chMask });
  });
  if (columns.length > 64) throw new PluxError("capacity");
  return Object.freeze({
    baseFreq,
    sources: Object.freeze(sources),
    columns: Object.freeze(columns.map(Object.freeze)),
  });
}
/** Native calendar fields;never route through host epoch/timezone conversion. */
export function pluxCalendar(t) {
  if (!t || typeof t !== "object" || Array.isArray(t))
    throw new PluxError("input");
  const startTime = {};
  const limits = {
    year: [1, 9999],
    month: [1, 12],
    day: [1, 31],
    hour: [0, 23],
    minute: [0, 59],
    second: [0, 59],
    microsecond: [0, 999999],
    fold: [0, 1],
  };
  for (const [k, [min, max]] of Object.entries(limits))
    startTime[k] = bound(t[k], undefined, min, max);
  const leap =
    startTime.year % 4 === 0 &&
    (startTime.year % 100 !== 0 || startTime.year % 400 === 0);
  if (
    startTime.day >
    [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][
      startTime.month - 1
    ]
  )
    throw new PluxError("input");
  if (!(
    t.utcOffsetSeconds === null ||
    (Number.isFinite(t.utcOffsetSeconds) &&
      Math.abs(t.utcOffsetSeconds) < 86400)
  ))
    throw new PluxError("input");
  startTime.utcOffsetSeconds = t.utcOffsetSeconds;
  return Object.freeze(startTime);
}
/** Snapshot only the source/header fields used to match a fresh native session. */
export function replaySelection(session) {
  if (!session || typeof session !== "object") throw new PluxError("input");
  const startTime = pluxCalendar(session.startTime);
  const n = session.nFrames;
  if (!unsigned(n)) throw new PluxError("input");
  const acquisition = pluxAcquisition(session);
  return Object.freeze({
    header: Object.freeze({
      startTime: Object.freeze(startTime),
      nFrames: n,
      baseFreq: acquisition.baseFreq,
      sources: acquisition.sources,
    }),
    acquisition,
  });
}
export const pluxRequirements = Object.freeze({
  runtime:
    "Explicit Python>=3.10 and ABI-matched host-supplied PLUX Python extension",
  referenceSdkVersion: "1.10",
  implicitDownloads: false,
  browserNative: false,
  threading:
    "One native-call owner thread in an isolated process;stdin thread never calls SDK",
});
/** One selected SDK device/process. No scan,global OpenSignals control or backend installation. Mutations require explicit methods. */
export async function connectPlux(input) {
  if (
    !input ||
    !text(input.pythonPath) ||
    !isAbsolute(input.pythonPath) ||
    !text(input.modulePath) ||
    !isAbsolute(input.modulePath)
  )
    throw new PluxError("input");
  if (
    input.signal !== undefined &&
    (!input.signal ||
      typeof input.signal.aborted !== "boolean" ||
      typeof input.signal.addEventListener !== "function" ||
      typeof input.signal.removeEventListener !== "function")
  )
    throw new PluxError("input");
  const o = {
      ...input,
      expected: input.expected ? { ...input.expected } : undefined,
    },
    key = selector(o.path),
    deviceClass = o.deviceClass ?? "SignalsDev",
    version = o.expectedSdkVersion ?? "1.10";
  if (
    !["SignalsDev", "MemoryDev"].includes(deviceClass) ||
    !/^\d+\.\d+(?:\.\d+)?$/.test(version) ||
    (o.expected &&
      Object.entries(o.expected).some(
        ([k, v]) =>
          !["uid", "productID", "fwVersion", "hwVersion"].includes(k) ||
          (k === "uid"
            ? !text(v, 256)
            : !Number.isSafeInteger(v) || v < 0 || v > 65535),
      ))
  )
    throw new PluxError("input");
  const timeout = bound(o.timeoutMs, 15000, 1, 300000),
    closeTimeout = bound(o.closeTimeoutMs, 2000, 10, 30000),
    maxFrames = bound(o.maxBufferedFrames, 8192, 1, 65536),
    maxEvents = bound(o.maxBufferedEvents, 256, 1, 4096),
    maxWireBytes = bound(o.maxWireBytes, 8388608, 4096, 33554432),
    receiveTimeoutMs = bound(o.receiveTimeoutMs, 250, 10, 1000);
  if (o.signal?.aborted) throw new PluxError("aborted");
  if (leases.has(key)) throw new PluxError("ownership");
  leases.add(key);
  let child;
  try {
    child = spawn(
      o.pythonPath,
      [
        "-I",
        "-B",
        "-u",
        fileURLToPath(new URL("./bridge.py", import.meta.url)),
      ],
      {
        cwd: tmpdir(),
        windowsHide: true,
        shell: false,
        stdio: ["pipe", "pipe", "ignore"],
      },
    );
  } catch {
    leases.delete(key);
    throw new PluxError("backend-missing");
  }
  let phase = "opening",
    terminal,
    pending,
    closing,
    backend,
    properties,
    acquisition,
    replay,
    replayHeader,
    active = false,
    previous,
    epoch = 0,
    id = 0,
    head = Buffer.alloc(4),
    headAt = 0,
    body,
    at = 0,
    exited = false,
    noNativeAttempt = false;
  let resolveReady, rejectReady, resolveExit;
  const ready = new Promise((r, j) => {
      resolveReady = r;
      rejectReady = j;
    }),
    exit = new Promise((r) => (resolveExit = r));
  void ready.catch(() => {});
  const bootDeadline = performance.now() + timeout,
    bootTimer = setTimeout(() => fault("deadline"), timeout);
  const aborted = () => fault("aborted");
  o.signal?.addEventListener("abort", aborted, { once: true });
  const finishPending = (e, v) => {
    const p = pending;
    if (!p) return;
    pending = undefined;
    clearTimeout(p.timer);
    e ? p.reject(e) : p.resolve(v);
  };
  function send(value) {
    const bytes = encodeHealthWire(value, {
        maxBytes: 1048576,
        maxNodes: 4096,
        maxDepth: 32,
      }),
      prefix = Buffer.alloc(4);
    prefix.writeUInt32LE(bytes.length);
    child.stdin.write(Buffer.concat([prefix, bytes]));
  }
  function issue(operation, args = {}, ms = timeout, permitClose = false) {
    if (phase !== "ready" && !(permitClose && phase === "closing"))
      return Promise.reject(terminal ?? new PluxError("closed"));
    if (pending) return Promise.reject(new PluxError("busy"));
    if (
      replay &&
      !replay.ended &&
      !["startReplay", "takeReplay", "stop", "close"].includes(operation)
    )
      return Promise.reject(new PluxError("busy"));
    return new Promise((resolve, reject) => {
      const requestId = ++id,
        deadline = performance.now() + ms,
        timer = setTimeout(() => {
          finishPending(new PluxError("deadline"));
          fault("deadline");
        }, ms);
      pending = { id: requestId, operation, deadline, timer, resolve, reject };
      try {
        send({ id: requestId, operation, ...args });
      } catch {
        finishPending(new PluxError("input"));
        fault("input");
      }
    });
  }
  function close(error, uncertain = false) {
    if (closing) return closing;
    const normal = !uncertain && (!error || error.code === "aborted");
    terminal ??= error ?? new PluxError("closed");
    phase = "closing";
    clearTimeout(bootTimer);
    o.signal?.removeEventListener("abort", aborted);
    rejectReady(terminal);
    let done, resolveClose;
    closing = new Promise((r) => (resolveClose = r));
    let receipt;
    const finish = (forced) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      phase = "closed";
      active = false;
      if (exited && (!forced || noNativeAttempt)) leases.delete(key);
      head = Buffer.alloc(0);
      body = undefined;
      resolveClose({
        forced,
        processExited: exited,
        stopReturned: receipt?.stopReturned ?? false,
        closeReturned: receipt?.closeReturned ?? false,
        internalRecordingStopped: false,
        replayReturned: receipt?.replayReturned ?? false,
        replayCancelled: receipt?.replayCancelled ?? false,
      });
    };
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish(true);
    }, closeTimeout);
    Promise.resolve()
      .then(async () => {
        if (normal && !pending && backend) {
          try {
            const closingRequest = issue(
              "close",
              {},
              Math.max(1, Math.floor(closeTimeout / 2)),
              true,
            );
            child.stdin.end();
            receipt = await closingRequest;
          } catch {}
        } else finishPending(terminal);
        child.stdin.destroy();
        if (!receipt && child.exitCode === null) child.kill("SIGKILL");
        await exit;
        finish(!receipt && !noNativeAttempt);
      })
      .catch(() => finish(true));
    return closing;
  }
  function fault(code) {
    terminal ??= new PluxError(codes.has(code) ? code : "backend");
    const uncertain = !!pending;
    finishPending(terminal);
    void close(terminal, uncertain);
  }
  child.on("error", (e) => {
    noNativeAttempt = e.code === "ENOENT";
    exited = true;
    resolveExit();
    fault(noNativeAttempt ? "backend-missing" : "backend");
  });
  child.on("close", () => {
    exited = true;
    resolveExit();
    if (phase !== "closing" && phase !== "closed") fault("backend");
  });
  child.stdin.on("error", () => fault("backend"));
  child.stdout.on("error", () => fault("backend"));
  child.stdout.on("data", (chunk) => {
    if (phase === "closed") return;
    let cursor = 0;
    try {
      while (cursor < chunk.length) {
        if (headAt < 4) {
          const n = Math.min(4 - headAt, chunk.length - cursor);
          chunk.copy(head, headAt, cursor, cursor + n);
          cursor += n;
          headAt += n;
          if (headAt < 4) continue;
          const nBytes = head.readUInt32LE();
          if (!nBytes || nBytes > maxWireBytes) throw new PluxError("capacity");
          body = Buffer.alloc(nBytes);
          at = 0;
        }
        const n = Math.min(body.length - at, chunk.length - cursor);
        chunk.copy(body, at, cursor, cursor + n);
        at += n;
        cursor += n;
        if (at < body.length) continue;
        const message = decodeHealthWire(body, {
          maxBytes: maxWireBytes,
          maxNodes: 4096,
          maxDepth: 32,
        });
        headAt = 0;
        body = undefined;
        if (message?.type === "failed") {
          if (message.nativeAttempted === false) noNativeAttempt = true;
          fault(message.code);
          return;
        }
        if (phase === "opening") {
          if (performance.now() >= bootDeadline)
            throw new PluxError("deadline");
          if (
            message?.type !== "ready" ||
            message.backend?.kind !== "plux-python" ||
            message.backend.version !== version ||
            !message.properties ||
            typeof message.properties !== "object" ||
            selector(message.properties.path) !== key
          )
            throw new PluxError("schema");
          backend = Object.freeze({ ...message.backend });
          properties = Object.freeze({ ...message.properties });
          phase = "ready";
          clearTimeout(bootTimer);
          resolveReady();
        } else {
          if (
            !pending ||
            message?.type !== "reply" ||
            message.id !== pending.id
          )
            throw new PluxError("schema");
          if (performance.now() >= pending.deadline)
            throw new PluxError("deadline");
          if (message.error !== undefined) {
            if (!["busy", "unsupported", "ownership"].includes(message.error))
              throw new PluxError("schema");
            finishPending(new PluxError(message.error));
          } else finishPending(undefined, message.value);
        }
      }
    } catch (e) {
      fault(e instanceof PluxError ? e.code : "schema");
    }
  });
  send({
    modulePath: o.modulePath,
    path: o.path,
    expectedSdkVersion: version,
    deviceClass,
    expected: o.expected,
    maxBufferedFrames: maxFrames,
    maxBufferedEvents: maxEvents,
    maxWireBytes,
    receiveTimeoutMs,
  });
  try {
    await ready;
  } catch (e) {
    await close(e);
    throw e;
  }
  const memory = (name) => {
    if (deviceClass !== "MemoryDev")
      return Promise.reject(new PluxError("unsupported"));
    if (active && ["getSessions", "getMemoryUsed"].includes(name))
      return Promise.reject(new PluxError("busy"));
    return issue(name);
  };
  return Object.freeze({
    ...pluxControls({
      issue,
      state: () => ({ active, deviceClass }),
      close: () => close(),
      ErrorType: PluxError,
      calendar: pluxCalendar,
      acquisition: pluxAcquisition,
      fault: () => fault("schema"),
    }),
    get closed() {
      return phase === "closed" || phase === "closing";
    },
    backend,
    properties,
    diagnostics: () => ({
      phase,
      active,
      acquisition,
      replay,
      code: terminal?.code,
    }),
    close: () => close(),
    async start(input) {
      const config = pluxAcquisition(input);
      if (active) throw new PluxError("busy");
      const result = await issue("start", {
        acquisition: { baseFreq: config.baseFreq, sources: config.sources },
      });
      if (phase !== "ready") throw terminal ?? new PluxError("closed");
      if (
        result?.started !== true ||
        result.channelCount !== config.columns.length
      ) {
        fault("schema");
        throw new PluxError("schema");
      }
      acquisition = config;
      replay = undefined;
      replayHeader = undefined;
      active = true;
      previous = undefined;
      epoch++;
      return result;
    },
    async stop() {
      const r = await issue("stop");
      active = false;
      if (replay)
        replay = Object.freeze({
          ...replay,
          ended: true,
          cancelled: r.replayCancelled,
        });
      return r;
    },
    async startReplay(session, options = {}) {
      if (deviceClass !== "MemoryDev") throw new PluxError("unsupported");
      if (active || (replay && !replay.ended)) throw new PluxError("busy");
      if (!options || typeof options !== "object" || Array.isArray(options))
        throw new PluxError("input");
      const selection = replaySelection(session),
        initialFrame = options.initialFrame ?? 0n;
      if (!unsigned(initialFrame)) throw new PluxError("input");
      const r = await issue("startReplay", {
        session: selection.header,
        initialFrame,
        columns: selection.acquisition.columns,
      });
      if (phase !== "ready") throw terminal ?? new PluxError("closed");
      if (r?.prepared !== true || !r.session) {
        fault("schema");
        throw new PluxError("schema");
      }
      try {
        if (
          !sameReplayHeader(selection.header, replaySelection(r.session).header)
        )
          throw new PluxError("schema");
      } catch {
        fault("schema");
        throw new PluxError("schema");
      }
      acquisition = selection.acquisition;
      replayHeader = selection.header;
      replay = Object.freeze({
        session: r.session,
        initialFrame: BigInt(initialFrame),
        ended: false,
        cancelled: false,
      });
      previous = undefined;
      epoch++;
      return replay;
    },
    async read(read = {}) {
      if (!read || typeof read !== "object" || Array.isArray(read))
        throw new PluxError("input");
      const limit = bound(
          read.maxFrames,
          Math.min(256, maxFrames),
          1,
          Math.min(maxFrames, 4096),
        ),
        r = await issue(replay ? "takeReplay" : "take", { maxFrames: limit });
      try {
        if (
          !r ||
          !Number.isSafeInteger(r.frameCount) ||
          r.frameCount < 0 ||
          r.frameCount > limit ||
          !(r.samples instanceof Uint16Array) ||
          !(r.sequences instanceof BigUint64Array) ||
          r.sequences.length !== r.frameCount ||
          r.samples.length !== r.frameCount * r.channelCount ||
          !Array.isArray(r.events) ||
          r.events.length > maxEvents ||
          typeof r.active !== "boolean" ||
          !Number.isSafeInteger(r.bufferedFrames) ||
          r.bufferedFrames < 0 ||
          r.bufferedFrames > maxFrames ||
          !unsigned(r.totalReceivedFrames) ||
          BigInt(r.totalReceivedFrames) < BigInt(r.frameCount) ||
          r.channelCount !== (acquisition?.columns.length ?? 0)
        )
          throw new PluxError("schema");
        if (replay) {
          if (
            !r.replay ||
            r.active ||
            typeof r.replay.ended !== "boolean" ||
            typeof r.replay.cancelled !== "boolean" ||
            (r.replay.cancelled && !r.replay.ended) ||
            (replay.ended && !r.replay.ended) ||
            !r.replay.startTime ||
            Object.keys(replayHeader.startTime).some(
              (k) => r.replay.startTime[k] !== replayHeader.startTime[k],
            ) ||
            !unsigned(r.replay.initialFrame) ||
            BigInt(r.replay.initialFrame) !== replay.initialFrame ||
            !Array.isArray(r.liveEvents) ||
            r.events.length + r.liveEvents.length > maxEvents
          )
            throw new PluxError("schema");
          replay = Object.freeze({
            ...replay,
            ended: r.replay.ended,
            cancelled: r.replay.cancelled,
          });
          r.replay = Object.freeze({
            startTime: replayHeader.startTime,
            initialFrame: replay.initialFrame,
            ended: replay.ended,
            cancelled: replay.cancelled,
          });
        }
        const discontinuities = [];
        for (let i = 0; i < r.sequences.length; i++) {
          const seq = r.sequences[i];
          if (previous !== undefined && seq !== previous + 1n)
            discontinuities.push({
              index: i,
              previous,
              current: seq,
              kind: seq > previous ? "forward-gap" : "non-increasing",
            });
          previous = seq;
        }
        return {
          ...r,
          acquisition,
          epoch,
          discontinuities,
          receivedTimeMs: Date.now(),
          clock: replay
            ? "stored-session-frame-sequence-no-utc"
            : "native-frame-sequence-no-utc",
        };
      } catch (e) {
        fault("schema");
        throw e;
      }
    },
    getProperties: () => issue("getProperties"),
    getSensors: () => issue("getSensors"),
    getBattery: () => issue("getBattery"),
    getNumChannels: () => issue("getNumChannels"),
    getTime: () => memory("getTime"),
    getSchedules: () => memory("getSchedules"),
    getSessions: () => memory("getSessions"),
    getMemoryUsed: () => memory("getMemoryUsed"),
  });
}
