import type { CloudContext, Json } from '../../../cloud/types.js';
import type { UltrahumanDailyResponse, UltrahumanHomeMetricsResponse, UltrahumanPpgRecordingsResponse, UltrahumanBloodReportsResponse, UltrahumanBloodReportResponse, UltrahumanMetricSelection, UltrahumanMetricType } from './models.js';
export type * from './models.js';
export declare const ultrahumanOrigin = "https://partner.ultrahuman.com";
export declare const ultrahumanOAuthScopes: readonly ["profile", "ring_data", "cgm_data"];
export type UltrahumanOAuthScope = (typeof ultrahumanOAuthScopes)[number];
export declare const ultrahumanHomeMetrics: readonly ["hcho", "co", "co2", "pm1", "pm10", "pm25", "voc", "temp", "humidity", "noise", "mic", "uva", "uvb", "uvc", "red", "green", "blue", "ir", "aqi"];
export type UltrahumanHomeMetric = (typeof ultrahumanHomeMetrics)[number];
export type UltrahumanDayQuery = {
    readonly date: string;
    readonly start_epoch?: never;
    readonly end_epoch?: never;
} | {
    readonly date?: never;
    readonly start_epoch: number;
    readonly end_epoch: number;
};
export interface UltrahumanRecordingQuery {
    readonly status?: 'all' | 'completed' | 'recording';
    readonly start_epoch?: number;
    readonly end_epoch?: number;
    readonly limit?: number;
}
export interface UltrahumanReportsQuery {
    readonly start_date: string;
    readonly end_date: string;
    readonly type?: 'all' | 'purchased' | 'external';
}
export interface UltrahumanPersonalOptions {
    readonly request: CloudContext['request'];
    readonly token: string;
    /** Fixed, host-authorized target. No read query may override it. Upstream must also have the user's sharing grant. Omit for the token owner's data. */
    readonly targetEmail?: string;
}
export type UltrahumanHomeQuery = {
    readonly mac_address: string;
    readonly metrics: readonly UltrahumanHomeMetric[];
} & ({
    readonly start_date?: string;
    readonly start_epoch?: never;
    readonly end_epoch?: never;
} | {
    readonly start_date?: never;
    readonly start_epoch: number;
    readonly end_epoch: number;
});
type Obj = Record<string, Json>;
export declare function uhObject(v: unknown): Obj;
export declare function uhText(v: unknown, max?: number): string;
export declare function uhInteger(v: unknown, min?: number, max?: number): number;
/** Calendar label in the user's latest timezone, not a midnight UTC timestamp. */
export declare function ultrahumanDate(v: unknown): string;
/** Personal API auth uses the token verbatim in Authorization. OAuth uses a separate Bearer-only client below. No network activity during construction. */
export declare function createUltrahumanPersonalClient(options: UltrahumanPersonalOptions): Readonly<{
    /** Full native ring/CGM metrics, grouped upstream by local calendar date. */
    daily(input: UltrahumanDayQuery): Promise<UltrahumanDailyResponse>;
    /** Home environmental fields have their own device timezone, units and native sampling, not physiological channels. */
    home(input: UltrahumanHomeQuery): Promise<UltrahumanHomeMetricsResponse>;
    /** Recording metadata only. Developer Mode acquisition is started/stopped in the vendor app, not by this read API.
     * download_url is a temporary credential: keep the response in memory; never include it in logs or durable polling records.
     * has_more has no documented cursor/offset. Use explicit time-window reconciliation; a saturated interval cannot be declared complete.
     */
    ppgRecordings(input?: UltrahumanRecordingQuery): Promise<UltrahumanPpgRecordingsResponse>;
    bloodReports(input: UltrahumanReportsQuery): Promise<UltrahumanBloodReportsResponse>;
    bloodReport(reportId: string | number): Promise<UltrahumanBloodReportResponse>;
}>;
/** Separate OAuth resource routes. Their public page does not publish response schemas; raw native envelopes stay explicitly open. */
export declare function createUltrahumanOAuthClient(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly scopes: readonly UltrahumanOAuthScope[];
}): Readonly<{
    metrics(input: {
        readonly date: string;
    }): Promise<Readonly<Record<string, unknown>>>;
    userInfo(): Promise<Readonly<Record<string, unknown>>>;
}>;
/** Explicit opt-in projection; selected native objects are shared with raw. No missing metric or date is filled with zero/null. */
export declare function selectUltrahumanMetrics<const K extends UltrahumanMetricType>(raw: UltrahumanDailyResponse, types: readonly K[]): UltrahumanMetricSelection<K>;
export interface UltrahumanTokenResult {
    readonly accessToken: string;
    readonly refreshToken: string;
    readonly expiresInSeconds: number;
    readonly scopes: readonly UltrahumanOAuthScope[];
    readonly createdAtSeconds?: number;
}
/** State storage/one-use validation belongs to the host/cloud engine. A state value is mandatory here even though upstream marks it optional. */
export declare function ultrahumanAuthorizationUrl(input: {
    clientId: string;
    redirectUri: string;
    state: string;
    scopes: readonly UltrahumanOAuthScope[];
}): string;
export declare function createUltrahumanOAuth(options: {
    request: CloudContext['request'];
    clientId: string;
    clientSecret: string;
}): Readonly<{
    /** Confidential code exchange only. Caller validates state and the original redirect before invoking. No undocumented PKCE downgrade/retry. */
    exchange(input: {
        code: string;
        redirectUri: string;
    }): Promise<{
        accessToken: string;
        refreshToken: string;
        expiresInSeconds: number;
        scopes: ("cgm_data" | "profile" | "ring_data")[];
        createdAtSeconds?: number | undefined;
    }>;
    /** Rotation is mandatory: persist the returned refresh token before further reads. Never retry a token already consumed by a failed persistence step. */
    refresh(input: {
        refreshToken: string;
        scopes: readonly UltrahumanOAuthScope[];
    }): Promise<{
        accessToken: string;
        refreshToken: string;
        expiresInSeconds: number;
        scopes: ("cgm_data" | "profile" | "ring_data")[];
        createdAtSeconds?: number | undefined;
    }>;
    revoke(tokenValue: string): Promise<void>;
}>;
export interface UltrahumanPpgLine {
    readonly ts: number;
    readonly samples: readonly number[];
    readonly [field: string]: unknown;
}
/** Incremental NDJSON parser after an explicit bounded gzip-decompression step. ts is the native Unix millisecond record timestamp; per-sample times are not synthesized. */
export declare function readUltrahumanPpg(input: AsyncIterable<Uint8Array>, options?: {
    signal?: AbortSignal;
    maxBytes?: number;
    maxLineBytes?: number;
    maxSamplesPerLine?: number;
}): AsyncGenerator<{
    readonly raw: UltrahumanPpgLine;
    readonly text: string;
}>;
/** Explicit host-owned download. Never forwards the account token to S3; validates expiry, HTTPS/origin and size. Caller supplies redirect-free authorized byte transport. */
export declare function createUltrahumanPpgDownloader(options: {
    readonly allowedOrigins: readonly string[];
    readonly requestBytes: (input: {
        readonly url: string;
        readonly maxResponseBytes: number;
    }) => Promise<{
        readonly bytes: Uint8Array;
        readonly contentType: string;
    }>;
    readonly authorize: (input: {
        sessionId: string;
        url: string;
    }) => void | Promise<void>;
    readonly now?: () => number;
    readonly maxResponseBytes?: number;
}): Readonly<{
    download(record: {
        readonly session_id?: unknown;
        readonly status?: unknown;
        readonly download_url?: unknown;
        readonly download_expires_at?: unknown;
    }): Promise<{
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
}>;
