import { type SerialProfile } from './profile.js';
export type { SerialProfile, SerialFrameCodec, InterleavedSettings } from './profile.js';
export { interleavedProfile } from './profile.js';
/** Call from a dedicated module worker. Register custom codecs by importing ordinary JS modules here. */
export declare function startSerialWorker(profiles?: Readonly<Record<string, SerialProfile>>): void;
