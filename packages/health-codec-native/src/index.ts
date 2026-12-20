import { registerPlugin } from '@capacitor/core';
import type { NativeHealthBridge } from 'health-codec/local/health';
/** Explicit registration; importing this module does not request access or collect data. */
export function createCapacitorHealthBridge(): NativeHealthBridge {
  return registerPlugin<NativeHealthBridge>('HealthCodecHealth', { web: () => import('./web.js').then(m => new m.HealthCodecHealthWeb()) });
}
