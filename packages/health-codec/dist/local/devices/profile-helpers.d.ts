import type { DeviceBleStream } from './profile-types.js';
export declare const nus = "6e400001-b5a3-f393-e0a9-e50e24dcca9e", nusWrite = "6e400002-b5a3-f393-e0a9-e50e24dcca9e", nusRead = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
export declare const nusBle: (delivery: DeviceBleStream['delivery'], namePrefix?: string) => {
    namePrefix: string | undefined;
    streams: {
        data: {
            service: string;
            characteristic: string;
            delivery: "freeeeg16" | "line" | "packet";
        };
    };
    write: {
        service: string;
        characteristic: string;
        chunkBytes: number;
    };
};
export declare const text: (s: string) => Uint8Array<ArrayBuffer>;
