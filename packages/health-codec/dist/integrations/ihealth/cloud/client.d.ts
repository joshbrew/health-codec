import type { CloudContext } from '../../../cloud/types.js';
import type { IHealthMetric, IHealthApiName, IHealthDataOptions, IHealthQuery, IHealthPage, IHealthProfile, IHealthTokenResponse, IHealthAuthorizationGrant, IHealthUnbindingResponse, IHealthNotification } from './types.js';
export type * from './types.js';
/** Select supported API names from the native grant string. Unknown future names remain on the unmodified grant;they do not create routes. */
export declare function parseIHealthApiNames(value: string): readonly any[];
/** Fixed global-US contract origins. A regional-unavailable response never redirects credentials to another host. */
export declare function iHealthEndpoints(): Readonly<{
    origin: "https://api.ihealthlabs.com:8443";
    authorization: string;
    token: string;
    unbinding: "https://api.ihealthlabs.com/OpenApiV2/user/unbinding.json";
}>;
/** Documented native unit-code labels;no automatic conversion or replacement of unknown codes. */
export declare const iHealthUnitCodes: Readonly<{
    HeightUnit: Readonly<{
        0: "cm";
        1: "feet";
    }>;
    WeightUnit: Readonly<{
        0: "kg";
        1: "lbs";
        2: "stone";
    }>;
    BPUnit: Readonly<{
        0: "mmHg";
        1: "KPa";
    }>;
    BGUnit: Readonly<{
        0: "mg/dl";
        1: "mmol/l";
    }>;
    FoodUnit: Readonly<{
        0: "oz";
        1: "g";
    }>;
    DistanceUnit: Readonly<{
        0: "km";
        1: "mile";
    }>;
    TemperatureUnit: Readonly<{
        0: "degC";
        1: "degF";
    }>;
}>;
/** Host-side account-bound JSON reads. Requires assigned SC/per-API SV values and a verified token subject.
 * No timers,implicit retries,HTTP implementation,token storage or SDK. Host request owns abort/byte/quota/status/no-redirect policy.
 */
export declare function createIHealthDataClient(options: IHealthDataOptions): Readonly<{
    measurements: <const M extends IHealthMetric>(m: M, input?: IHealthQuery) => Promise<IHealthPage<M>>;
    /** Explicit bounded page walk. Every page reauthorizes;links cannot change host,user,metric,credentials or query bounds. */
    pages<const M extends IHealthMetric>(m: M, input?: IHealthQuery, options?: {
        readonly maxPages?: number;
    }): AsyncGenerator<IHealthPage<M>, void, unknown>;
    /** Fetch only this token subject's profile. Portrait URLs are data,never downloaded automatically. */
    profile(input?: {
        readonly locale?: IHealthQuery['locale'];
    }): Promise<IHealthProfile>;
}>;
export interface IHealthOAuthOptions {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly request: CloudContext['request'];
}
/** Native server-side GET token flows as documented/reference-client verified. Secrets in query URLs must be redacted by the host transport/logging layer. */
export declare function createIHealthOAuth(options: IHealthOAuthOptions): Readonly<{
    /** State is carried inside the documented redirect-URI query mechanism. Host stores/consumes it and verifies callback state before exchange. No undocumented top-level state/PKCE behavior is assumed. */
    authorizationRequest(input: {
        readonly apiNames: readonly IHealthApiName[];
        readonly state: string;
    }): Readonly<{
        url: string;
        redirectUri: string;
    }>;
    exchangeCode(input: {
        readonly code: string;
        readonly redirectUri: string;
    }): Promise<IHealthAuthorizationGrant>;
    /** Native response_type=refresh_token (not grant_type). Rotate stored tokens atomically;UserID,if returned,must match the host's grant. */
    refresh: (input: {
        readonly refreshToken: string;
        readonly providerUserId: string;
        readonly redirectUri: string;
    }) => Promise<IHealthTokenResponse>;
    /** Explicit server-side consent unbinding;does not delete archives or claim all tokens have been invalidated. */
    unbind(input: {
        readonly accessToken: string;
        readonly providerUserId: string;
    }): Promise<IHealthUnbindingResponse>;
}>;
/** Unsigned/unverified wakeup hints only. No parsing of comma-separated time into a chronology or deletion claim. */
export declare function parseIHealthNotifications(value: unknown): readonly IHealthNotification[];
