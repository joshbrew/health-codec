import type { SysmexCnMessage, SysmexCnModel } from "./models.js";
import { sysmexCnResults, type SysmexCnResult } from "./results.js";
import {
  cnEvaluations,
  cnAssays,
  cnMda,
  cnImageParameters,
  cnMixingReferences,
} from "./reference.js";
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
  } & ((typeof cnAssays)[K]["family"] extends "immuno"
    ? M extends "CN-3500" | "CN-6500"
      ? {}
      : never
    : {});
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
} & (
  | Evaluation
  | Assay<M>
  | Mda
  | { readonly kind: "unknown-evaluation"; readonly parameter: string }
  | {
      readonly kind: "image-reference";
      readonly parameter: (typeof cnImageParameters)[number];
      /** Exact escaped R4,not a local path or fetched image/curve samples. */ readonly path:
        string | undefined;
    }
  | {
      readonly kind: "mixing-reference";
      readonly parameter: (typeof cnMixingReferences)[number];
    }
  | {
      readonly kind: "mixing-point";
      /** R9 I/D directly,not guessed from result values or joined with a graph. */ readonly phase:
        "immediate" | "delayed";
      readonly parameter: string | undefined;
    }
);
/** Select source-specific CN result views alongside unedited native fields. Twenty
 * platelet evaluation labels (APAL/CPAL codes may be present or absent),three MDA
 * labels,seven image-reference types,four cross-mixing references and146default
 * code/name pairs. Immuno references are selected only for CN-3500/CN-6500.
 * Repeated identifiers/unknowns are retained;no final-result/status filtering. */
export function sysmexCnResultViews<M extends SysmexCnModel>(
  message: SysmexCnMessage<M>,
): readonly SysmexCnResultView<M>[] {
  const out: SysmexCnResultView<M>[] = [];
  for (const result of sysmexCnResults(message)) {
    const parameter = result.test.parameter,
      code = result.test.code;
    if (parameter === undefined) continue;
    if (Object.hasOwn(cnEvaluations, parameter))
      out.push({
        kind: "platelet-evaluation",
        parameter,
        reference: cnEvaluations[parameter as SysmexCnEvaluationParameter],
        result,
      } as SysmexCnResultView<M>);
    else if (parameter.startsWith("~"))
      out.push({ kind: "unknown-evaluation", parameter, result });
    else if (Object.hasOwn(cnMda, parameter))
      out.push({
        kind: "mda-reference",
        parameter,
        reference: cnMda[parameter as keyof typeof cnMda],
        result,
      } as SysmexCnResultView<M>);
    else if (
      cnImageParameters.includes(
        parameter as (typeof cnImageParameters)[number],
      )
    )
      out.push({
        kind: "image-reference",
        parameter: parameter as (typeof cnImageParameters)[number],
        path: result.native.value.raw,
        result,
      });
    else if (
      cnMixingReferences.includes(
        parameter as (typeof cnMixingReferences)[number],
      )
    )
      out.push({
        kind: "mixing-reference",
        parameter: parameter as (typeof cnMixingReferences)[number],
        result,
      });
    else if (
      result.native.status.raw === "I" ||
      result.native.status.raw === "D"
    )
      out.push({
        kind: "mixing-point",
        phase: result.native.status.raw === "I" ? "immediate" : "delayed",
        parameter,
        result,
      });
    else if (code !== undefined && Object.hasOwn(cnAssays, code)) {
      const reference = cnAssays[code as SysmexCnAssayCode];
      if (
        reference.parameter === parameter &&
        (reference.family !== "immuno" ||
          message.model === "CN-3500" ||
          message.model === "CN-6500")
      )
        out.push({
          kind: "default-assay",
          code,
          reference,
          result,
        } as SysmexCnResultView<M>);
    }
  }
  return out;
}
