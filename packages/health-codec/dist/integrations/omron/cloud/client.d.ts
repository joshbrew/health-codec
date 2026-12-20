import type { CloudContext, Json } from "../../../cloud/types.js";
import type { OmronUsMetric, OmronUsDataOptions, OmronMeasurementQuery, OmronMeasurementPage, OmronTokenResponse, OmronNotification } from "./types.js";
export type * from "./types.js";
/** Exact US staging/production origins from the public Partner API guide. No arbitrary endpoint or regional fallback. */
export declare function omronUsEndpoints(environment: "sandbox" | "production"): Readonly<{
    authorization: string;
    token: string;
    measurements: string;
    revocation: string;
}>;
/** Server-only authenticated Partner API reads. Host request owns byte/deadline/quota/origin policy and verified account binding.
 * Explicit notification/authorization gate is required;no internal timer,retry,token refresh or provider/user switching.
 */
export declare function createOmronUsDataClient(options: OmronUsDataOptions): Readonly<{
    measurements: <const K extends OmronUsMetric>(input: OmronMeasurementQuery<K>) => Promise<OmronMeasurementPage<K>>;
    /** Bounded explicit page walk. Follows only scalar same-type keys,stops on empty page/key absence,rejects repeated keys. */
    pages<const K extends OmronUsMetric>(input: OmronMeasurementQuery<K>, options?: {
        readonly maxPages?: number;
    }): AsyncGenerator<OmronMeasurementPage<K>, void, unknown>;
}>;
export interface OmronUsOAuthOptions {
    readonly environment: "sandbox" | "production";
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly request: CloudContext["request"];
}
/** Host-side OAuth functions. Native tokens remain host-only;host must validate issuer/audience/signature/nonce before trusting id_token claims. */
export declare function createOmronUsOAuth(options: OmronUsOAuthOptions): Readonly<{
    authorizationUrl(input: {
        readonly state: string;
        readonly scopes: readonly string[];
        readonly nonce?: string;
    }): string;
    exchangeCode: (input: {
        readonly code: string;
        readonly scopes: readonly string[];
    }) => Promise<OmronTokenResponse>;
    refresh: (refreshToken: string) => Promise<OmronTokenResponse>;
    /** Explicit remote consent revocation. Provider notes existing access tokens may outlive refresh-token revocation. */
    revoke(refreshToken: string): Promise<Json>;
}>;
/** Parse only a wakeup hint;this is not signature/identity verification or permission to choose a target account. */
export declare function parseOmronUsNotification(value: unknown): OmronNotification;
