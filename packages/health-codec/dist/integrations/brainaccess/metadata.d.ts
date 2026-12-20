import type { LslDescriptor } from "../../bridges/types.js";
import { type BrainAccessConfig, type BrainAccessMetadata, type BrainAccessMode } from "./types.js";
export declare function brainAccessInteger(n: number, min: number, max: number): number;
/** Immutable explicit native layout. No model-name, unit, radio or physical device inference. */
export declare function validateBrainAccessConfig<const C extends BrainAccessConfig>(input: C): Readonly<C>;
/** Shared bounded envelope plus exact EEG/[XYZ]/[gyroXYZ]/contact ordering, units, types and output mode. */
export declare function readBrainAccessMetadata<const C extends BrainAccessConfig>(input: LslDescriptor, value: C): Promise<BrainAccessMetadata<BrainAccessMode<C>>>;
