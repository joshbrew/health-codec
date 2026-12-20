import type { CloudCredential, CloudPage, CloudTarget, Json, CloudRatePolicy, CloudOAuthConfig, OAuthTransaction } from './types.js';
export type CloudErrorCode = 'invalid-input' | 'forbidden' | 'unauthorized' | 'reauthorization-required' | 'rate-limited' | 'transient' | 'provider-error' | 'protocol' | 'deadline' | 'closed' | 'stale' | 'capacity' | 'store';
/** Public errors deliberately exclude provider messages, tokens, URLs and payloads. */
export declare class CloudError extends Error {
    readonly code: CloudErrorCode;
    readonly retryAtMs?: number;
    readonly upstreamStatus?: number;
    constructor(code: CloudErrorCode, retryAtMs?: number, upstreamStatus?: number);
}
export declare function id(value: string): string;
export declare function text(value: string, max?: number): string;
export declare function integer(value: number, min: number, max: number): number;
export declare const time: (value: number) => number;
export declare function scopes(values: readonly string[]): readonly string[];
export declare function target(value: CloudTarget): CloudTarget;
export declare function credential(value: CloudCredential): CloudCredential;
/** Linear lexical pass; strings/ordinary JSON numbers remain unchanged. No eval or bigint JSON output. */
export declare function parseCloudJson(source: string, numericMode?: 'json' | 'lossless-integers'): unknown;
/** Strict, finite JSON only. Bounded traversal before serialization; no toJSON/getter execution. */
export declare function json(value: unknown, maxBytes?: number): Json;
export declare function page(value: CloudPage, maxRecords: number, bytes: number): CloudPage;
export declare function ratePolicy(value: CloudRatePolicy): CloudRatePolicy;
export declare function allowedUrl(input: string, allowHttpLoopback?: boolean): URL;
export declare function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T>;
export declare function retryAfterMs(value: string | null, nowMs: number): number | undefined;
export declare function randomToken(bytes?: number): string;
export declare function pkceChallenge(verifier: string): Promise<string>;
export declare function oauthAuthorization(config: CloudOAuthConfig, binding: CloudTarget, principalId: string, nowMs: number, allowHttpLoopback: boolean): Promise<{
    url: string;
    transaction: OAuthTransaction;
}>;
/** The provider supplies the exact signed message; signature format and freshness remain provider-specific. */
export declare function verifyHmacSha256(secret: Uint8Array, message: Uint8Array, hexSignature: string): Promise<boolean>;
