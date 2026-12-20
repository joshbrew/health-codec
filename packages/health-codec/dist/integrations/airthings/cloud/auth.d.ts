import type { CloudContext, CloudCredential } from '../../../cloud/types.js';
import type { AirthingsCloudMode } from './common.js';
export interface AirthingsClientCredentials {
    readonly clientId: string;
    readonly clientSecret: string;
}
export declare const airthingsCloudScopes: Readonly<{
    consumer: "read:device:current_values";
    business: "read:device";
}>;
export interface AirthingsTokenResponse {
    readonly access_token: string;
    readonly token_type?: string;
    readonly expires_in: number;
    readonly refresh_token?: string;
    readonly scope?: string | readonly string[];
}
/** Confidential host helper. Consumer supports client credentials only;Business may renew an explicitly supplied code-flow refresh token. No token is logged or put in a status/reading. */
export declare function createAirthingsAuth(mode: AirthingsCloudMode, input: AirthingsClientCredentials): Readonly<{
    clientCredentials: (request: CloudContext['request'], nowMs: number) => Promise<CloudCredential>;
    /** Client credentials re-grants have no refresh token. Business OAuth rotations require a replacement refresh token. */
    renew: (ctx: Pick<CloudContext, 'request' | 'credential' | 'nowMs'>) => Promise<CloudCredential>;
}>;
