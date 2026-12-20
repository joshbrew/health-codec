import { type PullDeviceDefinition } from "../../api/pull.js";
import { type EmotiBitMetric, type EmotiBitOptions, type EmotiBitConnection, type EmotiBitBatch, type EmotiBitDataMap } from "./types.js";
type Routes<M extends readonly EmotiBitMetric[]> = {
    readonly [K in M[number]]: {
        read: (c: EmotiBitConnection) => Promise<EmotiBitBatch>;
        select: (b: EmotiBitBatch) => EmotiBitDataMap[K] | undefined;
    };
};
/** Selected familiar getters over an already-established native packet feed. Each metric retains separate native packets/axes/header clocks: no implicit cross-channel alignment.
 * .api.connection().read() returns every packet,including logs,IBI,battery,control,unknown version/type and native truncated data.
 */
export declare function emotiBitDevice<const M extends readonly EmotiBitMetric[]>(metrics: M, input: Omit<EmotiBitOptions, "signal">): PullDeviceDefinition<Record<string, never>, EmotiBitConnection, EmotiBitBatch, Routes<M>>;
export {};
