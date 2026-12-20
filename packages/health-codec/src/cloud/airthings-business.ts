/** Optional Business cloud entry;no Consumer route table,BLE,Atom,server or backend imported. */
export { createAirthingsBusinessClient } from '../integrations/airthings/cloud/business.js';
export type * from '../integrations/airthings/cloud/business-types.js';
export { airthingsBusinessDevice } from '../integrations/airthings/cloud/devices.js';
export { createAirthingsAuth, airthingsCloudScopes } from '../integrations/airthings/cloud/auth.js';
export type { AirthingsClientCredentials, AirthingsTokenResponse } from '../integrations/airthings/cloud/auth.js';
export type { AirthingsCloudClientOptions } from '../integrations/airthings/cloud/common.js';
export { airthingsBusinessHistoryCollections } from '../integrations/airthings/cloud/provider.js';
export type { AirthingsBusinessProviderOptions, AirthingsBusinessFeed } from '../integrations/airthings/cloud/provider.js';
import { airthingsCloudProvider } from '../integrations/airthings/cloud/provider.js';
import { createAirthingsBusinessClient } from '../integrations/airthings/cloud/business.js';
import type { AirthingsBusinessProviderOptions } from '../integrations/airthings/cloud/provider.js';
/** Selected latest/history feeds;one bounded native page per demand. Native device/segment/location tools remain separately available. */
export function createAirthingsBusinessProvider<const Feeds extends readonly import('../integrations/airthings/cloud/provider.js').AirthingsBusinessFeed[]>(options: Omit<AirthingsBusinessProviderOptions, 'feeds'> & {
    readonly feeds: Feeds;
}): import('./types.js').CloudTypedProvider<{
    [F in Feeds[number] as F['metric']]: import('../integrations/airthings/cloud/archive-types.js').AirthingsBusinessArchive<F['collection']>;
}> { return airthingsCloudProvider('business', options, createAirthingsBusinessClient) as import('./types.js').CloudTypedProvider<{
    [F in Feeds[number] as F['metric']]: import('../integrations/airthings/cloud/archive-types.js').AirthingsBusinessArchive<F['collection']>;
}>; }
export type { AirthingsBusinessArchive } from '../integrations/airthings/cloud/archive-types.js';
export { fetchAirthingsCredentials } from '../integrations/airthings/cloud/bootstrap.js';
export type { AirthingsCredentialFetchOptions } from '../integrations/airthings/cloud/bootstrap.js';
