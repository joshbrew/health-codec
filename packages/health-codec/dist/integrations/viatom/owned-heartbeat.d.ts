/** Optional device heartbeat only. One settled request at a time;never schedules past abort/closed ownership. */
export declare function createViatomHeartbeat(o: {
    readonly ready: Promise<void>;
    readonly signal: AbortSignal;
    readonly intervalMs?: number;
    readonly closed: () => boolean;
    readonly run: () => Promise<unknown>;
    readonly fail: (error: unknown) => void;
}): {
    close: () => void;
    stats: () => {
        automaticHeartbeats: number;
        skippedHeartbeatTicks: number;
    };
};
