import type { LslDescriptor } from "../../bridges/types.js";
import { type DsiConfig, type DsiMetadata } from "./types.js";
export declare function dsiInteger(n: number, min: number, max: number): number;
export declare function dsiText(v: unknown, max?: number): asserts v is string;
export declare function freezeDsi<T>(v: T): Readonly<T>;
/** Immutable concrete row map; repeated/overlapping keys or inferred trigger widths are rejected. */
export declare function validateDsiConfig<const Config extends DsiConfig>(input: Config): Readonly<Config>;
/** Bounded shared XML envelope plus the pinned dsi2lsl manufacturer/reference/row semantics. */
export declare function readDsiMetadata(input: LslDescriptor, config: DsiConfig): Promise<DsiMetadata>;
