import type { AirthingsCloudClientOptions, AirthingsCloudDiscoveryOptions } from './common.js';
import type { AirthingsBusinessClient } from './business-types.js';
export type * from './business-types.js';
/**26 native read-only routes with exact expected schema hints. Account is fixed by the host;deprecated account aliases and malformed threshold path are excluded. */
export declare function createAirthingsBusinessClient(options: AirthingsCloudClientOptions): AirthingsBusinessClient;
export declare function createAirthingsBusinessClient(options: AirthingsCloudDiscoveryOptions): Pick<AirthingsBusinessClient, 'accounts'>;
