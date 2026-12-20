import { type ProfileStreamOptions } from './profile-stream.js';
export interface DeviceStreamOptions extends Omit<ProfileStreamOptions, 'profile'> {
    profile: string | ProfileStreamOptions['profile'];
}
/** One decoder/framer per physical stream. Never share state between devices or participants. */
export declare function createDeviceStream(options: DeviceStreamOptions): {
    reset: () => void;
    readonly bufferedBytes: number;
    readonly discardedBytes: number;
    push(input: import("./types.js").DeviceBytes, emit: (packet: import("./types.js").DevicePacket) => void): void;
    finish(emit: (packet: import("./types.js").DevicePacket) => void): void;
};
