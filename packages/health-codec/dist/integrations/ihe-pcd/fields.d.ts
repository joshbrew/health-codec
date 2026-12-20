import { PcdError, type PcdField, type PcdComposite, type PcdCoded, type PcdEntityIdentifier, type PcdPatientIdentifier, type PcdPath } from "./types.js";
import type { Hl7Delimiters } from "../../clinical/hl7-v2.js";
export declare const fail: (code: ConstructorParameters<typeof PcdError>[0]) => never;
export declare function limit(n: number | undefined, d: number, max: number, min?: number): number;
export declare function field<T = string>(raw: string | undefined, decode?: (s: string) => T): PcdField<T>;
export declare const populated: <T>(f: PcdField<T>) => T | undefined;
/** Split only literal delimiters outside escapes;no decoding,format execution or normalization. */
export declare function split(s: string, delimiter: string, escape: string, max?: number): readonly string[];
export declare function composite(s: string, d: Hl7Delimiters, sub?: boolean): PcdComposite;
export declare function single(s: string, d: Hl7Delimiters): string;
export declare function coded(s: string, d: Hl7Delimiters): PcdCoded;
export declare function entity(s: string, d: Hl7Delimiters): PcdEntityIdentifier;
export declare function patientIdentifier(s: string, d: Hl7Delimiters): PcdPatientIdentifier;
export declare const decimal: (s: string) => string;
export declare const integer: (s: string) => string;
export declare function pcdPath(raw: string): PcdPath;
export declare function codeIs(c: PcdCoded | undefined, identifier: string, codingSystem: string): boolean;
