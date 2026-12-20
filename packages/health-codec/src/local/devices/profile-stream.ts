import { createBinaryFramer, createLineFramer, cytonFraming, freeEegFraming, nrfFraming, type FrameSpec } from './framing.js';
import type { DeviceProfile } from './profile-types.js';
import { peanutFields } from '../../integrations/peanut/fields.js';
import { bytes, packet, type DecoderSettings, type DeviceBytes, type DevicePacket } from './types.js';
export interface ProfileStreamOptions {
  profile: DeviceProfile;
  /** 'serial' selects the serial framing contract; BLE names select one characteristic. */
  stream: string;
  settings?: DecoderSettings;
  environment?: 'bmp280' | 'bme280';
  /** Explicit alternate firmware framing; functions stay in the worker's imported profile module. */
  framing?: FrameSpec;
}
/** One decoder/framer per physical stream. */
export function createProfileStream(options: ProfileStreamOptions) {
  const { profile } = options;
  const decoder = profile.createDecoder(options.stream, options.settings);
  const serial = options.stream === 'serial';
  if (serial && !profile.serial) throw new TypeError('Profile has no serial wire contract');
  let delivery = serial ? profile.serial!.framing : profile.ble?.streams[options.stream]?.delivery ?? 'packet';
  if (!serial && delivery === 'line' && options.settings?.textFraming !== 'line') delivery = 'packet';
  let framing = options.framing;
  if (!framing && delivery === 'cyton') framing = cytonFraming;
  if (!framing && /^freeeeg(16|32|128)$/.test(delivery)) framing = freeEegFraming(Number(delivery.slice(7)) as 16 | 32 | 128);
  if (!framing && delivery === 'nrf5x') framing = nrfFraming(options.environment);
  const binary = framing ? createBinaryFramer(framing) : undefined, line = delivery === 'line' ? createLineFramer() : undefined;
  // Protocol-3 synchronization only at code boundaries. AA AA inside a known field is ordinary data.
  const peanutBuffer = new Uint8Array(106); let peanutUsed = 0, synced = false, marker = false;
  const reset = () => { decoder.reset(); binary?.reset(); line?.reset(); peanutUsed = 0; synced = marker = false; };
  return { reset, get bufferedBytes() { return binary?.bufferedBytes ?? line?.bufferedBytes ?? peanutUsed; },
    get discardedBytes() { return binary?.discardedBytes ?? 0; },
    push(input: DeviceBytes, emit: (packet: DevicePacket) => void) {
      const chunk = bytes(input); if (chunk.length > 65536) throw new RangeError('Device input exceeds 64 KiB');
      let count = 0;
      const decode = (frame: Uint8Array) => { for (const result of decoder.decode(frame)) { if (++count > 4096) throw new RangeError('Too many packets in one device chunk'); emit(result); } };
      try {
        if (binary) binary.push(chunk, decode, skipped => { if (++count > 4096) throw new RangeError('Too many packets in device chunk'); emit({ ...packet(skipped, `${profile.id}-wire-log`), kind: 'log', text: new TextDecoder().decode(skipped), metadata: { reason: 'bytes-outside-valid-binary-frame', discardedBytes: binary.discardedBytes } }); });
        else if (line) line.push(chunk, decode);
        else if (delivery === 'peanut-code3') {
          const skipped: number[] = [];
          const flushLog = () => { if (skipped.length) { if (++count > 4096) throw new RangeError('Too many packets in device chunk'); emit({ ...packet(Uint8Array.from(skipped), 'peanut-wire-log'), kind: 'log', metadata: { reason: 'bytes-outside-known-protocol3-field' } }); skipped.length = 0; } };
          const skip = (value: number) => { skipped.push(value); if (skipped.length === 4096) flushLog(); };
          for (const value of chunk) {
            if (!synced) {
              if (marker && value === 0xaa) { synced = true; marker = false; flushLog(); }
              else { if (marker) skip(0xaa); marker = value === 0xaa; if (!marker) skip(value); }
              continue;
            }
            if (!peanutUsed && value === 0xaa) { synced = false; marker = true; continue; }
            peanutBuffer[peanutUsed++] = value;
            const field = peanutFields[peanutBuffer[0]];
            if (!field) { decode(peanutBuffer.subarray(0, peanutUsed)); synced = false; marker = false; peanutUsed = 0; continue; }
            if (peanutUsed === field.bytes + 1) { decode(peanutBuffer.subarray(0, peanutUsed)); peanutUsed = 0; }
          }
          flushLog();
        } else decode(chunk);
      } catch (error) { reset(); throw error; }
    },
    finish(emit: (packet: DevicePacket) => void) {
      binary?.finish(); line?.finish(frame => decoder.decode(frame).forEach(emit));
      if (peanutUsed || marker) throw new RangeError('Truncated Peanut field or synchronization marker');
    }
  };
}
