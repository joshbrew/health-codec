import { airthingsCloudRead, fields } from './common.js';
import type { AirthingsCloudClientOptions, AirthingsCloudDiscoveryOptions } from './common.js';
/** Consumer OpenAPI1.0.0 fields are optional unless explicitly required. Unknown JSON extensions stay on the native response. */
export interface AirthingsConsumerSensor {
    readonly sensorType?: string;
    readonly value?: number;
    readonly unit?: string;
}
export interface AirthingsConsumerSensors {
    readonly serialNumber?: string;
    readonly sensors?: readonly (AirthingsConsumerSensor | null)[];
    readonly recorded?: string | null;
    readonly batteryPercentage?: number | null;
}
export interface AirthingsConsumerPage {
    readonly results?: readonly AirthingsConsumerSensors[];
    readonly hasNext?: boolean;
    readonly totalPages?: number;
}
export interface AirthingsConsumerDevice {
    readonly serialNumber?: string;
    readonly home?: string | null;
    readonly name?: string;
    readonly type?: string;
    readonly sensors?: readonly string[];
}
export interface AirthingsConsumerDevices {
    readonly devices?: readonly AirthingsConsumerDevice[];
}
export interface AirthingsConsumerAccounts {
    readonly accounts?: readonly {
        readonly id?: string;
    }[];
}
/** The five response variants are documented individually;the schema's RemoteControlResponse reference is unresolved. No actuation method is exposed. */
export type AirthingsRenewState = {
    readonly mode: 'OFF' | 'AUTO' | 'SLEEP' | 'BOOST';
} | {
    readonly mode: 'MANUAL';
    readonly fanSpeed: 1 | 2 | 3 | 4 | 5;
};
export interface AirthingsConsumerQuery {
    readonly sn?: readonly string[];
    readonly pageNumber?: number;
    readonly unit?: 'metric' | 'imperial';
}
/** Native read-only client. accountId is pinned;no backend,timer,token exchange or sensor call occurs at construction. */
export interface AirthingsConsumerClient {
  /** List memberships. A discovery-only client exposes this method before an account is pinned. */
  accounts():Promise<AirthingsConsumerAccounts>;
  /** Device metadata and sensor capabilities in the fixed account. */
  devices():Promise<AirthingsConsumerDevices>;
  /** One native page of latest values;sn is a repeated serial-number query,not a historical filter. */
  sensors(query?:AirthingsConsumerQuery):Promise<AirthingsConsumerPage>;
  /** Last reported Renew state. No actuation is performed. */
  remoteControlState(serialNumber:string):Promise<AirthingsRenewState>;
}
export function createAirthingsConsumerClient(options:AirthingsCloudClientOptions):AirthingsConsumerClient;
export function createAirthingsConsumerClient(options:AirthingsCloudDiscoveryOptions):Pick<AirthingsConsumerClient,'accounts'>;
export function createAirthingsConsumerClient(options: AirthingsCloudClientOptions|AirthingsCloudDiscoveryOptions):AirthingsConsumerClient|Pick<AirthingsConsumerClient,'accounts'> {
    const read = airthingsCloudRead(options, 'consumer');
    if(options.accountId===undefined)return Object.freeze({accounts:()=>read({path:'/v1/accounts',params:[]})as Promise<AirthingsConsumerAccounts>});
    return Object.freeze({
        /** Current account memberships;the provider verifies the pinned account against this response. */
        accounts: () => read({ path: '/v1/accounts', params: [] }) as Promise<AirthingsConsumerAccounts>,
        /** Native device capabilities/names;does not imply every model offers every sensor. */
        devices: () => read({ path: '/v1/accounts/{accountId}/devices', params: [] }) as Promise<AirthingsConsumerDevices>,
        /** One page,maximum50 records;latest snapshots only,not historical sensor samples. */
        sensors: (query: AirthingsConsumerQuery = {}) => read({ path: '/v1/accounts/{accountId}/sensors', params: [{ name: 'sn', in: 'query', schema: { type: 'array' } }, { name: 'pageNumber', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 10000 } }, { name: 'unit', in: 'query', schema: { type: 'string', enum: ['metric', 'imperial'] } }] }, fields(query, ['sn', 'pageNumber', 'unit'])) as Promise<AirthingsConsumerPage>,
        /** Last device-reported Renew mode,not confirmation that a command has been executed.404 can mean never synced. */
        remoteControlState: (serialNumber: string) => read({ path: '/v1/accounts/{accountId}/devices/{sn}/remote-control', params: [{ name: 'sn', in: 'path', required: true, schema: { type: 'string' } }] }, { sn: serialNumber }) as Promise<AirthingsRenewState>,
    });
}
