import { type ClinicalHttpOptions, type ClinicalRequest } from "./http.js";
export interface SmartConfiguration {
    readonly authorization_endpoint?: string;
    readonly token_endpoint: string;
    readonly capabilities?: readonly string[];
    readonly scopes_supported?: readonly string[];
    readonly code_challenge_methods_supported?: readonly string[];
    readonly token_endpoint_auth_methods_supported?: readonly string[];
    readonly token_endpoint_auth_signing_alg_values_supported?: readonly string[];
    readonly [extension: string]: unknown;
}
export interface SmartToken {
    readonly access_token: string;
    readonly token_type: string;
    readonly expires_in?: number;
    readonly refresh_token?: string;
    readonly scope?: string;
    readonly patient?: string;
    readonly encounter?: string;
    readonly fhirUser?: string;
    /** Opaque token only. OIDC signature/issuer/audience/nonce verification is NOT implemented; do not infer identity from it. */
    readonly id_token?: string;
    readonly [extension: string]: unknown;
}
export interface SmartTransaction {
    readonly baseUrl: string;
    readonly clientId: string;
    readonly redirectUri: string;
    readonly state: string;
    readonly codeVerifier: string;
    readonly scope: string;
    readonly expiresAt: number;
}
export type SmartAuthentication = {
    readonly type: "none";
} | {
    readonly type: "secret-basic";
    readonly secret: string;
} | {
    readonly type: "private-key-jwt";
    readonly createAssertion: (audience: string) => Promise<string>;
};
export interface SmartClientOptions extends ClinicalHttpOptions {
    readonly baseUrl: string;
    readonly clientId: string;
    /** Extra OAuth origins explicitly approved by the host; same FHIR origin is always allowed. No discovery-driven arbitrary origin trust. */
    readonly allowedOAuthOrigins?: readonly string[];
    readonly authentication?: SmartAuthentication;
}
/** WebCrypto SMART private-key assertion. Key stays host-owned; public-key registration/JWKS hosting is external. */
export declare function createSmartAssertion(options: {
    readonly clientId: string;
    readonly tokenEndpoint: string;
    readonly privateKey: CryptoKey;
    readonly kid: string;
    readonly algorithm: "RS384" | "ES384";
    readonly allowHttpLoopback?: boolean;
}): Promise<string>;
/** SMART discovery/PKCE, refresh and backend-token requests. Explicit state ownership; no browser navigation, persistent token store, polling or implicit retries. */
export declare function createSmartClient(options: SmartClientOptions): Readonly<{
    discover: (request?: ClinicalRequest) => Promise<Readonly<SmartConfiguration>>;
    begin(input: {
        readonly redirectUri: string;
        readonly scopes: readonly string[];
        readonly launch?: string;
    }, request?: ClinicalRequest): Promise<Readonly<{
        authorizationUrl: string;
        transaction: Readonly<{
            baseUrl: string;
            clientId: string;
            redirectUri: string;
            state: string;
            codeVerifier: string;
            scope: string;
            expiresAt: number;
        }>;
    }>>;
    /** Restore only a trusted transaction from your server/session store after navigation. Never accept the verifier/transaction from untrusted callback query data. */
    restore: (tx: SmartTransaction) => void;
    exchange(input: {
        readonly code: string;
        readonly state: string;
    }, request?: ClinicalRequest): Promise<Readonly<{
        data: SmartToken;
        raw: SmartToken;
        receivedAt: number;
    }>>;
    refresh(input: {
        readonly refreshToken: string;
        readonly scopes?: readonly string[];
    }, request?: ClinicalRequest): Promise<Readonly<{
        data: SmartToken;
        raw: SmartToken;
        receivedAt: number;
    }>>;
    backendToken(input: {
        readonly scopes: readonly string[];
        readonly privateKey: CryptoKey;
        readonly kid: string;
        readonly algorithm: "RS384" | "ES384";
    }, request?: ClinicalRequest): Promise<Readonly<{
        data: SmartToken;
        raw: SmartToken;
        receivedAt: number;
    }>>;
    close(): void;
}>;
export type SmartClient = ReturnType<typeof createSmartClient>;
export interface SmartTokenProviderOptions {
    /** Bind this callback to one host-approved account/tenant/scope/key set. Refresh-token rotation/persistence stays inside the host callback. */
    readonly obtain: (signal: AbortSignal) => Promise<{
        readonly data: SmartToken;
        readonly receivedAt: number;
    }>;
    readonly timeoutMs?: number;
}
/** In-memory demand-only access-token cache. One in-flight renewal shared by readers; no interval/polling, disk storage or 401 replay.
 * Caller abort detaches only that waiter. invalidate/close abort the owned renewal and prevent a late result restoring stale credentials.
 */
export declare function createSmartTokenProvider(options: SmartTokenProviderOptions): Readonly<{
    getAccessToken(signal?: AbortSignal): Promise<string>;
    invalidate: () => void;
    close(): void;
}>;
