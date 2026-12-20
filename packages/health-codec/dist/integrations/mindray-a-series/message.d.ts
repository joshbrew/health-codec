import { type Hl7Message } from "../../clinical/hl7-v2.js";
import { type PcdField } from "../ihe-pcd/types.js";
import type { MindrayAseriesObservationOptions, MindrayAseriesObservationFields } from "./observations-types.js";
export declare function mindrayAseriesParseOptions(input: MindrayAseriesObservationOptions): Readonly<{
    profile: import("./types.js").MindrayAseriesProfile;
    encoding?: "ascii" | "utf-8";
    signal?: AbortSignal;
    maxMessageBytes: number;
    maxSegments: number;
    maxFieldsPerSegment: number;
    maxFields: number;
    maxSamples: number;
    maxTotalSamples: number;
}>;
export declare function aSeriesError(error: unknown): never;
export declare function aSeriesMessage(input: Uint8Array | import("../../clinical/hl7-v2.js").Hl7Message, options: MindrayAseriesObservationOptions, kind: "observations" | "alerts"): Hl7Message;
/** One canonical lossless20field OBX projection,shared across R01 and R40;callers choose value cardinality. */
export declare function aSeriesObx<V>(message: Hl7Message, segmentIndex: number, observationIndex: number, orderIndex: number, startTime: PcdField<string>, parseValue: (raw: string, kind: string) => V): MindrayAseriesObservationFields & {
    readonly value: PcdField<V>;
};
