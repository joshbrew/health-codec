import { parentPort, workerData } from 'node:worker_threads';
import { createHealthApi, healthGetters, HealthStartError } from 'health-codec/api';
import { encodeHealthWire } from 'health-codec/rpc/wire';
import { closeOwnedNativeSessions } from '../native/lifecycle.mjs';
import { hapticsOwnership } from 'health-codec/local/haptics-lifecycle';
const { moduleUrl, grant, sessionId, timeoutMs, maxStreams } = workerData;
let api,
  registrations,
  closing = false,
  initialized = false;
const streams = new Map(),
  busy = new Set();
let sequence = 0;
const fail = (code, fatal = false) => {
  throw Object.assign(new Error(code), { rpcCode: code, rpcFatal: fatal });
};
const context = Object.freeze({
  subject: grant.subject,
  targetUserId: grant.targetUserId,
  sessionId,
  source: (deviceId, transport) =>
    Object.freeze({ targetUserId: grant.targetUserId, connectionId: sessionId, deviceId, transport }),
});
async function initialize() {
  const module = await import(moduleUrl);
  registrations = await module.createDevices(context);
  if (!registrations || typeof registrations !== 'object' || Array.isArray(registrations)) fail('source');
  const selected = Object.create(null);
  for (const key of grant.deviceIds) {
    const entry = registrations[key];
    if (entry) {
      const allowed = entry.commands ?? [];
      if (!Array.isArray(allowed) || allowed.length > 128 || new Set(allowed).size !== allowed.length)
        fail('source');
      const commands = Object.create(null);
      for (const name of allowed) {
        if (
          typeof name !== 'string' ||
          !Object.hasOwn(entry.device.commands ?? {}, name) ||
          typeof entry.device.commands[name] !== 'function'
        )
          fail('source');
        commands[name] = entry.device.commands[name];
      }
      selected[key] = { ...entry.device, commands,
        terminalCommands: entry.device.terminalCommands?.filter(name => Object.hasOwn(commands,name)),
        reservedCommands: entry.device.reservedCommands?.filter(name => Object.hasOwn(commands,name)) };
    }
  }
  api = createHealthApi(selected, { timeoutMs, setupTimeoutMs: timeoutMs });
  initialized = true;
}
const ready = initialize();
async function execute(c) {
  await ready;
  if (closing) fail('closed');
  if (c.operation === 'list')
    return {
      targetUserId: grant.targetUserId,
      subject: grant.subject,
      devices: Object.values(api.devices).map((d) => ({ source: d.source, capabilities: d.capabilities() })),
    };
  if (c.operation === 'close') {
    closing = true;
    try {
      await Promise.all([api.close(), closeOwnedNativeSessions()]);
      // Includes failed/late haptic setup for which no common connection was returned.
      if (hapticsOwnership().unreleasedLeases !== 0) fail('source');
      for (const d of Object.values(api.devices)) {
        const receipt = d.api.lastCloseResult;
        if (receipt?.forced === true || receipt?.portClosed === false) fail('source');
      }
    } finally {
      streams.clear();
    }
    return undefined;
  }
  if (typeof c.deviceId !== 'string' || !Object.hasOwn(api.devices, c.deviceId)) fail('forbidden');
  const d = api.device(c.deviceId),
    entry = registrations[c.deviceId];
  const observe = async (value) => {
    if (value?.status === 'ok' && entry.onReading) await entry.onReading(value, context);
    return value;
  };
  if (['start', 'setup', 'beginLogin', 'completeLogin', 'refreshToken'].includes(c.operation)) {
    if (c.operation === 'start' && d.state() === 'ready') return { status: 'ready' };
    const operation = c.operation === 'start' ? 'setup' : c.operation;
    // Network input is never forwarded to SDK paths, tokens or native setup implicitly.
    const input =
      operation === 'setup' && !entry.mapControl
        ? entry.setup
        : entry.mapControl
          ? await entry.mapControl(operation, c.request, context)
          : fail('forbidden');
    let result;
    if (c.operation === 'start') {
      try {
        await d.start(input);
        result = { status: 'ready' };
      } catch (error) {
        if (!(error instanceof HealthStartError)) throw error;
        result = error.result;
      }
    } else result = await d[c.operation](input);
    // A failed open can already have acquired native resources without returning a session.
    // Retain its physical-resource quarantine just as for disconnect/close failures.
    if (d.api.lastCloseResult?.forced === true || d.api.lastCloseResult?.portClosed === false) fail('source', true);
    if (result?.status !== 'ready' && hapticsOwnership().unconfirmedLeases > 0) fail('source', true);
    if (result?.status === 'ready') return { status: 'ready' };
    if (result?.status === 'action-required') {
      const a = result.action;
      if (
        !a ||
        !['login', 'token', 'bluetooth', 'serial', 'native-permission', 'bridge', 'file'].includes(a.kind) ||
        (a.description !== undefined && (typeof a.description !== 'string' || a.description.length > 2000)) ||
        (a.authorizationUrl !== undefined &&
          (typeof a.authorizationUrl !== 'string' || a.authorizationUrl.length > 8192))
      )
        fail('source');
      return {
        status: 'action-required',
        action: {
          kind: a.kind,
          ...(a.description === undefined ? {} : { description: a.description }),
          ...(a.authorizationUrl === undefined ? {} : { authorizationUrl: a.authorizationUrl }),
        },
      };
    }
    if (
      result &&
      ['unsupported', 'setup-required', 'busy', 'aborted', 'deadline', 'closed', 'source-error'].includes(
        result.status,
      )
    )
      return { status: result.status, source: d.source, operation: c.operation };
    fail('source');
  }
  if (c.operation === 'state') return d.state();
  if (c.operation === 'capabilities') return d.capabilities();
  if (c.operation === 'command') {
    if (typeof c.command !== 'string' || !d.capabilities().commands.includes(c.command)) fail('forbidden');
    return d.command(c.command, c.request);
  }
  if (c.operation === 'disconnect') {
    await d.disconnect();
    if (d.api.lastCloseResult?.forced === true || d.api.lastCloseResult?.portClosed === false) fail('source');
    for (const [id, s] of streams) if (s.deviceId === c.deviceId) streams.delete(id);
    return undefined;
  }
  const query = async (metric, request) =>
    entry.mapRead ? entry.mapRead(metric, request, context) : request;
  if (c.operation === 'read') {
    if (!Object.hasOwn(healthGetters, c.metric)) fail('input');
    return observe(await d.read(c.metric, await query(c.metric, c.request)));
  }
  if (c.operation === 'getData') {
    if (!c.request || typeof c.request !== 'object' || Array.isArray(c.request)) fail('input');
    const requests = {};
    for (const [metric, request] of Object.entries(c.request)) {
      if (!Object.hasOwn(healthGetters, metric)) fail('input');
      requests[metric] = await query(metric, request);
    }
    const batch = await d.getData(requests);
    for (const value of Object.values(batch.results)) await observe(value);
    return batch;
  }
  if (c.operation === 'stream.open') {
    if (!Object.hasOwn(healthGetters, c.metric)) fail('input');
    if (streams.size >= maxStreams) fail('capacity');
    const id = String(++sequence);
    streams.set(id, { deviceId: c.deviceId, iterator: d.stream(c.metric, await query(c.metric, c.request)) });
    return id;
  }
  const s = streams.get(c.streamId);
  if (!s || s.deviceId !== c.deviceId) fail('session');
  if (c.operation === 'stream.next' || c.operation === 'stream.return') {
    if (busy.has(c.streamId)) fail('busy');
    busy.add(c.streamId);
    try {
      const result = c.operation === 'stream.next' ? await s.iterator.next() : await s.iterator.return();
      if (result.done) streams.delete(c.streamId);
      else await observe(result.value);
      return result;
    } finally {
      busy.delete(c.streamId);
    }
  }
  fail('input');
}
parentPort.on('message', async ({ id, command }) => {
  let reply, cleanupUnconfirmed = false;
  try {
    reply = { ok: true, value: await execute(command) };
  } catch (error) {
    cleanupUnconfirmed = error?.rpcFatal === true;
    reply = {
      ok: false,
      error: {
        code: ['input', 'forbidden', 'busy', 'capacity', 'session', 'closed'].includes(error?.rpcCode)
          ? error.rpcCode
          : 'source',
      },
    };
  }
  try {
    const bytes = encodeHealthWire(reply);
    parentPort.postMessage(
      {
        id,
        bytes,
        // A host resource key can exist for a source filtered out by this
        // session's registry policy. No device lifecycle ran for that handle,
        // so a denied setup must not retain a reservation. The parent still
        // matches its per-handle generation and protects active sibling aliases.
        released: (command.operation === 'disconnect' && reply.ok) ||
          (initialized && ['start','setup','beginLogin','completeLogin'].includes(command.operation) &&
            typeof command.deviceId === 'string' && !Object.hasOwn(api.devices, command.deviceId)),
        cleanup: id === 0 && reply.ok,
        fatal: cleanupUnconfirmed || (command.operation === 'disconnect' && !reply.ok) ? 'source' : reply.ok && reply.value?.status === 'deadline',
      },
      [bytes.buffer],
    );
  } catch {
    const bytes = encodeHealthWire({ ok: false, error: { code: 'capacity' } });
    parentPort.postMessage({ id, bytes }, [bytes.buffer]);
  }
});
ready.catch(() => {});
