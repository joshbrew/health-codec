import type { CloudContext, CloudProvider, CloudRatePolicy, Json } from '../../../cloud/types.js';
type Obj = {
    [key: string]: Json;
};
/** Fixed token scopes from the public OAuth specification, distinct from user permissions. */
export declare const garminBusinessScopes: readonly string[];
export interface GarminBusinessAccountOptions {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
}
/** Public business account identity. Sensor feed schemas require the approved business contract. */
export interface GarminBusinessIdentity {
    readonly userId: string;
    readonly [field: string]: unknown;
}
/** Public account-control routes only. The host supplies origin/quota/deadline/authorization enforcement. */
export declare function createGarminBusinessAccountClient(options: GarminBusinessAccountOptions): Readonly<{
    identity(): Promise<GarminBusinessIdentity & Obj>;
    permissions(): Promise<string[]>;
    /** Call only for an explicitly authorized disconnect. Identity must match before remote deletion. */
    deleteRegistration(expectedUserId: string): Promise<void>;
}>;
export interface GarminBusinessAccountProviderOptions {
    readonly id?: string;
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    /** Default 600 seconds, following the published recommendation; bounded to half of short token lifetimes. */
    readonly refreshLeewaySeconds?: number;
    readonly pollIntervalMs?: number;
    readonly rate?: CloudRatePolicy;
}
/** OAuth/account controls for approved Business applications. Does not advertise any sensor-feed or webhook support. */
export declare function createGarminBusinessAccountProvider(options: GarminBusinessAccountProviderOptions): CloudProvider;
export {};
