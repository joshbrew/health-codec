import type { LslDescriptor } from "../../../bridges/types.js";
import { type SmartingLslConfig, type SmartingLslMetadata } from "./types.js";
export declare function smartingFields(v: unknown, keys: readonly string[]): Record<string, unknown>;
export declare function smartingText(v: unknown, max?: number): string;
export declare function smartingInteger(n: number, min: number, max: number): number;
/** Copies all observed pins and explicit row selections before any asynchronous inlet operation. No model/rate/unit guessing. */
export declare function validateSmartingLslConfig<const C extends SmartingLslConfig>(input: C): Readonly<C>;
/** Checks the actual single outlet's native descriptor/XML against host pins;metadata never authenticates the wearer. */
export declare function readSmartingLslMetadata(d: LslDescriptor, input: SmartingLslConfig): Promise<SmartingLslMetadata>;
