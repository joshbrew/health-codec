import { fork } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { haptxRosDevice } from 'health-codec/local/haptx';
import { encodeHealthWire, decodeHealthWire } from 'health-codec/rpc/wire';
import { trackNativeSession, untrackNativeSession } from '../../native/lifecycle.mjs';
import { HaptxRosBackendError, fail, fields, integer, topics, haptxRosPublisherId } from './shared.mjs';
export { HaptxRosBackendError, haptxRosPublisherId };
const runner = new URL('./process.mjs', import.meta.url);
const limits = { maxBytes: 65536, maxDepth: 32, maxNodes: 4096 };
const snapshot = v => decodeHealthWire(encodeHealthWire(v, limits), limits);
function signalCheck(signal) {
  if (signal !== undefined && !(signal instanceof AbortSignal)) fail('input');
}
/** Shared inert binding boundary for native open and trusted server construction. Not a public alternative format. */
export function checkedHaptxRosRequest(request, bindingQos) {
  const r = snapshot(request);
  haptxRosDevice({ sourceId: r.sourceId, bindings: r.bindings, host: { api: {}, open: async () => { throw new Error(); } } });
  for (const b of r.bindings) if (!/^gid:[0-9a-f]{48}$/.test(b.publisherId) || /^gid:0+$/.test(b.publisherId)) fail('identity');
  for (const key of Object.keys(bindingQos)) if (!r.bindings.some(b => b.id === key)) fail('input');
  return r;
}
/** Inert optional ROS2 host. Only open()/inspectTopics() loads rclnodejs,in a dedicated native process. */
export function createHaptxRosHost(options = {}) {
  const o = fields(options, ['runtimeModule', 'nodeName', 'namespace', 'domainId', 'qos', 'bindingQos', 'decode', 'maxPendingReadings', 'maxPendingBytes', 'startupTimeoutMs', 'discoveryTimeoutMs', 'graphCheckIntervalMs', 'closeTimeoutMs']);
  let runtimeModule;
  if (o.runtimeModule !== undefined) {
    if (typeof o.runtimeModule !== 'string') fail('input');
    if (isAbsolute(o.runtimeModule)) runtimeModule = pathToFileURL(o.runtimeModule).href;
    else {
      let url;
      try { url = new URL(o.runtimeModule); } catch { fail('input'); }
      if (url.protocol !== 'file:' || url.search || url.hash) fail('input');
      runtimeModule = url.href;
    }
  }
  const nodeName = o.nodeName ?? 'health_codec_haptx';
  const namespace = o.namespace ?? '/health_codec';
  if (typeof nodeName !== 'string' || !/^[A-Za-z_][A-Za-z_0-9]{0,127}$/.test(nodeName)) fail('input');
  if (namespace !== '/') topics([namespace]);
  function qosOptions(value, defaults = { depth: 8, reliability: 'best-effort', durability: 'volatile' }) {
    const q = fields(value ?? {}, ['depth', 'reliability', 'durability']);
    const result = Object.freeze({ depth: integer(q.depth ?? defaults.depth, 1, 1024), reliability: q.reliability ?? defaults.reliability, durability: q.durability ?? defaults.durability });
    if (!['reliable', 'best-effort'].includes(result.reliability) || !['volatile', 'transient-local'].includes(result.durability)) fail('input');
    return result;
  }
  const qos = qosOptions(o.qos), bindingQos = Object.create(null);
  if (o.bindingQos !== undefined) {
    if (!o.bindingQos || ![Object.prototype, null].includes(Object.getPrototypeOf(o.bindingQos))) fail('input');
    const keys = Reflect.ownKeys(o.bindingQos);
    if (keys.length > 32) fail('input');
    for (const key of keys) {
      const d = Object.getOwnPropertyDescriptor(o.bindingQos, key);
      if (typeof key !== 'string' || !key || key.length > 256 || ['__proto__', 'prototype', 'constructor'].includes(key) || !d.enumerable || !('value' in d)) fail('input');
      bindingQos[key] = qosOptions(d.value, qos);
    }
  }
  const decode = fields(o.decode ?? {}, ['maxBytes', 'maxValues', 'maxDepth', 'maxArrayLength']);
  const decodeOptions = Object.freeze({ maxBytes: integer(decode.maxBytes ?? 1048576, 1, 16777216), maxValues: integer(decode.maxValues ?? 65536, 1, 1000000), maxDepth: integer(decode.maxDepth ?? 32, 1, 64), maxArrayLength: integer(decode.maxArrayLength ?? 4096, 1, 65536) });
  const startupTimeoutMs = integer(o.startupTimeoutMs ?? 60000, 1, 300000);
  const closeTimeoutMs = integer(o.closeTimeoutMs ?? 5000, 1, 30000);
  const config = Object.freeze({
    runtimeModule, nodeName, namespace,
    qos, bindingQos: Object.freeze(bindingQos), decode: decodeOptions,
    maxPendingReadings: integer(o.maxPendingReadings ?? 4, 1, 64),
    maxPendingBytes: integer(o.maxPendingBytes ?? 1048576, 1024, 8388608),
    discoveryTimeoutMs: integer(o.discoveryTimeoutMs ?? 5000, 1, 60000),
    graphCheckIntervalMs: integer(o.graphCheckIntervalMs ?? 1000, 100, 60000),
    startupTimeoutMs, closeTimeoutMs,
  });
  if (o.domainId !== undefined) integer(o.domainId, 0, 232);
  let owner, lastCloseResult, lastFailure;
  const stats = { opened: 0, delivered: 0, stdoutBytes: 0, stderrBytes: 0 };
  async function launch(input, callbacks, signal) {
    signalCheck(signal);
    if (signal?.aborted) fail('aborted');
    if (owner) fail('ownership');
    const token = {};
    owner = token;
    lastFailure = undefined;
    const subscriptionId = randomUUID(), sourceId = input.sourceId;
    let child, exited = false, exitCode, exitSignal, closing, receipt, descriptor, timer, startupSettled = false, fault, inFlight = false;
    const outputBytes = { stdoutBytes: 0, stderrBytes: 0 };
    let readyResolve, readyReject, exitResolve;
    const ready = new Promise((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
    const exit = new Promise(resolve => { exitResolve = resolve; });
    const send = message => {
      if (!child?.connected) throw new HaptxRosBackendError('source');
      child.send(message, e => { if (e && !closing) sourceFailure('source'); });
    };
    function rejectReady(code) {
      if (startupSettled) return;
      startupSettled = true;
      clearTimeout(timer);
      readyReject(new HaptxRosBackendError(code));
    }
    async function close() {
      if (closing) return closing;
      closing = Promise.resolve().then(async () => {
        rejectReady('closed');
        let deadline;
        try { if (!exited) send({ type: 'close' }); } catch { /* Exit evidence remains required. */ }
        await Promise.race([exit, new Promise(resolve => { deadline = setTimeout(() => { child?.kill('SIGKILL'); resolve(); }, closeTimeoutMs); })]);
        clearTimeout(deadline);
        const clean = exited && exitCode === 0 && !exitSignal && receipt?.sourceId === sourceId && receipt?.subscriptionId === subscriptionId && receipt?.subscriptionsClosed === true && receipt?.forced === false;
        lastCloseResult = Object.freeze({ sourceId, subscriptionId, subscriptionsClosed: clean, forced: !clean, processExited: exited, processExitCode: exitCode ?? null, processExitSignal: exitSignal ?? null, ...(receipt ? { native: receipt } : {}) });
        if (clean && owner === token) owner = undefined;
        if (clean) untrackNativeSession(tracked);
        signal?.removeEventListener('abort', abort);
        return lastCloseResult;
      });
      return closing;
    }
    function sourceFailure(code) {
      if (fault || closing) return;
      fault = code;
      lastFailure = code;
      rejectReady(code);
      try { callbacks?.fail(new HaptxRosBackendError(code)); } catch { /* Cleanup cannot depend on consumer code. */ }
      void close();
    }
    const abort = () => sourceFailure('aborted');
    const tracked = { close };
    trackNativeSession(tracked);
    try {
      const env = { ...process.env };
      delete env.NODE_OPTIONS;
      if (o.domainId !== undefined) env.ROS_DOMAIN_ID = String(o.domainId);
      child = fork(runner, [], { execArgv: [], env, windowsHide: true, serialization: 'advanced', stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
      stats.opened++;
      for (const [stream, key] of [[child.stdout, 'stdoutBytes'], [child.stderr, 'stderrBytes']]) stream.on('data', bytes => {
        stats[key] += bytes.length;
        outputBytes[key] += bytes.length;
        if (outputBytes[key] > 1048576) sourceFailure('capacity');
      });
      child.on('error', () => sourceFailure('source'));
      child.on('exit', (code, signal) => {
        exitCode = code; exitSignal = signal;
        exited = true; exitResolve();
        if (!closing) sourceFailure('source');
      });
      child.on('message', message => {
        if (closing) { if (message?.type === 'closed' && !receipt) receipt = message.receipt; return; }
        try {
          if (message?.type === 'ready' && !startupSettled) {
            if (!(message.bytes instanceof Uint8Array) || message.bytes.length > limits.maxBytes) fail('capacity');
            descriptor = decodeHealthWire(message.bytes, limits);
            startupSettled = true; clearTimeout(timer); readyResolve(descriptor);
          } else if (message?.type === 'record' && startupSettled && descriptor && callbacks) {
            if (inFlight || !(message.bytes instanceof Uint8Array) || message.bytes.length > config.maxPendingBytes) fail('capacity');
            inFlight = true;
            const record = decodeHealthWire(message.bytes, { maxBytes: config.maxPendingBytes, maxNodes: 100000, maxDepth: 64 });
            // One record crosses the process boundary at a time;credit follows common callback release.
            Promise.resolve().then(() => callbacks.push(record)).then(() => {
              stats.delivered++;
              inFlight = false;
              if (!closing) send({ type: 'credit', sequence: record.sequence });
            }).catch(() => sourceFailure('source'));
          } else if (message?.type === 'failed') sourceFailure(['identity', 'capacity', 'format', 'deadline', 'unsupported', 'backend-missing'].includes(message.code) ? message.code : 'source');
          else fail('format');
        } catch { sourceFailure('format'); }
      });
      signal?.addEventListener('abort', abort, { once: true });
      timer = setTimeout(() => sourceFailure('deadline'), startupTimeoutMs);
      send({ type: 'open', input: { ...input, subscriptionId }, config });
      const result = await ready;
      if (fault || signal?.aborted) throw new HaptxRosBackendError('aborted');
      return { descriptor: result, get closed() { return Boolean(closing || exited); }, close };
    } catch (e) {
      // Spawn failures still settle exit;an unreachable child never becomes clean merely by timing out.
      if (!child) { exited = true; exitCode = 0; exitResolve(); receipt = { sourceId, subscriptionId, subscriptionsClosed: true, forced: false }; }
      const closeResult = await close();
      const error = new HaptxRosBackendError(e instanceof HaptxRosBackendError ? e.code : 'source');
      Object.defineProperty(error, 'closeResult', { value: closeResult, enumerable: true });
      throw error;
    }
  }
  const api = Object.freeze({
    runtime: Object.freeze({ client: 'rclnodejs', reviewedVersion: '2.2.0', isolation: 'process', ...config }),
    stats: () => Object.freeze({ ...stats, owned: Boolean(owner) }),
    get lastCloseResult() { return lastCloseResult; },
    get lastFailure() { return lastFailure; },
    /** Explicit graph inspection;no subscriptions or automatic publisher selection. Returns its cleanup evidence. */
    async inspectTopics(selected, context = {}) {
      const c = fields(context, ['signal']);
      const conn = await launch({ mode: 'inspect', sourceId: 'haptx-inspection', topics: topics(selected) }, undefined, c.signal);
      return { topics: conn.descriptor, cleanup: await conn.close() };
    },
  });
  return Object.freeze({ api, async open(request, callbacks, signal) {
    const r = checkedHaptxRosRequest(request, config.bindingQos);
    if (!callbacks || typeof callbacks.push !== 'function' || typeof callbacks.fail !== 'function') fail('input');
    return launch({ mode: 'subscribe', sourceId: r.sourceId, bindings: r.bindings }, callbacks, signal);
  } });
}
