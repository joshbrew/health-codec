import type { BidsJsonValue } from "./model.js";
export declare const bidsVersion = "1.11.2";
export declare const bidsEntityOrder: readonly string[];
export declare const bidsIndexEntities: ReadonlySet<string>;
export declare const bidsExtensions: readonly string[];
export declare function isObject(v: unknown): v is Readonly<Record<string, BidsJsonValue>>;
export declare function validateBidsObject(value: BidsJsonValue, dataset?: boolean): readonly string[];
