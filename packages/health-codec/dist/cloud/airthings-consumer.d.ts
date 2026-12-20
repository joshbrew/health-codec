/** Optional Consumer cloud entry;no BLE,Atom,Business route table or native backend. Confidential auth belongs on a trusted host. */
export { createAirthingsConsumerClient } from '../integrations/airthings/cloud/consumer.js';
export type * from '../integrations/airthings/cloud/consumer.js';
export { airthingsConsumerDevice } from '../integrations/airthings/cloud/devices.js';
export type { AirthingsConsumerSensorBindings } from '../integrations/airthings/cloud/devices.js';
export { createAirthingsAuth, airthingsCloudScopes } from '../integrations/airthings/cloud/auth.js';
export type { AirthingsClientCredentials, AirthingsTokenResponse } from '../integrations/airthings/cloud/auth.js';
export type { AirthingsCloudClientOptions } from '../integrations/airthings/cloud/common.js';
export type { AirthingsConsumerProviderOptions } from '../integrations/airthings/cloud/provider.js';
import type { AirthingsConsumerProviderOptions } from '../integrations/airthings/cloud/provider.js';
/** Latest snapshots only. Explicit selected serials and account;existing engine owns quota,encrypted credentials,scheduling and callbacks. */
export declare function createAirthingsConsumerProvider(options: AirthingsConsumerProviderOptions): import('./types.js').CloudTypedProvider<{
    current: import('../integrations/airthings/cloud/archive-types.js').AirthingsConsumerArchive;
}>;
export type { AirthingsConsumerArchive } from '../integrations/airthings/cloud/archive-types.js';
export { fetchAirthingsCredentials } from '../integrations/airthings/cloud/bootstrap.js';
export type { AirthingsCredentialFetchOptions } from '../integrations/airthings/cloud/bootstrap.js';
