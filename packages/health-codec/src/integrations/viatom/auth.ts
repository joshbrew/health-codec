/** Internal canonical supported encrypted-reply commands,including audited raw optical05. */
export const viatomEncryptedReplyCommands = Object.freeze([
  0, 4, 5, 225, 228, 241, 242, 243,
] as const);
import {
  ViatomError,
  type ViatomOxy2TransportReceipt,
  type ViatomFileAccess,
  type ViatomKeyReplyAccess,
} from "./types.js";
import { viatomBound, viatomBytes } from "./codec.js";
// Public protocol salt:MD5 of ASCII "lepucloud". Not a user/account credential.
const salt = Uint8Array.of(
  194,
  167,
  207,
  80,
  218,
  254,
  216,
  133,
  168,
  248,
  247,
  234,
  196,
  67,
  53,
  243,
);
/** Internal shared validation for static and asynchronously observed transport receipts. */
export function validateViatomTransport(
  input: ViatomOxy2TransportReceipt,
  deviceId: string,
): ViatomOxy2TransportReceipt {
  if (
    !input ||
    input.deviceId !== deviceId ||
    input.notificationMode !== "notification"
  )
    throw new ViatomError("input");
  viatomBound(input.attMtu, 247, 517);
  return { deviceId, attMtu: input.attMtu, notificationMode: "notification" };
}
/** Original XOR handshake encoder:SDK bit shifts by default,or explicit desktop u32 LE. No cloud login,RTC write or cipher backend. */
export function encodeViatomOxy2Auth(
  unixSeconds: number,
  serialPrefix = "0000",
  encoding: "sdk-bit-shifts" | "desktop-u32le" = "sdk-bit-shifts",
): Uint8Array {
  viatomBound(unixSeconds, 0, 0xffffffff);
  if (
    typeof serialPrefix !== "string" ||
    !/^[\x20-\x7e]{4}$/.test(serialPrefix) ||
    !["sdk-bit-shifts", "desktop-u32le"].includes(encoding)
  )
    throw new ViatomError("input");
  const out = new Uint8Array(16);
  for (let i = 0; i < 8; i++) out[i] = salt[i * 2];
  for (let i = 0; i < 4; i++) {
    out[8 + i] = serialPrefix.charCodeAt(i);
    out[12 + i] =
      (unixSeconds >>> (encoding === "desktop-u32le" ? 8 * i : i)) & 255;
  }
  for (let i = 0; i < 16; i++) out[i] ^= salt[i];
  return out;
}
/** Bounded declared XOR key-reply layout. Returns only a new16-byte key;never guesses plaintext on malformed replies. */
export function decodeViatomOxy2KeyReply(input: Uint8Array): Uint8Array {
  const raw = viatomBytes(input, 20, 256);
  try {
    if ((raw[0] ^ salt[0]) !== 1 || (raw[1] ^ salt[1]) !== 16)
      throw new ViatomError("access-required");
    return Uint8Array.from(
      { length: 16 },
      (_, i) => raw[4 + i] ^ salt[(4 + i) % 16],
    );
  } finally {
    raw.fill(0);
  }
}
export function isViatomKeyAccess(
  a: ViatomFileAccess | undefined,
): a is ViatomKeyReplyAccess {
  return a?.mode === "oxy2-ble-key-reply" || a?.mode === "oxy2-hid-key-reply";
}
export function snapshotViatomAccess(
  a: ViatomFileAccess | undefined,
): ViatomFileAccess | undefined {
  if (!a) return;
  if (
    isViatomKeyAccess(a) &&
    (!Array.isArray(a.expectedFirmware) ||
      a.expectedFirmware.length !== 4 ||
      (a.encryptedReplyCommands !== undefined &&
        (!Array.isArray(a.encryptedReplyCommands) ||
          a.encryptedReplyCommands.length >
            viatomEncryptedReplyCommands.length)))
  )
    throw new ViatomError("input");
  if (a.mode === "t8520-no-reply" || a.mode === "oxy2-ble-key-reply")
    return {
      ...a,
      transport:
        typeof a.transport === "function" ? a.transport : { ...a.transport },
      ...(isViatomKeyAccess(a)
        ? {
            expectedFirmware: [...a.expectedFirmware] as [
              number,
              number,
              number,
              number,
            ],
            encryptedReplyCommands: a.encryptedReplyCommands
              ? [...a.encryptedReplyCommands]
              : undefined,
          }
        : {}),
    };
  if (isViatomKeyAccess(a))
    return {
      ...a,
      expectedFirmware: [...a.expectedFirmware],
      encryptedReplyCommands: a.encryptedReplyCommands
        ? [...a.encryptedReplyCommands]
        : undefined,
    };
  return { ...a };
}
