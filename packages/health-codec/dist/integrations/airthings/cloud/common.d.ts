import type { CloudContext, Json } from '../../../cloud/types.js';
export declare const airthingsCloudOrigins: Readonly<{
    consumer: "https://consumer-api.airthings.com";
    business: "https://ext-api.airthings.com";
    accounts: "https://accounts-api.airthings.com";
}>;
export type AirthingsCloudMode = 'consumer' | 'business';
export interface AirthingsCloudClientOptions {
    readonly request: CloudContext['request'];
    /** Pinned upstream account. This is separate from your app owner/targetUserId. */
    readonly accountId: string;
    /** Host-owned token source supports renewal without rebuilding the common handle. Secrets never belong in browser bundles. */
    readonly accessToken: string | (() => string | Promise<string>);
}
/** Discovery can list memberships before a pinned account client is constructed. */
export type AirthingsCloudDiscoveryOptions = Omit<AirthingsCloudClientOptions, 'accountId'> & {
    readonly accountId?: never;
};
export declare const text: (v: unknown, max?: number) => string;
export declare const int: (v: unknown, min?: number, max?: number) => number;
export declare function object(v: unknown): Record<string, unknown>;
export declare function fields(v: unknown, allowed: readonly string[]): Record<string, unknown>;
export declare const sha: (v: unknown) => Promise<string>;
interface Param {
    readonly name: string;
    readonly in: string;
    readonly required?: boolean;
    readonly schema: {
        readonly type: string;
        readonly enum?: readonly unknown[];
        readonly minimum?: number;
        readonly maximum?: number;
        readonly format?: string;
    };
}
export interface AirthingsCloudRoute {
    readonly path: string;
    readonly params: readonly Param[];
}
/** Shared bounded route mechanics. Only selected native route tables are included by each public entry. */
export declare function airthingsCloudRead(options: AirthingsCloudClientOptions | AirthingsCloudDiscoveryOptions, mode: AirthingsCloudMode): (route: AirthingsCloudRoute, input?: unknown) => Promise<Json>;
export declare function array(v: unknown, max?: number): unknown[];
export declare function nativeDate(v: unknown): number | undefined;
export type AirthingsJson = Json;
export {};
