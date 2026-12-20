import type { AirthingsAtomValue } from './atom-types.js';
/** Internal Atom decoder:bounded definite values,no tags/indefinite containers/trailing data. */
export declare function decodeAtomCbor(bytes: Uint8Array): AirthingsAtomValue;
