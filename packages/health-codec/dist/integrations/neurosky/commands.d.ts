export type ThinkGearHardware = {
    readonly family: 'tgam';
    readonly firmware: '1.7';
} | {
    readonly family: 'tgem';
    readonly firmware: '1.6' | '1.7';
};
export type ThinkGearSerialCommand = {
    readonly firmware: '1.7';
    readonly page: 'mode';
    readonly mode: 'normal9600' | 'normal1200' | 'raw57600' | 'fft57600';
} | {
    readonly firmware: '1.7';
    readonly page: 'raw';
    readonly enabled: boolean;
    readonly resolution: 8 | 10;
    readonly marker: boolean;
} | {
    readonly firmware: '1.7';
    readonly page: 'measurements';
    readonly poorSignal: boolean;
    readonly integerPowers: boolean;
    readonly floatPowers: boolean;
    readonly battery: boolean;
} | {
    readonly firmware: '1.7';
    readonly page: 'esense';
    readonly attention: boolean;
    readonly meditation: boolean;
} | {
    readonly firmware: '1.7';
    readonly page: 'baud';
    readonly baudRate: 1200 | 9600 | 57600 | 'unchanged';
} | {
    readonly firmware: '1.6';
    readonly page: 'mode';
    readonly attention: boolean;
    readonly meditation: boolean;
    readonly raw: boolean;
    readonly baudRate: 9600 | 57600;
} | {
    readonly firmware: '1.6';
    readonly page: 'measurements';
    readonly powers: boolean;
    readonly resolution: 8 | 10;
} | {
    readonly firmware: '1.6';
    readonly page: 'test';
    readonly enabled: boolean;
};
/** Pure documented command encoding. Does not write,guess firmware or change host baud.
 * Source:https://developer.neurosky.com/docs/doku.php?id=thinkgear_communications_protocol */
export declare function encodeThinkGearCommand(hardware: ThinkGearHardware, command: ThinkGearSerialCommand): {
    readonly byte: number;
    readonly baudRate?: number;
};
