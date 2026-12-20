/** Registry only; hardware definitions live in their individual integration folders. */
import type { DeviceProfile } from './profile-types.js';
export type * from './profile-types.js';
/** Plain object registry, independent protocol code, no vendor SDK/runtime dependency. */
export declare const deviceProfiles: Readonly<Record<string, DeviceProfile>>;
export declare function getDeviceProfile(id: string): DeviceProfile;
export declare function encodeEspruinoCommand(command: string): Uint8Array;
