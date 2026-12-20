import { type EmotiBitPacket } from "./types.js";
export type EmotiBitPowerMode = "normal" | "low" | "maximum-low" | "wireless-off" | "hibernate";
export declare const emotiBitPowerTags: {
    readonly normal: "MN";
    readonly low: "ML";
    readonly "maximum-low": "MM";
    readonly "wireless-off": "MO";
    readonly hibernate: "MH";
};
export type EmotiBitHostTag = "HE" | "EC" | "PN" | "MN" | "ML" | "MM" | "MO" | "MH" | "RB" | "RE" | "ED" | "TL" | "TU" | "AK";
export interface EmotiBitHello {
    readonly deviceId: string;
    readonly dataPort: number;
    readonly available: boolean;
    readonly raw: EmotiBitPacket;
}
export interface EmotiBitPong {
    readonly dataPort: number;
    readonly raw: EmotiBitPacket;
}
export interface EmotiBitCommandReceipt {
    /** TCP callback confirms only local transport write,not sensor/SD-card/power acceptance. */ readonly data: {
        readonly tag: EmotiBitHostTag;
        readonly written: true;
        readonly acknowledged: false;
    };
    readonly raw: Uint8Array;
}
/** Native host packet writer. This is an external wire codec,not another application data format. Does not send or install anything. */
export declare function encodeEmotiBitHostPacket(tag: EmotiBitHostTag, sequence: number, timestamp: number, payload?: readonly string[]): Uint8Array;
/** Audited firmware HH reports dataLength0 despite its DP/DI payload. The keyed payload is authoritative at this boundary. */
export declare function emotiBitHello(packet: EmotiBitPacket): EmotiBitHello;
export declare function emotiBitPong(packet: EmotiBitPacket): EmotiBitPong;
/** Decode one complete host/firmware control line using the same authoritative native packet parser. */
export declare function decodeEmotiBitControl(bytes: Uint8Array): EmotiBitPacket;
