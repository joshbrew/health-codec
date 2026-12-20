import { bangleUuids } from './protocol.js';
export interface BangleTransport {
  readonly deviceId: string;
  readonly deviceName?: string;
  readonly kind: string;
  listen(data: (bytes: Uint8Array) => void, disconnected: (error?: unknown) => void): () => void;
  /** Must consume/copy a complete command before resolving; writes must preserve byte order. */
  write(bytes: Uint8Array): Promise<void>;
  /** This client owns the supplied transport and closes it on exit/failure. */
  close(): void | Promise<void>;
}
export interface BangleCharacteristic extends EventTarget {
  readonly value?: DataView;
  readonly properties?: { writeWithoutResponse?: boolean };
  startNotifications(): Promise<unknown>;
  writeValueWithResponse?(value: Uint8Array): Promise<void>;
  writeValueWithoutResponse?(value: Uint8Array): Promise<void>;
}
export interface BangleGatt {
  readonly connected: boolean; connect(): Promise<BangleGatt>; disconnect(): void;
  getPrimaryService(uuid: string): Promise<{ getCharacteristic(uuid: string): Promise<BangleCharacteristic> }>;
}
export interface BangleDevice extends EventTarget { readonly id: string; readonly name?: string; readonly gatt?: BangleGatt }
export interface BangleBluetooth { requestDevice(options: { filters: { namePrefix: string }[]; optionalServices: string[] }): Promise<BangleDevice> }
export async function openBangleBluetooth(options: { device?: BangleDevice; bluetooth?: BangleBluetooth; signal?: AbortSignal; timeoutMs: number }): Promise<BangleTransport> {
  const { signal } = options, abortError = () => new DOMException('Bangle connection cancelled', 'AbortError');
  if (signal?.aborted) throw abortError();
  const bluetooth = options.bluetooth ?? (typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { bluetooth?: BangleBluetooth }).bluetooth);
  if (!options.device && (!bluetooth || !options.bluetooth && globalThis.isSecureContext !== true)) throw new Error('Bangle needs Web Bluetooth in a secure context, or an explicit byte transport');
  let device: BangleDevice | undefined, receive: BangleCharacteristic | undefined, transmit: BangleCharacteristic | undefined;
  let closed = false, owned = false, listener: ((bytes: Uint8Array) => void) | undefined, disconnected: ((error?: unknown) => void) | undefined;
  const waits = new Set<(error: unknown) => void>();
  function close(error?: unknown) {
    if (closed) return; closed = true; signal?.removeEventListener('abort', aborted);
    receive?.removeEventListener('characteristicvaluechanged', value); device?.removeEventListener('gattserverdisconnected', dropped);
    for (const reject of [...waits]) reject(error ?? abortError()); waits.clear();
    let reason = error;
    try { if (owned && device?.gatt?.connected) device.gatt.disconnect(); } catch (failure) { reason = failure; }
    try { disconnected?.(reason); } finally { listener = disconnected = undefined; }
  }
  function aborted() { close(abortError()); }
  function dropped() { close(new Error('Bangle GATT disconnected')); }
  function value() { if (!closed && receive?.value && listener) listener(new Uint8Array(receive.value.buffer, receive.value.byteOffset, receive.value.byteLength)); }
  function check() { if (closed || signal?.aborted) throw abortError(); }
  function wait<T>(promise: Promise<T>, chooser = false): Promise<T> {
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error?: unknown, result?: T) => { if (done) return; done = true; clearTimeout(timer); waits.delete(fail); if (error) reject(error); else resolve(result as T); };
      const fail = (error: unknown) => finish(error), timer = chooser ? undefined : setTimeout(() => { const error = new Error('Bangle GATT operation timed out'); finish(error); close(error); }, options.timeoutMs);
      waits.add(fail); promise.then(result => finish(undefined, result), fail);
      if (closed) fail(abortError());
    });
  }
  signal?.addEventListener('abort', aborted, { once: true });
  try {
    device = options.device ?? await wait(bluetooth!.requestDevice({ filters: [{ namePrefix: 'Bangle.js' }], optionalServices: [bangleUuids.service] }), true); check();
    if (!device.id || !device.gatt) throw new Error('Bangle has no accessible GATT server');
    if (device.gatt.connected) throw new Error('Bangle GATT already connected; close its existing session first');
    owned = true; device.addEventListener('gattserverdisconnected', dropped);
    const connection = device.gatt.connect();
    void connection.then(() => { if (closed && device?.gatt?.connected) device.gatt.disconnect(); }, () => {});
    const server = await wait(connection); check(); const service = await wait(server.getPrimaryService(bangleUuids.service)); check();
    receive = await wait(service.getCharacteristic(bangleUuids.receive)); check(); transmit = await wait(service.getCharacteristic(bangleUuids.transmit)); check();
    if (!transmit.writeValueWithResponse && !(transmit.properties?.writeWithoutResponse && transmit.writeValueWithoutResponse)) throw new Error('Bangle UART receive characteristic is not writable');
    receive.addEventListener('characteristicvaluechanged', value); await wait(receive.startNotifications()); check();
    return { deviceId: device.id, deviceName: device.name, kind: (device as BangleDevice & { transport?: string }).transport ?? 'web-bluetooth',
      listen(data, failed) { check(); if (listener) throw new Error('Bangle transport already has an owner'); listener = data; disconnected = failed; return () => { listener = disconnected = undefined; }; },
      async write(bytes) {
        check();
        // 20 bytes works without assuming a negotiated MTU. Prefer NUS write-without-response when advertised.
        for (let at = 0; at < bytes.length; at += 20) {
          check(); const chunk = bytes.slice(at, at + 20);
          await wait(transmit!.properties?.writeWithoutResponse && transmit!.writeValueWithoutResponse ? transmit!.writeValueWithoutResponse(chunk) : transmit!.writeValueWithResponse!(chunk));
        }
      }, close() { close(); }
    };
  } catch (error) { close(error); throw error; }
}
