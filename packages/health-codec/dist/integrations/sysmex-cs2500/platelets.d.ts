import type { SysmexCs2500Message } from "./models.js";
import { type SysmexCs2500Result } from "./results.js";
import { cs2500OusEvaluations, cs2500OusPlateletAssays } from "./ous-reference.js";
type Ous = "sysmex-cs2500-ous-3.02-e1394-97";
export type SysmexCs2500PlateletParameter = keyof typeof cs2500OusEvaluations;
export type SysmexCs2500PlateletAssay = keyof typeof cs2500OusPlateletAssays;
type Evaluation = {
    readonly [K in SysmexCs2500PlateletParameter]: {
        readonly kind: "evaluation";
        readonly parameter: K;
        /** Source-table reference only;native values/units/times remain unedited on result.native. */
        readonly reference: (typeof cs2500OusEvaluations)[K];
    };
}[SysmexCs2500PlateletParameter];
type Maximum = {
    readonly [K in SysmexCs2500PlateletAssay]: {
        readonly kind: "maximum";
        readonly parameter: K;
        /** Default source code/name match only;not a global assay mapping or calculated output. */
        readonly reference: (typeof cs2500OusPlateletAssays)[K];
    };
}[SysmexCs2500PlateletAssay];
/** A flat view of source records. No aggregate across test code,SetID,time,patient or report. */
export type SysmexCs2500PlateletResult = {
    readonly result: SysmexCs2500Result<Ous>;
} & (Evaluation | Maximum | {
    readonly kind: "unknown-evaluation";
    readonly parameter: string;
    readonly reference: undefined;
} | {
    readonly kind: "curve-reference";
    readonly parameter: "Platelet" | "Superimpose";
    /** R4's exact escaped source value. Never fetched,resolved,decoded as curve samples or used as a local path. */
    readonly path: string | undefined;
    readonly documentedTime: "measurement-completed" | "image-created";
});
/** Select OUS3.02 platelet records from one report,retaining the exact native result.
 * Eleven evaluation labels (including code-less ~APAL/~CPAL) and future ~ labels are
 * retained individually. Maximum records require a matching documented default code
 * AND name;all unmatched native records remain in sysmexCs2500Results(). Repeated
 * SetIDs/codes are not merged or deduplicated. Curve outputs remain raw PNG references.
 * Native units,mask/padding,status and unzoned measurement/calculation/image clocks
 * are never rewritten using the advisory reference table. No host order is sent. */
export declare function sysmexCs2500PlateletResults(message: SysmexCs2500Message<Ous>): readonly SysmexCs2500PlateletResult[];
export {};
