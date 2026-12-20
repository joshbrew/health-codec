import type { JsonValue } from "../../files/json.js";
import type { weartTextures } from "./constants.js";
export type WeartTextureId = (typeof weartTextures)[keyof typeof weartTextures] | 255;
/** Actual wire vocabulary; hand and point flags are never silently expanded into multiple devices. */
export type WeartHand = "LEFT" | "RIGHT";
export type WeartPoint = "THUMB" | "INDEX" | "MIDDLE" | "ANNULAR" | "PINKY" | "PALM";
export type WeartModel = "g1" | "pro";
export type WeartJsonObject = {
    readonly [key: string]: JsonValue;
};
export type WeartVec3 = {
    readonly x: number;
    readonly y: number;
    readonly z: number;
} & WeartJsonObject;
export type WeartQuat = WeartVec3 & {
    readonly w: number;
};
export type WeartStatusState = "DISCONNECTED" | "IDLE" | "STARTING" | "RUNNING" | "STOPPING" | "UPLOADING_TEXTURES" | "CONNECTING_DEVICE" | "CALIBRATION" | (string & {});
/** Published payload members are optional when omitted by firmware. Missing fields remain missing. */
export type WeartG1Sensor = {
    /** Native g, not m/s². */ readonly accelerometer?: WeartVec3 | null;
    /** Native degrees/second, not radians/second. */ readonly gyroscope?: WeartVec3 | null;
    /** G1 millimeters from finger to palm; not installed on Pro. */ readonly timeOfFlight?: ({
        readonly distance: number;
    } & WeartJsonObject) | null;
} & WeartJsonObject;
export type WeartProSensor = {
    readonly accelerometer?: WeartVec3 | null;
    readonly gyroscope?: WeartVec3 | null;
} & WeartJsonObject;
export type WeartAnalogSensor = {
    readonly ntcTemperatureRaw?: number;
    /** Measured converted Celsius, distinct from the 0..1 thermal actuation command. */ readonly ntcTemperatureConverted?: number;
    readonly forceSensingRaw?: number;
    /** Native converted scalar; a physical unit was not established by the audited declarations. */ readonly forceSensingConverted?: number;
} & WeartJsonObject;
type Fingers<T> = {
    readonly thumb?: T | null;
    readonly index?: T | null;
    readonly middle?: T | null;
    readonly palm?: T | null;
};
type ProFingers<T> = Fingers<T> & {
    readonly annular?: T | null;
    readonly pinky?: T | null;
};
export type WeartG1Raw = {
    readonly handSide: WeartHand;
} & Fingers<WeartG1Sensor> & WeartJsonObject;
export type WeartProRaw = {
    readonly handSide: WeartHand;
} & ProFingers<WeartProSensor> & WeartJsonObject;
export type WeartAnalogRaw = {
    readonly handSide: WeartHand;
} & Fingers<WeartAnalogSensor> & WeartJsonObject;
export type WeartFingerBending = {
    readonly closure?: number;
    readonly abduction?: number;
} & WeartJsonObject;
export type WeartProTracking = {
    readonly handSide: WeartHand;
    readonly wrist?: ({
        readonly quaternion?: WeartQuat | null;
    } & WeartJsonObject) | null;
} & ProFingers<WeartFingerBending> & WeartJsonObject;
export type WeartConnectedDevice = {
    readonly macAddress?: string;
    readonly handSide?: WeartHand;
} & WeartJsonObject;
export type WeartMiddlewareStatus = {
    readonly status?: WeartStatusState;
    readonly version?: string;
    readonly statusCode?: number;
    readonly errorDesc?: string;
    readonly actuationsEnabled?: boolean;
    readonly connectedDevices?: readonly WeartConnectedDevice[];
    /** Some SDKs include this in data as well as envelope.ts; retained independently. */ readonly timestamp?: number;
    /** Optional Pro fields occur under both status IDs across the audited SDKs. */
    readonly warningCode?: number;
    readonly warningDesc?: string;
    readonly connectionType?: string;
    readonly autoconnection?: boolean;
    readonly trackingPlayback?: boolean;
    readonly rawDataLog?: boolean;
    readonly sensorOnMask?: boolean;
} & WeartJsonObject;
export type WeartThimbleStatus = {
    /** Native point token. Future strings retained rather than mapped to THUMB. */ readonly id?: WeartPoint | (string & {});
    readonly connected?: boolean;
    readonly statusCode?: number;
    readonly errorDesc?: string;
} & WeartJsonObject;
export type WeartG1Device = WeartConnectedDevice & {
    /** Native percent, no range coercion. */ readonly batteryLevel?: number;
    readonly charging?: boolean;
    readonly thimbles?: readonly WeartThimbleStatus[];
};
export type WeartConnectionStatus = {
    readonly bluetoothOn?: boolean;
    readonly bluetoothConnected?: boolean;
    readonly wifiOn?: boolean;
    readonly wifiConnected?: boolean;
    readonly usbConnected?: boolean;
} & WeartJsonObject;
export type WeartProMaster = {
    readonly batteryLevel?: number;
    readonly charging?: boolean;
    readonly chargeCompleted?: boolean;
    readonly connection?: WeartConnectionStatus | null;
    readonly imuFault?: boolean;
    readonly adcFault?: boolean;
    /** Present in the newer audited Python schema, absent from the C++ master DTO. */ readonly buttonPushed?: boolean;
} & WeartJsonObject;
export type WeartProNode = {
    readonly id?: WeartPoint | (string & {});
    readonly connected?: boolean;
    readonly imuFault?: boolean;
    /** Native field; newer Pro docs describe a magnetometer fault under this name. */ readonly adcFault?: boolean;
    /** Preserve this flag; it does not establish that Pro has a time-of-flight sensor. */ readonly tofFault?: boolean;
} & WeartJsonObject;
export type WeartProDevice = WeartConnectedDevice & {
    /** Native dBm; no smoothing or conversion performed here. */ readonly signalStrength?: number;
    /** Original ISO text, not a Date conversion. */ readonly sensorsCalibDate?: string;
    readonly master?: WeartProMaster | null;
    readonly nodes?: readonly WeartProNode[];
};
export interface WeartJsonPayloads {
    RAW_DATA: WeartG1Raw;
    RAW_DATA_TD_PRO: WeartProRaw;
    RAW_SENSOR_ON_MASK: WeartAnalogRaw;
    TRACKING_BENDING_G2: WeartProTracking;
    MW_STATUS: WeartMiddlewareStatus;
    WA_STATUS: WeartMiddlewareStatus;
    DEVICES_STATUS: {
        readonly devices?: readonly WeartG1Device[];
    } & WeartJsonObject;
    WEART_TD_PRO_STATUS: {
        readonly devices?: readonly WeartProDevice[];
    } & WeartJsonObject;
}
export type WeartJsonQuery = "RAW_DATA_ON" | "RAW_DATA_OFF" | "MW_GET_STATUS" | "WA_GET_STATUS" | "DEVICES_GET_STATUS";
export type WeartCsvControl = "StopFromClient" | "StartCalibration" | "StopCalibration" | "exit" | "disconnect";
/** Low-level wire commands only. Encoding never connects, starts, sends, schedules or actuates anything. */
export type WeartCommand = {
    readonly type: "StartFromClient";
    readonly tracking: "DEFAULT";
} | {
    readonly type: "StartFromClient";
    readonly tracking: "WEART_HAND";
    /** Explicit truthful client identity. No vendor SDK identity is impersonated by default. */ readonly clientType: string;
    readonly clientVersion: string;
} | {
    readonly type: WeartCsvControl;
} | {
    readonly type: "temperature";
    readonly handSide: WeartHand;
    readonly point: WeartPoint;
    /** Normalized SDK thermal level0..1, NOT Celsius. */ readonly level: number;
} | {
    readonly type: "force";
    readonly handSide: WeartHand;
    readonly point: WeartPoint;
    /** Exact native three-component wire vector. No axis or newton interpretation is invented. */ readonly force: readonly [
        number,
        number,
        number
    ];
} | {
    readonly type: "texture";
    readonly handSide: WeartHand;
    readonly point: WeartPoint;
    /** SDK material code0..21 or explicit no-texture255. */ readonly index: WeartTextureId;
    /** Full native velocity vector, not automatically collapsed to a scalar. */ readonly velocity: readonly [
        number,
        number,
        number
    ];
    /** SDK volume0..100. */ readonly volume: number;
} | {
    readonly type: "stopTemperature" | "stopForce" | "stopTexture";
    readonly handSide: WeartHand;
    readonly point: WeartPoint;
} | {
    readonly type: WeartJsonQuery;
    /** SDK envelope timestamp, integer native Unix-ms serialization convention. */ readonly ts: number;
};
export type WeartCommandScope = "query" | "target-output" | "middleware-control";
export interface WeartG1Tracking {
    readonly tracking: "DEFAULT" | "WEART_HAND";
    /** Original marker distinction, not a second public data format. Empty/bare forms are both audited. */
    readonly marker: "absent" | "" | "TrackType1";
    readonly values: readonly number[];
    /** Raw byte levels0..255. No SDK fallback abduction0.442 is synthesized. */
    readonly RIGHT: {
        readonly thumb: number;
        readonly index: number;
        readonly middle: number;
        readonly palm?: number;
        readonly thumbAbduction?: number;
    };
    readonly LEFT: {
        readonly thumb: number;
        readonly index: number;
        readonly middle: number;
        readonly palm?: number;
        readonly thumbAbduction?: number;
    };
}
export type WeartCsvData = {
    StartFromClient: {
        readonly tracking: "DEFAULT" | "WEART_HAND";
        readonly clientType?: string;
        readonly clientVersion?: string;
    };
    StopFromClient: Readonly<Record<string, never>>;
    StartCalibration: Readonly<Record<string, never>>;
    StopCalibration: Readonly<Record<string, never>>;
    exit: Readonly<Record<string, never>>;
    disconnect: Readonly<Record<string, never>>;
    CalibrationStatus: {
        readonly handSide: WeartHand;
        readonly status: number;
    };
    CalibrationResult: {
        readonly handSide: WeartHand;
        /** Native0 success,1 failure; unknown codes retained. */ readonly resultCode: number;
        readonly success: boolean | null;
    };
    Tracking: WeartG1Tracking;
    temperature: {
        readonly handSide: WeartHand;
        readonly point: WeartPoint;
        readonly level: number;
    };
    force: {
        readonly handSide: WeartHand;
        readonly point: WeartPoint;
        readonly force: readonly [number, number, number];
    };
    texture: {
        readonly handSide: WeartHand;
        readonly point: WeartPoint;
        readonly index: number;
        readonly velocity: readonly [number, number, number];
        readonly volume: number;
    };
    stopTemperature: {
        readonly handSide: WeartHand;
        readonly point: WeartPoint;
    };
    stopForce: {
        readonly handSide: WeartHand;
        readonly point: WeartPoint;
    };
    stopTexture: {
        readonly handSide: WeartHand;
        readonly point: WeartPoint;
    };
};
export type WeartKnownCsvMessage = {
    [K in keyof WeartCsvData]: {
        readonly known: true;
        readonly format: "csv";
        readonly type: K;
        readonly data: WeartCsvData[K];
        readonly fields: readonly string[];
    };
}[keyof WeartCsvData];
export type WeartKnownJsonMessage = {
    [K in keyof WeartJsonPayloads]: {
        readonly known: true;
        readonly format: "json";
        readonly type: K;
        /** Native envelope ts. Do not infer a hardware acquisition clock from it. */ readonly ts: number;
        readonly data: WeartJsonPayloads[K];
        readonly native: WeartJsonObject;
    };
}[keyof WeartJsonPayloads] | {
    readonly known: true;
    readonly format: "json";
    readonly type: WeartJsonQuery;
    readonly ts: number;
    readonly native: WeartJsonObject;
};
export type WeartUnknownMessage = {
    readonly known: false;
    readonly format: "csv";
    readonly type: string;
    readonly fields: readonly string[];
} | {
    readonly known: false;
    readonly format: "json";
    readonly type: string;
    readonly native: WeartJsonObject;
};
export type WeartMessage = WeartKnownCsvMessage | WeartKnownJsonMessage | WeartUnknownMessage;
export interface WeartFrame {
    /** Original UTF-8 payload, without the '~' stream delimiter. Neither trimmed nor reformatted. */
    readonly rawText: string;
    readonly rawBytes: Uint8Array;
    readonly message: WeartMessage;
}
export interface WeartDecoderOptions {
    readonly maxFrameBytes?: number;
    readonly maxChunkBytes?: number;
    readonly maxFramesPerPush?: number;
}
export interface WeartDecoderStats {
    readonly bytes: number;
    /** Decoded records; if a push later fails its partial batch is not returned. */
    readonly frames: number;
    readonly unknownFrames: number;
    readonly emptyFrames: number;
    readonly bufferedBytes: number;
    readonly finished: boolean;
    readonly failed: boolean;
}
export {};
