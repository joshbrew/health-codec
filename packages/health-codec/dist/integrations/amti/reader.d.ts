import { type AmtiBsfOptions, type AmtiBsfInput, type AmtiBsfFile } from "./types.js";
/** Bounded readonly observed BSF105 reader. Reuses the canonical binary/session
 * owners;no native backend,global registry,prefetch or participant inference. */
export declare function openAmtiBsf(input: AmtiBsfInput, options: AmtiBsfOptions): Promise<AmtiBsfFile>;
