import type { DeviceProfile } from '../../local/devices/profile-types.js';
export declare const nrfUuid: (n: number) => string;
export declare const nrfBle: {
    streams: {
        [k: string]: {
            service: string;
            characteristic: string;
            delivery: 'packet';
        };
    };
    write: {
        service: string;
        characteristic: string;
    };
};
export declare function nrf(id: string, singleEnded?: boolean): DeviceProfile;
