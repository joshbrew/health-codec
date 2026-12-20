import type { SysmexCnMessage, SysmexCnModel } from "./models.js";
import { type SysmexCnResult } from "./results.js";
import { cnEvaluations, cnAssays, cnMda, cnImageParameters, cnMixingReferences } from "./reference.js";
export type SysmexCnEvaluationParameter = keyof typeof cnEvaluations;
export type SysmexCnAssayCode = keyof typeof cnAssays;
type Evaluation = {
    readonly [K in SysmexCnEvaluationParameter]: {
        readonly kind: "platelet-evaluation";
        readonly parameter: K;
        /** Advisory source fact;does not replace native value,unit or time. */ readonly reference: (typeof cnEvaluations)[K];
    };
}[SysmexCnEvaluationParameter];
type Assay<M extends SysmexCnModel> = {
    readonly [K in SysmexCnAssayCode]: {
        readonly kind: "default-assay";
        readonly code: K;
        /** Requires exact default code AND name,and immuno model match. Site remaps are not inferred. */ readonly reference: (typeof cnAssays)[K];
    } & ((typeof cnAssays)[K]["family"] extends "immuno" ? M extends "CN-3500" | "CN-6500" ? {} : never : {});
}[SysmexCnAssayCode];
type Mda = {
    readonly [K in keyof typeof cnMda]: {
        readonly kind: "mda-reference";
        readonly parameter: K;
        /** SR is documented as omitted for the US destination;region is never inferred and observed data is preserved. */ readonly reference: (typeof cnMda)[K];
    };
}[keyof typeof cnMda];
/** Flat views over the same R records. No cross-assay grouping,clinical inference,
 * unit/time conversion,recalculation or attachment acquisition. Every unrecognized
 * result remains in the ordinary native results view. */
export type SysmexCnResultView<M extends SysmexCnModel = SysmexCnModel> = {
    readonly result: SysmexCnResult<M>;
} & (Evaluation | Assay<M> | Mda | {
    readonly kind: "unknown-evaluation";
    readonly parameter: string;
} | {
    readonly kind: "image-reference";
    readonly parameter: (typeof cnImageParameters)[number];
    /** Exact escaped R4,not a local path or fetched image/curve samples. */ readonly path: string | undefined;
} | {
    readonly kind: "mixing-reference";
    readonly parameter: (typeof cnMixingReferences)[number];
} | {
    readonly kind: "mixing-point";
    /** R9 I/D directly,not guessed from result values or joined with a graph. */ readonly phase: "immediate" | "delayed";
    readonly parameter: string | undefined;
});
/** Select source-specific CN result views alongside unedited native fields. Twenty
 * platelet evaluation labels (APAL/CPAL codes may be present or absent),three MDA
 * labels,seven image-reference types,four cross-mixing references and146default
 * code/name pairs. Immuno references are selected only for CN-3500/CN-6500.
 * Repeated identifiers/unknowns are retained;no final-result/status filtering. */
export declare function sysmexCnResultViews<M extends SysmexCnModel>(message: SysmexCnMessage<M>): readonly SysmexCnResultView<M>[];
export {};
