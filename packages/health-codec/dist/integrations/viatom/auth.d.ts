/** Internal canonical supported encrypted-reply commands,including audited raw optical05. */
export declare const viatomEncryptedReplyCommands: readonly [0, 4, 5, 225, 228, 241, 242, 243];
import { type ViatomOxy2TransportReceipt, type ViatomFileAccess, type ViatomKeyReplyAccess } from "./types.js";
/** Internal shared validation for static and asynchronously observed transport receipts. */
export declare function validateViatomTransport(input: ViatomOxy2TransportReceipt, deviceId: string): ViatomOxy2TransportReceipt;
/** Original XOR handshake encoder:SDK bit shifts by default,or explicit desktop u32 LE. No cloud login,RTC write or cipher backend. */
export declare function encodeViatomOxy2Auth(unixSeconds: number, serialPrefix?: string, encoding?: "sdk-bit-shifts" | "desktop-u32le"): Uint8Array;
/** Bounded declared XOR key-reply layout. Returns only a new16-byte key;never guesses plaintext on malformed replies. */
export declare function decodeViatomOxy2KeyReply(input: Uint8Array): Uint8Array;
export declare function isViatomKeyAccess(a: ViatomFileAccess | undefined): a is ViatomKeyReplyAccess;
export declare function snapshotViatomAccess(a: ViatomFileAccess | undefined): ViatomFileAccess | undefined;
