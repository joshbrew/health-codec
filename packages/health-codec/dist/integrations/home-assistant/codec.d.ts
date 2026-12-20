import type { HomeAssistantEntity, HomeAssistantEntityEvent, HomeAssistantValue, HomeAssistantObservation } from "./types.js";
export declare function object(v: unknown): Record<string, unknown>;
export declare function text(v: unknown, max?: number): string;
export declare function integer(v: unknown, min: number, max: number): number;
export declare function entityId(v: unknown): string;
export declare function fields(v: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function parseFrame(input: unknown, maximum: number): {
    message: Record<string, unknown>;
    retainedBytes: number;
};
/** Conservative accounting,including object slots/keys and nested values accumulated across wire diffs. */
export declare function cacheSize(value: unknown, limit: number): number;
/** Pinned HA2026.10.0 compressed additions/diffs;native context/attribute deletion and lc=>lu semantics. */
export declare function applyHomeAssistantEntityEvent(event: HomeAssistantEntityEvent, selected: ReadonlySet<string>, previous: ReadonlyMap<string, HomeAssistantEntity>): {
    next: Map<string, HomeAssistantEntity>;
    changed: Set<string>;
};
export declare function homeAssistantValue(observation: HomeAssistantObservation): HomeAssistantValue;
