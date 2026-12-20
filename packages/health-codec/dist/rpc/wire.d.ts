/** JSON transport with exact native values and deduplicated object references. No SDK/session objects or executable values. */
export type HealthWireErrorCode = 'input' | 'format' | 'capacity' | 'unsupported';
export declare class HealthWireError extends Error {
    readonly code: HealthWireErrorCode;
    constructor(code: HealthWireErrorCode);
}
export interface HealthWireLimits {
    readonly maxBytes?: number;
    readonly maxNodes?: number;
    readonly maxDepth?: number;
}
/** Encodes each repeated object/view once. Typed-array bytes are canonical little endian; view ranges never expose unrelated backing-buffer bytes. */
export declare function encodeHealthWire(value: unknown, limits?: HealthWireLimits): Uint8Array<ArrayBuffer>;
/** Strict bounded decoder. Structural tags cannot collide with native object keys; prototype-like keys remain ordinary owned data properties. */
export declare function decodeHealthWire(input: Uint8Array | string, limits?: HealthWireLimits): unknown;
