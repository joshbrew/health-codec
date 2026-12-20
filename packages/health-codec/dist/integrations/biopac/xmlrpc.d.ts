import { type BiopacXmlValue, type BiopacRpcRaw } from "./types.js";
export declare function biopacInteger(v: number, min: number, max: number): number;
export declare const xmlText: (s: string) => string;
/** Encodes only the explicit typed tree; no object coercion, executable XML, prototype lookup or file/network access. */
export declare function encodeBiopacValue(value: BiopacXmlValue): string;
export declare function encodeBiopacRequest(method: string, values: readonly BiopacXmlValue[]): string;
export declare function decodeBiopacResponse(xml: string, method: string, options?: {
    maxBytes?: number;
    maxNodes?: number;
    maxDepth?: number;
    signal?: AbortSignal;
    deadline?: number;
}): Promise<BiopacRpcRaw>;
