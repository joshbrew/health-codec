import { type NoraxonJson, type NoraxonHeaders, type NoraxonSamples, type NoraxonHeader, type NoraxonReading, type NoraxonChannel } from "./types.js";
export declare const integer: (n: number, min?: number, max?: number) => number;
/** Bounded JSON graph validation after byte-bounded UTF-8 decoding. No coercion, partial-vector truncation or nonfinite samples. */
export declare function parseNoraxonJson(text: string, maxNodes?: number, maxDepth?: number): NoraxonJson;
export declare function noraxonHeaders(x: NoraxonJson): NoraxonHeaders;
export declare function noraxonSamples(x: NoraxonJson): NoraxonSamples;
export declare function sameNoraxonSchema(a: NoraxonHeader, b: NoraxonHeader): boolean;
export declare const noraxonComponents: (type: string) => 1 | 3 | null;
/** Pure projection with explicit native-QPC model. No local/UTC/LSL time is substituted. */
export declare function noraxonChannels(input: Omit<NoraxonReading, "channels">, expected: Map<number, number>, revision: number): readonly NoraxonChannel[];
