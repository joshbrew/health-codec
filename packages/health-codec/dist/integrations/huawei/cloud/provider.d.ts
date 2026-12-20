import type { CloudProvider, CloudProviderRecord, Json } from "../../../cloud/types.js";
import type { HuaweiOAuthOptions } from "./auth.js";
import type { HuaweiActivityFilters } from "./requests.js";
export type HuaweiFeed = {
    readonly metric: string;
    readonly scopes: readonly string[];
} & ({
    readonly kind: "samples";
    readonly dataTypeName: string;
} | {
    readonly kind: "health-records";
    readonly dataType: string;
    readonly subDataType?: readonly string[];
} | {
    readonly kind: "activities";
    readonly filters?: HuaweiActivityFilters;
});
export interface HuaweiProviderOptions extends HuaweiOAuthOptions {
    readonly id?: string;
    readonly appVersion: string;
    readonly feeds: readonly HuaweiFeed[];
    /** Stable UTC history floor. Changing feed configuration or floor requires explicit reconciliation. */ readonly historyStartMs: number;
    readonly windowMs?: number;
    readonly overlapMs?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly maxPagesPerCycle?: number;
    /** Enterprise subscription setup is external. Only signed tuples enqueue history reconciliation; metadata/deletion claims are ignored. */
    readonly notifications?: {
        readonly secretBase64: string;
        readonly events: Readonly<Record<string, readonly string[]>>;
        readonly maxAgeMs?: number;
    };
}
export interface HuaweiWindowPart {
    readonly kind: "huawei-window-part";
    readonly windowId: string;
    readonly cycle: string;
    readonly part: number;
    readonly fromMs: number;
    readonly toMs: number;
    readonly raw: Json;
    readonly privacy?: string;
}
export interface HuaweiWindowManifest {
    readonly kind: "huawei-window-manifest";
    readonly windowId: string;
    readonly cycle: string;
    readonly parts: number;
    readonly fromMs: number;
    readonly toMs: number;
    readonly semantics: "native-query-snapshot";
}
/** Owner-scoped, demand-driven window snapshots on the shared encrypted CloudEngine. No timer starts at construction. Native deletion lists stay raw; manifests identify complete query snapshots without inventing stable sample IDs. */
export declare function createHuaweiProvider(options: HuaweiProviderOptions): CloudProvider;
/** Select only parts matching a completed manifest. Native samples, deletion lists, source clocks and boundary overlaps remain unchanged. */
export declare function assembleHuaweiWindows(records: readonly CloudProviderRecord[]): ({
    kind: "huawei-window-manifest";
    windowId: string;
    cycle: string;
    fromMs: number;
    toMs: number;
    semantics: "native-query-snapshot";
    status: "updating";
    parts: HuaweiWindowPart[];
} | {
    kind: "huawei-window-manifest";
    windowId: string;
    cycle: string;
    fromMs: number;
    toMs: number;
    semantics: "native-query-snapshot";
    status: "complete";
    parts: HuaweiWindowPart[];
})[];
