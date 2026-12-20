import type { ViatomCipherFactory } from "health-codec/local/viatom";
/** Explicit Node builtin AES-128-ECB/PKCS7 for declared Viatom key-reply profiles.
 * Loaded only when the device supplies a valid key and the core calls this factory.
 * Copies/owns the16-byte key,checks bounds/padding,and erases owned JS key bytes on abort/close.
 * Does not guarantee erasure of internal OpenSSL copies or provide authenticated encryption.
 */
export const createViatomNodeCipher: ViatomCipherFactory;
