import { spawn } from "node:child_process";
import { isAbsolute, win32 } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { createSource } from "health-codec";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import {
  LabChartError,
  labChartInteger,
  validateLabChartMapping,
  labChartSourceDevice,
} from "health-codec/local/powerlab";
const leases = new Set(),
  codes = new Set([
    "input",
    "format",
    "capacity",
    "busy",
    "closed",
    "aborted",
    "deadline",
    "ownership",
    "backend-missing",
    "backend-version",
    "backend",
    "unsupported",
  ]);
const text = (s, empty = false) =>
  typeof s === "string" &&
  s.length <= 4096 &&
  (empty || s.length > 0) &&
  !/[\x00-\x1f]/.test(s);
const pathKey = (s) => win32.normalize(s).toLowerCase();
const number = (n) => typeof n === "number" && Number.isFinite(n) && n > 0;
const error = (e) =>
  e instanceof LabChartError ? e : new LabChartError("format");
function pin(o) {
  if (
    !o ||
    !text(o.pythonExecutable) ||
    !isAbsolute(o.pythonExecutable) ||
    !text(o.documentFullName) ||
    !win32.isAbsolute(o.documentFullName) ||
    !Array.isArray(o.channels) ||
    !o.channels.length ||
    o.channels.length > 64 ||
    new Set(o.channels).size !== o.channels.length
  )
    throw new LabChartError("input");
  const channels = Object.freeze(
      o.channels.map((c) => labChartInteger(c, 1, 1024)),
    ),
    source = createSource(o.source),
    args = o.pythonArgs ?? [];
  if (
    !Array.isArray(args) ||
    args.length > 16 ||
    args.some(
      (s) => typeof s !== "string" || s.length > 16384 || s.includes("\0"),
    )
  )
    throw new LabChartError("input");
  for (const s of Object.values(source))
    if (!text(s)) throw new LabChartError("input");
  const mode = o.mode ?? "record-snapshot",
    events = o.events ?? false,
    ticks = labChartInteger(o.ticksPerRead ?? 256, 1, 4096),
    maxValues = labChartInteger(o.maxValues ?? 16384, 1, 16384);
  if (
    !["record-snapshot", "follow-record"].includes(mode) ||
    typeof events !== "boolean" ||
    ticks * channels.length > maxValues
  )
    throw new LabChartError("input");
  if (
    o.signal !== undefined &&
    (!o.signal ||
      typeof o.signal.aborted !== "boolean" ||
      typeof o.signal.addEventListener !== "function" ||
      typeof o.signal.removeEventListener !== "function")
  )
    throw new LabChartError("input");
  return Object.freeze({
    pythonExecutable: o.pythonExecutable,
    pythonArgs: Object.freeze([...args]),
    documentFullName: o.documentFullName,
    channels,
    source,
    recordNumber: labChartInteger(o.recordNumber, 1),
    startTick: labChartInteger(o.startTick ?? 1, 1),
    mode,
    events,
    ticksPerRead: ticks,
    maxValues,
    maxBufferedEvents: labChartInteger(o.maxBufferedEvents ?? 256, 1, 1024),
    maxEventBytes: labChartInteger(o.maxEventBytes ?? 1048576, 4096, 1048576),
    timeoutMs: labChartInteger(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeoutMs: labChartInteger(o.closeTimeoutMs ?? 2000, 1, 30000),
  });
}
/** Explicit isolated Python/pywin32 STA. Attaches only to the already-running LabChart8 COM application and pinned open document.
 * One operation, no prefetch/no control/retry/reconnect. No dependency is installed or downloaded. */
export async function openLabChart(input) {
  const o = pin(input),
    signal = input.signal,
    key = pathKey(o.documentFullName);
  if (signal?.aborted) throw new LabChartError("aborted");
  if (leases.has(key)) throw new LabChartError("ownership");
  leases.add(key);
  let child;
  try {
    child = spawn(
      o.pythonExecutable,
      [
        ...o.pythonArgs,
        "-u",
        "-B",
        fileURLToPath(new URL("./bridge.py", import.meta.url)),
      ],
      {
        cwd: tmpdir(),
        windowsHide: true,
        shell: false,
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
  } catch {
    leases.delete(key);
    throw new LabChartError("backend-missing");
  }
  let closed = false,
    finishedClose = false,
    exited = false,
    pending,
    closing,
    lastFailure,
    id = 0,
    lateId,
    closeId,
    closeReceipt,
    calls = 0,
    receivedBytes = 0,
    stderrBytes = 0,
    cursor = o.startTick,
    lastSequence = 0;
  let exitResolve;
  const exit = new Promise((r) => (exitResolve = r));
  let header = Buffer.alloc(4),
    headAt = 0,
    body,
    bodyAt = 0;
  const finish = (e, value) => {
    if (!pending) return;
    const p = pending;
    pending = undefined;
    clearTimeout(p.timer);
    if (e) p.reject(e);
    else p.resolve(value);
  };
  const write = (message) => {
    const bytes = encodeHealthWire(message, {
        maxBytes: 65536,
        maxNodes: 4096,
        maxDepth: 32,
      }),
      h = Buffer.alloc(4);
    h.writeUInt32LE(bytes.length);
    child.stdin.write(Buffer.concat([h, Buffer.from(bytes)]), (e) => {
      if (e && !closed) fail(new LabChartError("backend"));
    });
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    signal?.removeEventListener("abort", abort);
    lateId = pending?.id;
    finish(lastFailure ?? new LabChartError("closed"));
    closing = new Promise((resolve) => {
      let forced = false,
        done = false;
      const result = () => ({
        forced,
        processExited: exited,
        eventSinkClosed: closeReceipt?.eventSinkClosed ?? false,
        applicationClosed: false,
        acquisitionStopped: false,
        ...(lastFailure
          ? {
              failure: {
                code: lastFailure.code,
                ...(lastFailure.hresult === undefined
                  ? {}
                  : { hresult: lastFailure.hresult }),
              },
            }
          : {}),
      });
      const finishClose = () => {
        if (done) return;
        done = true;
        finishedClose = true;
        clearTimeout(timer);
        header = Buffer.alloc(0);
        body = undefined;
        resolve(result());
      };
      const timer = setTimeout(() => {
        forced = true;
        child.kill("SIGKILL");
        finishClose();
      }, o.closeTimeoutMs);
      exit.then(finishClose);
      if (!exited) {
        try {
          closeId = ++id;
          write({ id: closeId, method: "close" });
          child.stdin.end();
        } catch {
          forced = true;
          child.kill("SIGKILL");
        }
      } else finishClose();
    });
    return closing;
  };
  const fail = (e) => {
    lastFailure ??= error(e);
    finish(lastFailure);
    void close();
  };
  const abort = () => fail(new LabChartError("aborted"));
  signal?.addEventListener("abort", abort, { once: true });
  const issue = (method, args = {}, options = {}) => {
    if (closed)
      return Promise.reject(lastFailure ?? new LabChartError("closed"));
    if (pending) return Promise.reject(new LabChartError("busy"));
    if (options.signal?.aborted)
      return Promise.reject(new LabChartError("aborted"));
    return new Promise((resolve, reject) => {
      const n = ++id,
        until = performance.now() + o.timeoutMs,
        timer = setTimeout(
          () => fail(new LabChartError("deadline")),
          o.timeoutMs,
        );
      pending = { id: n, until, timer, resolve, reject };
      calls++;
      try {
        write({
          id: n,
          method,
          ...(method === "init" ? { options: args } : { args }),
        });
      } catch (e) {
        fail(e);
      }
    });
  };
  child.on("error", (e) => {
    if (!child.pid) {
      exited = true;
      leases.delete(key);
      exitResolve();
    }
    fail(
      new LabChartError(e.code === "ENOENT" ? "backend-missing" : "backend"),
    );
  });
  child.on("close", () => {
    exited = true;
    leases.delete(key);
    exitResolve();
    if (!closed) fail(new LabChartError("backend"));
  });
  child.stdin.on("error", () => {
    if (!closed) fail(new LabChartError("backend"));
  });
  child.stdout.on("error", () => {
    if (!closed) fail(new LabChartError("backend"));
  });
  child.stderr.on("data", (b) => {
    stderrBytes += b.length;
  });
  child.stderr.on("error", () => {});
  child.stdout.on("data", (bytes) => {
    if (exited || finishedClose) return;
    receivedBytes += bytes.length;
    let at = 0;
    try {
      while (at < bytes.length) {
        if (headAt < 4) {
          const n = Math.min(4 - headAt, bytes.length - at);
          bytes.copy(header, headAt, at, at + n);
          headAt += n;
          at += n;
          if (headAt < 4) continue;
          const size = header.readUInt32LE();
          if (!size || size > 8388608) throw new LabChartError("capacity");
          body = Buffer.alloc(size);
          bodyAt = 0;
        }
        const n = Math.min(body.length - bodyAt, bytes.length - at);
        bytes.copy(body, bodyAt, at, at + n);
        bodyAt += n;
        at += n;
        if (bodyAt < body.length) continue;
        const m = decodeHealthWire(body, {
          maxBytes: 8388608,
          maxNodes: 8192,
          maxDepth: 32,
        });
        headAt = 0;
        body = undefined;
        if (closing) {
          if (
            m?.id === closeId &&
            m.value &&
            typeof m.value.eventSinkClosed === "boolean"
          )
            closeReceipt = m.value;
          else if (m?.id !== lateId && m?.id !== closeId)
            throw new LabChartError("format");
          continue;
        }
        if (m?.type === "failed" && m.error)
          throw new LabChartError(
            codes.has(m.error.code) ? m.error.code : "backend",
            Number.isSafeInteger(m.error.hresult) ? m.error.hresult : undefined,
          );
        if (!pending || !m || m.id !== pending.id)
          throw new LabChartError("format");
        if (performance.now() >= pending.until)
          throw new LabChartError("deadline");
        if (m.error) {
          throw new LabChartError(
            codes.has(m.error.code) ? m.error.code : "backend",
            Number.isSafeInteger(m.error.hresult) ? m.error.hresult : undefined,
          );
        }
        if (!Object.hasOwn(m, "value")) throw new LabChartError("format");
        finish(undefined, m.value);
      }
    } catch (e) {
      fail(e);
    }
  });
  const document = (v) => {
    if (
      !v ||
      !text(v.FullName) ||
      pathKey(v.FullName) !== key ||
      !text(v.Name, true) ||
      typeof v.IsSampling !== "boolean"
    )
      throw new LabChartError("ownership");
    labChartInteger(v.NumberOfChannels, 0, 1024);
    labChartInteger(v.NumberOfRecords);
    return v;
  };
  const checkSource = (v) => {
    if (!v || Object.entries(o.source).some(([k, x]) => v[k] !== x))
      throw new LabChartError("ownership");
  };
  const range = (v, request) => {
    if (
      !v ||
      !v.request ||
      v.request.dataType !== 0 ||
      Object.entries(request).some(([k, x]) => v.request[k] !== x) ||
      !Array.isArray(v.result) ||
      v.result.length > o.maxValues ||
      v.result.some((n) => typeof n !== "number")
    )
      throw new LabChartError("format");
    return v;
  };
  const checked = async (method, args, validate) => {
    const value = await issue(method, args);
    try {
      return validate(value);
    } catch (e) {
      fail(e);
      throw lastFailure;
    }
  };
  const {
    pythonExecutable,
    pythonArgs,
    timeoutMs,
    closeTimeoutMs,
    ...nativeOptions
  } = o;
  let descriptor;
  try {
    descriptor = await checked("init", nativeOptions, (v) => {
      if (
        !v ||
        v.pywin32Version !== "312" ||
        v.events !== o.events ||
        !Array.isArray(v.pythonVersion) ||
        v.pythonVersion[0] !== 3
      )
        throw new LabChartError("backend-version");
      document(v.document);
      labChartInteger(v.snapshotTicks);
      if (
        Math.max(...o.channels) > v.document.NumberOfChannels ||
        o.recordNumber > v.document.NumberOfRecords
      )
        throw new LabChartError("input");
      return Object.freeze({
        ...v,
        document: Object.freeze({ ...v.document }),
        pythonVersion: Object.freeze([...v.pythonVersion]),
      });
    });
    if (signal?.aborted) {
      abort();
      throw lastFailure;
    }
  } catch (e) {
    await close();
    throw e;
  }
  return Object.freeze({
    descriptor,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    stats: () =>
      Object.freeze({
        calls,
        receivedBytes,
        stderrBytes,
        closed,
        processExited: exited,
      }),
    close,
    inspect: () => checked("inspect", {}, document),
    getRecordLength: async (recordNumber) => {
      labChartInteger(recordNumber, 1);
      return checked("length", { recordNumber }, (v) => labChartInteger(v));
    },
    getRecordSecsPerTick: async (recordIndex) => {
      labChartInteger(recordIndex);
      return checked("seconds", { recordIndex }, (v) => {
        if (!number(v)) throw new LabChartError("format");
        return v;
      });
    },
    getChannelData: async (request) => {
      if (!request) throw new LabChartError("input");
      const args = {
        channelNumber: labChartInteger(request.channelNumber, 1, 1024),
        recordNumber: labChartInteger(request.recordNumber, 1),
        startTick: labChartInteger(request.startTick, 1),
        tickCount: labChartInteger(request.tickCount, 1, 4096),
      };
      return checked("range", args, (v) => range(v, args));
    },
    read: async () => {
      const v = await checked("read", {}, (v) => {
        if (v === null) return v;
        if (v?.kind === "end") return v;
        if (
          v?.kind !== "waveform" ||
          v.recordNumber !== o.recordNumber ||
          v.startTick !== cursor ||
          v.mode !== o.mode ||
          typeof v.done !== "boolean" ||
          !number(v.secondsPerTick) ||
          !Array.isArray(v.channels) ||
          v.channels.length !== o.channels.length
        )
          throw new LabChartError("format");
        checkSource(v.source);
        document(v.documentBefore);
        document(v.documentAfter);
        labChartInteger(v.tickCount, 1, o.ticksPerRead);
        let total = 0;
        v.channels.forEach((c, i) => {
          if (
            c?.channelNumber !== o.channels[i] ||
            !(c.values instanceof Float64Array) ||
            !(c.values.buffer instanceof ArrayBuffer) ||
            (total += c.values.length) > o.maxValues
          )
            throw new LabChartError("format");
          range(c.raw, {
            channelNumber: c.channelNumber,
            recordNumber: v.recordNumber,
            startTick: v.startTick,
            tickCount: v.tickCount,
          });
          if (
            c.values.length !== c.raw.result.length ||
            c.raw.result.some((n, j) => !Object.is(n, c.values[j]))
          )
            throw new LabChartError("format");
        });
        cursor += v.tickCount;
        return v;
      });
      if (v?.kind === "end") {
        await close();
        throw new LabChartError("closed");
      }
      return v;
    },
    getEvents: () =>
      checked("events", {}, (v) => {
        if (
          v?.kind !== "events" ||
          v.enabled !== o.events ||
          !Array.isArray(v.events) ||
          v.events.length > o.maxBufferedEvents
        )
          throw new LabChartError("format");
        checkSource(v.source);
        let retained = 0;
        for (const e of v.events) {
          if (
            ![
              "OnStartSampling",
              "OnStartSamplingBlock",
              "OnNewSamples",
              "OnFinishSamplingBlock",
              "OnFinishSampling",
              "OnSelectionChange",
              "OnCommentAdded",
            ].includes(e?.name) ||
            !Number.isSafeInteger(e.sequence) ||
            e.sequence <= lastSequence ||
            !Array.isArray(e.args) ||
            e.args.length > 8 ||
            e.args.some(
              (x) =>
                x !== null &&
                !["string", "number", "boolean"].includes(typeof x),
            )
          )
            throw new LabChartError("format");
          retained +=
            64 +
            e.args.reduce(
              (n, x) =>
                n +
                (typeof x === "string"
                  ? new TextEncoder().encode(x).length
                  : 16),
              0,
            );
          if (retained > o.maxEventBytes) throw new LabChartError("capacity");
          lastSequence = e.sequence;
        }
        return v;
      }),
  });
}
/** Host-pinned channel union, document and native runtime; remote setup cannot override these. */
export function labChartDevice(mapping, input) {
  const selected = validateLabChartMapping(mapping),
    channels = [
      ...new Set(selected.flatMap(([, cs]) => cs.map((c) => c.channelNumber))),
    ],
    o = pin({ ...input, channels });
  return labChartSourceDevice(mapping, {
    events: o.events,
    connect: (_input, signal) => openLabChart({ ...o, signal }),
  });
}
