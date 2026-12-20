export { callbackDevice, LocalDeviceError } from './callback.js';
export type {
  LocalReadRequest,
  LocalConnection,
  LocalCallbacks,
  LocalRoute,
  LocalBufferStats,
  CallbackDeviceOptions,
  CallbackDeviceDefinition,
} from './callback.js';
export { pullDevice } from './pull.js';
export type { PullConnection, PullRoute, PullDeviceOptions, PullDeviceDefinition } from './pull.js';

export interface LocalBufferOptions {
  readonly maxBufferedReadings?: number;
  readonly maxBufferedBytes?: number;
}
export { heartRateDevice, type HeartRateSetupOptions } from './local-heart-rate.js';
export { serialDevice, type SerialSetupOptions } from './local-serial.js';
export { bangleDevice } from '../integrations/banglejs/device.js';
export type { BangleSetupOptions } from '../integrations/banglejs/device.js';
