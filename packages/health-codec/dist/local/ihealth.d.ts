/** Optional host-linked iHealth mobile SDK route. Importing this module loads no React Native runtime,vendor SDK or platform permissions. */
export { createIHealthSdkRuntime, iHealthSdkModels } from '../integrations/ihealth/native/runtime.js';
export { connectIHealthSdk } from '../integrations/ihealth/native/client.js';
export { iHealthSdkDevice } from '../integrations/ihealth/native/device.js';
export type { IHealthSdkDevice, IHealthSdkDeviceOptions } from '../integrations/ihealth/native/device.js';
export { IHealthSdkError } from '../integrations/ihealth/native/types.js';
export type * from '../integrations/ihealth/native/types.js';
