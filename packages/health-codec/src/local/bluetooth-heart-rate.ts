import { decodeHeartRateMeasurement, type HeartRateMeasurement } from './heart-rate.js';

// Structural interfaces avoid a runtime dependency on browser/native BLE wrappers.
export interface HeartRateCharacteristic extends EventTarget {
  readonly value?: DataView;
  startNotifications(): Promise<unknown>;
  stopNotifications(): Promise<unknown>;
}
export interface HeartRateGatt {
  readonly connected: boolean;
  connect(): Promise<HeartRateGatt>;
  getPrimaryService(uuid: string): Promise<{ getCharacteristic(uuid: string): Promise<HeartRateCharacteristic> }>;
  disconnect(): void;
}
export interface HeartRateDevice extends EventTarget {
  readonly id: string;
  readonly name?: string;
  readonly gatt?: HeartRateGatt;
}
export interface HeartRateBluetooth {
  requestDevice(options: { filters: { services: string[] }[] }): Promise<HeartRateDevice>;
}
export interface LocalReadingSource {
  readonly transport: string;
  readonly service: 'heart_rate';
  readonly deviceId: string;
  readonly connectionId: string;
  readonly targetUserId: string;
}
export type HeartRateReading = HeartRateMeasurement & { source: LocalReadingSource };
export type DisconnectReason = 'requested' | 'aborted' | 'device';
export interface HeartRateConnectionOptions {
  /** Required routing metadata; the host must authorize access to this participant. */
  targetUserId: string;
  connectionId: string;
  onMeasurement(reading: HeartRateReading): void;
  onError?(error: unknown): void;
  onDisconnect?(reason: DisconnectReason): void;
  signal?: AbortSignal;
  /** Already-authorized device, or an injected/native implementation for tests. */
  device?: HeartRateDevice;
  bluetooth?: HeartRateBluetooth;
  /** Injected native transport label; default web-bluetooth. */
  transport?: string;
  /** Unix-ms receipt clock, injectable for deterministic acquisition tests. */
  clock?: () => number;
  /** Bound notification shutdown so a stalled browser operation cannot hold GATT open. */
  shutdownTimeoutMs?: number;
}
export interface HeartRateConnection {
  readonly source: LocalReadingSource;
  readonly deviceName?: string;
  readonly closed: boolean;
  close(): Promise<void>;
}

export function supportsWebBluetooth(): boolean {
  return typeof navigator !== 'undefined' && Boolean((navigator as Navigator & { bluetooth?: HeartRateBluetooth }).bluetooth) && globalThis.isSecureContext === true;
}

/** Call directly from a user gesture when the browser's device chooser is needed. */
export async function connectHeartRate(options: HeartRateConnectionOptions): Promise<HeartRateConnection> {
  if (!options.targetUserId?.trim() || !options.connectionId?.trim()) throw new TypeError('A target user and connection ID are required.');
  const targetUserId = options.targetUserId;
  const connectionId = options.connectionId;
  const shutdownTimeoutMs = options.shutdownTimeoutMs ?? 1000;
  if (!Number.isFinite(shutdownTimeoutMs) || shutdownTimeoutMs < 1 || shutdownTimeoutMs > 5000) throw new RangeError('Shutdown timeout must be between 1 and 5000 milliseconds.');
  if (typeof options.onMeasurement !== 'function') throw new TypeError('An onMeasurement callback is required.');
  const { signal } = options;
  const abortError = () => new DOMException('Heart-rate connection cancelled.', 'AbortError');
  if (signal?.aborted) throw abortError();
  const bluetooth = options.bluetooth || (typeof navigator !== 'undefined' ? (navigator as Navigator & { bluetooth?: HeartRateBluetooth }).bluetooth : undefined);
  if (!options.device && !bluetooth) throw new Error('Web Bluetooth is unavailable. Use a compatible browser or native BLE bridge.');
  if (!options.device && !options.bluetooth && globalThis.isSecureContext !== true) throw new Error('Web Bluetooth requires a secure context.');

  let device: HeartRateDevice | undefined;
  let characteristic: HeartRateCharacteristic | undefined;
  let source: LocalReadingSource;
  let closed = false;
  let notificationsStarted = false;
  let connectedHere = false;
  let closePromise: Promise<void> | undefined;
  let disconnectReported = false;
  const clock = options.clock || Date.now;
  const reportError = (error: unknown) => {
    try { options.onError?.(error); } catch { /* Observer failures must not prevent resource cleanup. */ }
  };
  const reportDisconnect = (reason: DisconnectReason) => {
    if (disconnectReported) return;
    disconnectReported = true;
    try { options.onDisconnect?.(reason); } catch (error) { reportError(error); }
  };
  const onValue = () => {
    if (closed || !characteristic?.value) return;
    try {
      const reading = decodeHeartRateMeasurement(characteristic.value, clock()) as HeartRateReading;
      reading.source = source;
      options.onMeasurement(reading);
    } catch (error) { reportError(error); }
  };
  const detach = () => {
    characteristic?.removeEventListener('characteristicvaluechanged', onValue);
    device?.removeEventListener('gattserverdisconnected', onDeviceDisconnect);
    signal?.removeEventListener('abort', onAbort);
  };
  const release = async () => {
    detach();
    try {
      if (notificationsStarted && characteristic) {
        notificationsStarted = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([
            characteristic.stopNotifications(),
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Notification shutdown timed out; disconnecting GATT.')), shutdownTimeoutMs); })
          ]);
        } finally { if (timer !== undefined) clearTimeout(timer); }
      }
    } catch (error) { reportError(error); }
    finally {
      // Do not tear down an already-connected GATT server owned by another client.
      if (connectedHere && device?.gatt?.connected) device.gatt.disconnect();
    }
  };
  const close = (reason: DisconnectReason) => {
    if (!closePromise) {
      closed = true;
      closePromise = release();
      reportDisconnect(reason);
    }
    return closePromise;
  };
  function onAbort() {
    void close('aborted');
    // Interrupt a pending GATT operation where the platform permits it.
    if (connectedHere && device?.gatt?.connected) device.gatt.disconnect();
  }
  function onDeviceDisconnect() { void close('device'); }
  const assertOpen = () => {
    if (closed || signal?.aborted) throw abortError();
  };

  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    // No awaits before requestDevice: retain the caller's transient user activation.
    device = options.device || await bluetooth!.requestDevice({ filters: [{ services: ['heart_rate'] }] });
    assertOpen();
    if (!device.id || !device.gatt) throw new Error('The selected device has no accessible GATT server.');
    if (device.gatt.connected) throw new Error('The selected device is already connected. Close its existing session first.');
    source = Object.freeze({ transport: options.transport ?? (device as HeartRateDevice & { transport?: string }).transport ?? 'web-bluetooth', service: 'heart_rate', deviceId: device.id, connectionId, targetUserId });
    device.addEventListener('gattserverdisconnected', onDeviceDisconnect);
    // Mark ownership before awaiting: abort may arrive while connect is pending.
    connectedHere = true;
    const server = await device.gatt.connect();
    assertOpen();
    const service = await server.getPrimaryService('heart_rate');
    assertOpen();
    characteristic = await service.getCharacteristic('heart_rate_measurement');
    assertOpen();
    characteristic.addEventListener('characteristicvaluechanged', onValue);
    await characteristic.startNotifications();
    notificationsStarted = true;
    assertOpen();
    return { source, deviceName: device.name, get closed() { return closed; }, close: () => close('requested') };
  } catch (error) {
    closed = true;
    // Release again after any pending setup operation settles: it may have
    // allocated a resource after an earlier abort already attempted cleanup.
    await release();
    throw error;
  }
}
