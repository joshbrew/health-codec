import type { WhoopWireResponses } from './expected-whoop.js';
export type * from './expected-whoop.js';
import type { CloudContext, CloudProvider, CloudRatePolicy, Json } from '../../../cloud/types.js';
type Obj = {
    [key: string]: Json;
};
export declare const whoopScopes: readonly string[];
export declare const whoopCollections: Readonly<{
    cycles: Readonly<{
        route: "cycle";
        scope: "read:cycles";
    }>;
    recoveries: Readonly<{
        route: "recovery";
        scope: "read:recovery";
    }>;
    sleep: Readonly<{
        route: "activity/sleep";
        scope: "read:sleep";
    }>;
    workouts: Readonly<{
        route: "activity/workout";
        scope: "read:workout";
    }>;
}>;
type Collection = keyof typeof whoopCollections;
export interface WhoopQuery {
    readonly start?: string;
    readonly end?: string;
    readonly nextToken?: string;
    readonly limit?: number;
}
/** Host-only exact read routes. request must enforce origin, quotas, JSON/byte bounds and deadlines. */
export declare function createWhoopDataClient(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
}): Readonly<{
    list<K extends Collection>(metric: K, input?: WhoopQuery): Promise<WhoopWireResponses[{
        cycles: 'getCycleCollection';
        recoveries: 'getRecoveryCollection';
        sleep: 'getSleepCollection';
        workouts: 'getWorkoutCollection';
    }[K]] & Obj>;
    cycle: (id: string | number) => Promise<import("./expected-whoop.js").WhoopWireCycle & Obj>;
    sleep: (id: string) => Promise<import("./expected-whoop.js").WhoopWireSleep & Obj>;
    workout: (id: string) => Promise<import("./expected-whoop.js").WhoopWireWorkoutV2 & Obj>;
    sleepForCycle: (id: string | number) => Promise<import("./expected-whoop.js").WhoopWireSleep & Obj>;
    recoveryForCycle: (id: string | number) => Promise<import("./expected-whoop.js").WhoopWireRecovery & Obj>;
    profile: () => Promise<import("./expected-whoop.js").WhoopWireUserBasicProfile & Obj>;
    bodyMeasurements: () => Promise<import("./expected-whoop.js").WhoopWireUserBodyMeasurement & Obj>;
    mapActivity: (v1Id: string | number) => Promise<import("./expected-whoop.js").WhoopWireActivityIdMappingResponse & Obj>;
}>;
/** Explicit remote revocation; separate from engine.disconnect. No call occurs at construction. */
export declare function revokeWhoopAccess(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
}): Promise<void>;
export interface WhoopOptions {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly historyStartMs: number;
    readonly id?: string;
    readonly scopes?: readonly string[];
    readonly windowDays?: number;
    readonly reconciliationDays?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly webhookMaxAgeMs?: number;
    readonly rate?: CloudRatePolicy;
    /** Targeted recovery needs read:sleep to resolve a webhook sleep UUID to its cycle. */
    readonly recoveryWebhooks?: 'targeted' | 'reconcile';
}
/** WHOOP V2 consumer OAuth adapter. Original fields retained; no constructor timers/network. */
export declare function createWhoopProvider(options: WhoopOptions): CloudProvider;
