import type { AirthingsClientCredentials } from './auth.js';
import type { AirthingsCloudMode } from './common.js';
export interface AirthingsCredentialFetchOptions {
    readonly fetch?: typeof fetch;
    readonly signal?: AbortSignal;
    readonly clock?: () => number;
    readonly timeoutMs?: number;
}
/** One explicit confidential-host grant request. Fixed origin,32KiB reply limit,10s default deadline,no redirects/cookies/retries/timer left alive. Later renewal belongs to the cloud engine. */
export declare function fetchAirthingsCredentials(mode: AirthingsCloudMode, credentials: AirthingsClientCredentials, options?: AirthingsCredentialFetchOptions): Promise<import("../../../cloud/types.js").CloudCredential>;
