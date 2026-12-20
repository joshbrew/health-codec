import type { CloudContext, CloudCredential, CloudOAuthConfig, CloudResponse } from '../../../cloud/types.js';
export declare const honorAccountOrigin = "https://hnoauth-login.cloud.honor.com";
export interface HonorTokenResult {
    readonly access_token: string;
    readonly expires_in: number;
    readonly refresh_token?: string;
    /** Returned by HONOR, but not used as identity proof or decoded without JWT verification. */
    readonly id_token?: string;
    readonly scope: string;
    readonly token_type: 'Bearer';
    readonly [extension: string]: unknown;
}
export interface HonorTokenInfo {
    readonly open_id: string;
    readonly scope: string;
    readonly union_id?: string;
    readonly expire_in: number;
    readonly client_id: string;
    readonly [extension: string]: unknown;
}
export interface HonorOAuthOptions {
    readonly appId: string;
    /** Confidential account OAuth secret; distinct option from the Health Kit request-signing secretId. */
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly scopes: readonly string[];
    /** Successful introspections are retained until expiry, never evicted while valid. Default 128; capacity failure is explicit. */
    readonly maxCachedTokens?: number;
}
type RequestContext = Pick<CloudContext, 'request' | 'signal' | 'nowMs' | 'target'>;
type ExchangeContext = RequestContext & {
    readonly code: string;
    readonly redirectUri: string;
    readonly verifier?: string;
    readonly requestedScopes: readonly string[];
};
export declare const honorAuthText: (v: unknown, max?: number) => string;
export declare const honorAuthInteger: (v: unknown, min?: number, max?: number) => number;
export declare const honorAuthObject: (v: unknown) => Record<string, unknown>;
/** Read-only HONOR scopes plus required openid. No Huawei scope or arbitrary authorization capability is accepted. */
export declare function honorReadScopes(input: readonly string[]): readonly any[];
/** Exact confidential HONOR account contracts. CloudEngine owns one-use owner-bound state and durable refresh rotation. No fetch/timer or public secret storage. */
export declare function createHonorOAuth(options: HonorOAuthOptions): Readonly<{
    config: CloudOAuthConfig;
    /** Successful results cached per token in this host instance until expire_in. A private copy protects future verification from caller mutation. Cache is bounded; restart requires fresh verification. */
    tokenInfo: (ctx: RequestContext, accessToken: string) => Promise<CloudResponse<HonorTokenInfo>>;
    verify: (ctx: CloudContext) => Promise<{
        providerUserId: string;
        scopes: readonly any[];
    }>;
    /** CloudEngine callback only: validates its persisted redirect/requested scope binding; no public state/code exchange shortcut. */
    exchange: (ctx: ExchangeContext) => Promise<CloudCredential>;
    refresh: (ctx: CloudContext) => Promise<CloudCredential>;
    /** Privileged host operation: revokes HONOR's AT/RT pair. Also disconnect the local CloudEngine account, even if remote revocation fails. */
    revoke: (ctx: CloudContext) => Promise<CloudResponse<Readonly<Record<string, never>>>>;
}>;
export type HonorOAuth = ReturnType<typeof createHonorOAuth>;
export {};
