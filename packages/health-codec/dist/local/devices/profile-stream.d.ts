import { type FrameSpec } from './framing.js';
import type { DeviceProfile } from './profile-types.js';
import { type DecoderSettings, type DeviceBytes, type DevicePacket } from './types.js';
export interface ProfileStreamOptions {
    profile: DeviceProfile;
    /** 'serial' selects the serial framing contract; BLE names select one characteristic. */
    stream: string;
    settings?: DecoderSettings;
    environment?: 'bmp280' | 'bme280';
    /** Explicit alternate firmware framing; functions stay in the worker's imported profile module. */
    framing?: FrameSpec;
}
/** One decoder/framer per physical stream. */
export declare function createProfileStream(options: ProfileStreamOptions): {
    reset: () => void;
    readonly bufferedBytes: number;
    readonly discardedBytes: number;
    push(input: DeviceBytes, emit: (packet: DevicePacket) => void): void;
    finish(emit: (packet: DevicePacket) => void): void;
};
