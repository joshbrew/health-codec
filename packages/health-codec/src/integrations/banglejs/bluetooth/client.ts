import { createSource } from '../../../core/index.js';
import { integer } from '../../../processing/filters.js';
import { openBangleBluetooth, type BangleTransport, type BangleDevice, type BangleBluetooth } from './bluetooth.js';
import { BangleFrameDecoder, bangleStreamMask, bangleStreamsFromMask, decodeBangleBatch, decodeBangleControl, encodeBangleCommand, type BangleBatch, type BangleFrame, type BangleStream } from './protocol.js';
export interface BangleOptions {
  targetUserId: string; connectionId: string;
  onBatch(batch: BangleBatch): void | Promise<void>;
  onError?(error: unknown): void;
  onDisconnect?(reason: 'requested' | 'aborted' | 'device' | 'error'): void;
  device?: BangleDevice; bluetooth?: BangleBluetooth; transport?: BangleTransport;
  signal?: AbortSignal; clock?: () => number;
  timeoutMs?: number;
}
export class BangleBusyError extends Error { constructor() { super('Bangle control operation pending; await it before another command'); this.name = 'BangleBusyError'; } }
export class BangleCommandError extends Error {
  constructor(readonly opcode: string, readonly code: number, detail: string) { super(`Bangle ${opcode}: ${detail} (${code})`); this.name = 'BangleCommandError'; }
}
export interface BangleCapabilities { readonly board: string; readonly firmware: string; readonly streams: readonly BangleStream[]; readonly clock: 'system-relative-callback-ms'; readonly leaseMs: 5000 }
interface PendingControl { op: string; id: number; responded: boolean; reject(error: unknown): void; resolve(response: ReturnType<typeof decodeBangleControl>): void }
/** Explicit foreground companion required. Connection only exchanges a hello; start is separate. */
export async function connectBangle(options: BangleOptions) {
  const route = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: 'pending', transport: 'pending' });
  const { signal, onBatch, onError, onDisconnect } = options, clock = options.clock ?? Date.now;
  if (typeof onBatch !== 'function') throw new TypeError('onBatch is required');
  const timeout = integer(options.timeoutMs ?? 3000, 1, 60000, 'timeoutMs'), cancelled = () => new DOMException('Bangle connection closed', 'AbortError');
  if (signal?.aborted) throw cancelled();
  const transport = options.transport ?? await openBangleBluetooth({ ...options, timeoutMs: timeout });
  let source: ReturnType<typeof createSource>;
  try { source = createSource({ ...route, deviceId: transport.deviceId, transport: transport.kind }); }
  catch (error) { await transport.close(); throw error; }
  const random = new Uint32Array(1); if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(random); else random[0] = Math.floor(Math.random() * 0xffffffff);
  const session = random[0] || 1, parser = new BangleFrameDecoder();
  let closed = false, unlisten: (() => void) | undefined, closing: Promise<void> | undefined;
  let nextId = 0, activeMask = 0, startingMask = 0, startId = 0, lastBatch = 0, writes = 0, delivering = false, creditAvailable = false;
  let heartbeat: ReturnType<typeof setInterval> | undefined, capabilities: BangleCapabilities;
  let writeTail = Promise.resolve(), held: BangleBatch | undefined;
  const expected = new Map<BangleStream, { samples: number; lastTime: number }>();
  let pending: PendingControl | undefined;
  const report = (error: unknown) => { try { onError?.(error); } catch { /* Observers cannot prevent release. */ } };
  function end(reason: 'requested' | 'aborted' | 'device' | 'error', error: unknown = cancelled()) {
    if (closed) return; closed = true; if (heartbeat !== undefined) clearInterval(heartbeat); heartbeat = undefined;
    signal?.removeEventListener('abort', aborted); unlisten?.(); pending?.reject(error); pending = undefined;
    activeMask = startingMask = 0; held = undefined; expected.clear(); parser.reset();
    closing = Promise.resolve().then(() => transport.close()).catch(report);
    try { onDisconnect?.(reason); } catch (observerError) { report(observerError); }
  }
  function fatal(error: unknown) { if (!closed) { report(error); end('error', error); } }
  function aborted() { end('aborted'); }
  function assertOpen() { if (closed || signal?.aborted) throw cancelled(); }
  function send(bytes: Uint8Array, beforeWrite?: () => void): Promise<void> {
    assertOpen(); if (writes >= 2) return Promise.reject(new BangleBusyError()); writes++;
    const operation = writeTail.then(() => { assertOpen(); beforeWrite?.(); return transport.write(bytes); });
    const result = operation.finally(() => { writes--; }); writeTail = result.catch(() => {}); return result;
  }
  async function request(op: 'hello' | 'start' | 'stop' | 'ping', mask?: number) {
    assertOpen(); if (pending) throw new BangleBusyError();
    const id = integer(++nextId, 1, 0xffffffff, 'request id');
    if (op === 'start') startId = id;
    let transaction!: PendingControl;
    const reply = new Promise<ReturnType<typeof decodeBangleControl>>((resolve, reject) => { pending = transaction = { op, id, responded: false, resolve, reject }; });
    const timer = setTimeout(() => fatal(new Error('Bangle command timed out; run the health-codec watch app and reconnect')), timeout);
    try {
      const [, result] = await Promise.all([send(encodeBangleCommand({ op, session, id, mask })), reply]); assertOpen();
      if (result.code) throw new BangleCommandError(op, result.code, typeof result.error === 'string' ? result.error : 'device rejected command'); return result;
    } catch (error) { if (!(error instanceof BangleCommandError) && !closed) fatal(error); throw error; }
    finally { clearTimeout(timer); if (pending === transaction) pending = undefined; }
  }
  function deliver() {
    if (closed || delivering || !held || !activeMask) return;
    const batch = held; delivering = true;
    void Promise.resolve().then(() => { if (!closed) return onBatch(batch); }).then(async () => {
      if (held === batch) held = undefined;
      if (!closed && activeMask) await send(encodeBangleCommand({ op: 'ack', session, id: batch.sequence }), () => { creditAvailable = true; });
    }).catch(fatal).finally(() => { delivering = false; deliver(); });
  }
  function receive(frame: BangleFrame) {
    if (closed) return;
    try {
      if (frame.session !== session) throw new Error('Bangle session mismatch');
      if (frame.type === 3) { const fault = decodeBangleControl(frame); throw new Error(`Bangle companion stopped: ${String(fault.error ?? 'unknown fault')}; unsent samples: ${String(fault.discardedSamples ?? 'unknown')}`); }
      if (frame.type === 1) {
        const response = decodeBangleControl(frame);
        if (!pending || pending.responded || frame.id !== pending.id || response.op !== pending.op) throw new Error('Unexpected Bangle command response');
        pending.responded = true; pending.resolve(response); return;
      }
      if (held || !creditAvailable) throw new Error('Bangle sent another data frame without consumer credit');
      const batch = decodeBangleBatch(frame, source, `bangle-system:${source.connectionId}:${session}:${startId}`, clock());
      const allowed = activeMask || startingMask;
      if (!bangleStreamsFromMask(allowed).includes(batch.stream) || frame.id !== lastBatch + 1) throw new Error('Bangle stream/batch sequence gap');
      const previous = expected.get(batch.stream);
      if (batch.sampleSequence !== (previous?.samples ?? 0) || previous && batch.timestampsMs[0] <= previous.lastTime) throw new Error('Bangle sample/clock sequence gap');
      expected.set(batch.stream, { samples: batch.sampleSequence + batch.timestampsMs.length, lastTime: batch.timestampsMs[batch.timestampsMs.length - 1] }); lastBatch = frame.id; creditAvailable = false; held = batch; deliver();
    } catch (error) { fatal(error); }
  }
  signal?.addEventListener('abort', aborted, { once: true });
  try {
    unlisten = transport.listen(bytes => { try { parser.push(bytes, receive); } catch (error) { fatal(error); } }, error => { if (!closed) end(signal?.aborted ? 'aborted' : 'device', error ?? cancelled()); });
    if (closed) unlisten();
    assertOpen();
    const hello = await request('hello');
    if (!['BANGLEJS', 'BANGLEJS2'].includes(String(hello.board)) || typeof hello.firmware !== 'string' || hello.firmware.length > 24 || hello.clock !== 'system-relative-callback-ms' || hello.leaseMs !== 5000) throw new Error('Unsupported Bangle companion capability response');
    capabilities = Object.freeze({ board: String(hello.board), firmware: hello.firmware, streams: bangleStreamsFromMask(hello.mask as number), clock: 'system-relative-callback-ms', leaseMs: 5000 });
    return Object.freeze({ source, capabilities, deviceName: transport.deviceName,
      get closed() { return closed; }, get activeStreams() { return bangleStreamsFromMask(activeMask); }, get pendingBatches() { return held ? 1 : 0; },
      async start(streams: readonly BangleStream[]) {
        assertOpen(); if (activeMask || startingMask) throw new Error('Stop the current Bangle streams before changing selection');
        if (pending) throw new BangleBusyError();
        const mask = bangleStreamMask([...streams]);
        if (streams.some(s => !capabilities.streams.includes(s))) throw new Error('Bangle stream not supported by this companion/board');
        if (held || delivering) throw new BangleBusyError();
        startingMask = mask; lastBatch = 0; expected.clear(); creditAvailable = true;
        try {
          const result = await request('start', mask); if (result.mask !== mask) throw new Error('Bangle start acknowledgement changed stream selection');
          activeMask = mask; startingMask = 0;
          heartbeat = setInterval(() => { if (!pending && !closed && !delivering) void request('ping').catch(fatal); }, 2000);
          deliver(); return bangleStreamsFromMask(activeMask);
        } catch (error) { startingMask = 0; held = undefined; if (!(error instanceof BangleCommandError && [2,3].includes(error.code)) && !closed) fatal(error); throw error; }
      },
      async stop() {
        assertOpen(); if (startingMask) throw new BangleBusyError();
        if (!activeMask) return { discardedSamples: 0 };
        if (pending) throw new BangleBusyError();
        try {
          const result = await request('stop'); activeMask = 0; if (heartbeat !== undefined) clearInterval(heartbeat); heartbeat = undefined;
          return { discardedSamples: integer(result.discardedSamples as number, 0, 160, 'discardedSamples') };
        } catch (error) { fatal(error); throw error; }
      },
      ping: () => request('ping'),
      async close() { end('requested'); await closing; }
    });
  } catch (error) { end(signal?.aborted ? 'aborted' : 'error', error); await closing; throw error; }
}
export type BangleConnection = Awaited<ReturnType<typeof connectBangle>>;
