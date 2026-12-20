export interface NeonTimeEcho {
    readonly clientSendMs: bigint;
    readonly clientReceiveMs: bigint;
    readonly serverMs: bigint;
    readonly roundTripMs: bigint;
    /** Exact offset = client midpoint minus server. Divide this numerator by2; no offset is applied to readings automatically. */
    readonly offsetNumeratorMs: bigint;
    readonly offsetDenominator: 2;
    readonly raw: Uint8Array;
}
export declare function encodeNeonTimeEcho(clientSendMs: bigint): Uint8Array;
/** Symmetric transport estimate only; no synchronization accuracy or OS clock stability is guaranteed. */
export declare function decodeNeonTimeEcho(input: Uint8Array, clientSendMs: bigint, clientReceiveMs: bigint): NeonTimeEcho;
