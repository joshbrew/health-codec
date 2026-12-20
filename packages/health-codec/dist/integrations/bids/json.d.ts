import type { BidsJsonValue } from "./model.js";
/** Shared bounded JSON boundary;BIDS retains its public error vocabulary. */
export declare function parseBidsJson(text: string, maxValues: number, maxDepth: number): BidsJsonValue;
