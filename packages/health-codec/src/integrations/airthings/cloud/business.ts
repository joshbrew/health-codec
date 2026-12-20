import { airthingsCloudRead } from './common.js';
import type { AirthingsCloudClientOptions,AirthingsCloudDiscoveryOptions } from './common.js';
import { airthingsBusinessRoutes } from './business-routes.js';
import type { AirthingsBusinessClient } from './business-types.js';
export type * from './business-types.js';
/**26 native read-only routes with exact expected schema hints. Account is fixed by the host;deprecated account aliases and malformed threshold path are excluded. */
export function createAirthingsBusinessClient(options:AirthingsCloudClientOptions):AirthingsBusinessClient;
export function createAirthingsBusinessClient(options:AirthingsCloudDiscoveryOptions):Pick<AirthingsBusinessClient,'accounts'>;
export function createAirthingsBusinessClient(options: AirthingsCloudClientOptions|AirthingsCloudDiscoveryOptions): AirthingsBusinessClient|Pick<AirthingsBusinessClient,'accounts'> { const read = airthingsCloudRead(options, 'business');if(options.accountId===undefined)return Object.freeze({accounts:()=>read(airthingsBusinessRoutes.accounts)})as unknown as Pick<AirthingsBusinessClient,'accounts'>; return Object.freeze(Object.fromEntries(Object.entries(airthingsBusinessRoutes).map(([name, route]) => [name, (query: unknown = {}) => read(route, query)]))) as unknown as AirthingsBusinessClient; }

