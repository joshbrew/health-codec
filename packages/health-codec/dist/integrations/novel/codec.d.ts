import { type NovelColumn, type NovelHeader, type NovelLoadsolColumn, type NovelProfile, type NovelBatch } from "./types.js";
export declare const novelBound: (n: number, min: number, max: number) => number;
/** Checked decimal grammar. loadsol documents comma thousands,period decimal;no locale autodetection or comma-decimal conversion. */
export declare function novelNumber(s: string, thousands?: boolean): number;
export declare function loadsolColumns(input: readonly NovelLoadsolColumn[]): readonly NovelColumn[];
export declare function parseNovelHeader(profile: NovelProfile, rawLines: readonly string[], declared?: readonly NovelColumn[]): NovelHeader;
export declare function novelRows<P extends NovelProfile>(header: NovelHeader<P>, rawRows: readonly string[], rowStart: number, done: boolean): NovelBatch<P>;
