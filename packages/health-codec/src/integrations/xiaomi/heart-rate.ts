import { heartRateDevice, type HeartRateSetupOptions, type LocalBufferOptions } from '../../api/local.js';
import { healthAction } from '../../api/index.js';
import type { HealthOperationContext } from '../../api/types.js';

/** Documented setting paths; host selection is not firmware, GATT or model-identity verification. */
export const xiaomiHeartRateModels = Object.freeze([
  'smart-band-10', 'smart-band-11', 'smart-band-10-pro', 'smart-band-10-pro-nfc',
  'smart-band-10-pro-ceramic', 'watch-s4-41mm',
] as const);
export type XiaomiHeartRateModel = typeof xiaomiHeartRateModels[number];
export type XiaomiHeartRateSetup = HeartRateSetupOptions & {
  /** Confirm the selected model's on-device Share HR/HR broadcast setting.
   * Missing/false returns guidance before chooser or radio I/O. This is a host assertion, not SDK detection. */
  readonly broadcastEnabled?: boolean;
};
const guidance: Record<XiaomiHeartRateModel, string> = {
  'smart-band-10': 'On Smart Band 10, open Settings > Share HR > Turn on, then select the actual broadcasting device.',
  'smart-band-11': 'On Smart Band 11, open Settings > Share HR > On, then select the actual broadcasting device.',
  'smart-band-10-pro': 'On Smart Band 10 Pro, open Settings > Workout settings > HR broadcast, then select the actual broadcasting device.',
  'smart-band-10-pro-nfc': 'On Smart Band 10 Pro NFC, open Settings > Workout settings > HR broadcast, then select the actual broadcasting device.',
  'smart-band-10-pro-ceramic': 'On Smart Band 10 Pro Ceramic Edition, open Workout > Workout settings > HR broadcast and enable it, then select the actual broadcasting device.',
  'watch-s4-41mm': 'On Watch S4 41mm, enable HR broadcast in the watch settings, then select the actual broadcasting device.',
};
/** Selected-model Bluetooth HR broadcast, using the one canonical SIG service probe/decoder and owned callback lifecycle.
 * Native BPM, optional RR/contact/energy and host receipt clock retain the standard meaning.
 * No raw PPG, private pairing/history, computed HRV, cloud login or inferred other-model compatibility.
 * Inject the existing Capacitor Bluetooth transport for mobile; this entry loads no native plugin.
 */
export function xiaomiHeartRateDevice(model: XiaomiHeartRateModel, bounds: LocalBufferOptions = {}) {
  if (!xiaomiHeartRateModels.includes(model)) throw new TypeError('Select a documented Xiaomi HR broadcast model');
  const base = heartRateDevice(bounds);
  const allowed = new Set(['targetUserId', 'connectionId', 'device', 'bluetooth', 'transport', 'clock', 'shutdownTimeoutMs', 'signal', 'broadcastEnabled']);
  return Object.freeze({ ...base, id: `xiaomi-heart-rate-${model}`,
    async setup(input: XiaomiHeartRateSetup, context: HealthOperationContext) {
      if (!input || typeof input !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new TypeError('Use explicit Xiaomi heart-rate setup fields');
      const selected: Record<string, unknown> = {};
      for (const key of Reflect.ownKeys(input)) {
        const field = Object.getOwnPropertyDescriptor(input, key)!;
        if (typeof key !== 'string' || !allowed.has(key) || !field.enumerable || !('value' in field)) throw new TypeError('Unsupported Xiaomi heart-rate setup field');
        selected[key] = field.value;
      }
      if (selected.broadcastEnabled !== undefined && typeof selected.broadcastEnabled !== 'boolean') throw new TypeError('Confirm HR broadcast with a boolean');
      if (selected.broadcastEnabled !== true) return healthAction({ kind: 'bluetooth', description: guidance[model] });
      const { broadcastEnabled: _enabled, ...native } = selected;
      return base.setup(native as unknown as HeartRateSetupOptions, context);
    },
  });
}
