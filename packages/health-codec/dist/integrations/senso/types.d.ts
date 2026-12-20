import type { JsonValue } from '../../files/json.js';
/** Two source protocols,selected explicitly. This is not an automatic model/firmware detector. */
export type SensoProtocol = 'driver' | 'dk3';
export type SensoHand = 'lh' | 'rh';
export type SensoFinger = 'thumb' | 'index' | 'middle' | 'third' | 'little';
export type SensoMotor = SensoFinger | 'wrist';
export type SensoVector2 = readonly [number, number];
export type SensoVector3 = readonly [number, number, number];
/** Four original components. Driver documents w,x,y,z;DK3 alternate fields/engine examples use separate mappings.
 * No reordering,normalization,handedness or engine-space conversion is applied. */
export type SensoQuaternion = readonly [number, number, number, number];
export interface SensoObject {
    readonly [key: string]: unknown;
}
export interface SensoSegment extends SensoObject {
    readonly quat: SensoQuaternion;
    /** Position requires upstream tracking;units/reference space are not inferred. */ readonly pos?: SensoVector3;
    readonly spd?: SensoVector3;
    readonly acc?: SensoVector3;
    /** DK3 source vectors;do not infer these from raw IMU tuple slots. */ readonly grv?: SensoVector3;
    readonly lia?: SensoVector3;
    readonly delta?: number;
    readonly tilt?: number;
}
export interface SensoFingerPose extends SensoObject {
    /** Native yaw,pitch. No division across estimated finger joints. */ readonly ang: SensoVector2;
    readonly pos?: SensoVector3;
    readonly quat?: SensoQuaternion;
    /** DK3 thumb's original alternate quaternion;kept distinct from quat. */ readonly q?: SensoQuaternion;
    readonly quat2?: SensoQuaternion;
    readonly bend?: number;
    readonly spd?: number;
    readonly grv?: SensoVector3;
    readonly lia?: SensoVector3;
    readonly grv2?: SensoVector3;
    readonly lia2?: SensoVector3;
}
export interface SensoPositionData extends SensoObject {
    readonly type: SensoHand;
    readonly palm: SensoSegment;
    readonly wrist?: SensoSegment;
    readonly shoulder?: SensoSegment;
    readonly fingers: readonly [SensoFingerPose, SensoFingerPose, SensoFingerPose, SensoFingerPose, SensoFingerPose];
    /** DK3 source string clock,including leading zeros. Epoch/tick units are not published here. */ readonly ts?: string;
    readonly gests?: readonly number[];
    /** Source bone indexes are kept verbatim;no inferred skeleton mapping. */ readonly bones?: Readonly<Partial<Record<`bone_${number}`, SensoQuaternion>>>;
    readonly m0?: SensoVector3;
    readonly m1?: SensoVector3;
    readonly m2?: SensoVector3;
    /** Driver documentation shows singleton arrays while prose describes integers;both shapes remain original. */
    readonly battery?: number | readonly number[];
    readonly temperature?: number | readonly number[];
    readonly h_rssi?: number;
    readonly h_gain?: number;
    readonly g_rssi?: number;
    readonly g_gain?: number;
}
export interface SensoPositionPacket extends SensoObject {
    readonly src: string;
    readonly type: 'position';
    readonly name: string;
    readonly fullname?: string;
    readonly version?: string;
    readonly data: SensoPositionData;
}
/** Observed DK3 raw tuple has eight numeric slots. Published examples do not establish their complete units/scaling/status semantics. */
export type SensoDk3Imu = readonly [number, number, number, number, number, number, number, number];
export interface SensoDk3RawData extends SensoObject {
    readonly imu_0?: SensoDk3Imu;
    readonly imu_1?: SensoDk3Imu;
    readonly imu_2?: SensoDk3Imu;
    readonly imu_3?: SensoDk3Imu;
    readonly imu_4?: SensoDk3Imu;
    readonly imu_5?: SensoDk3Imu;
    readonly imu_6?: SensoDk3Imu;
    readonly imu_7?: SensoDk3Imu;
    readonly imu_8?: SensoDk3Imu;
    readonly [index: `imu_${number}`]: SensoDk3Imu | undefined;
}
export interface SensoRawDataPacket extends SensoObject {
    readonly src: string;
    readonly type: 'raw_data';
    readonly version: string;
    readonly name: string;
    readonly fullname?: string;
    readonly glove: SensoHand;
    /** Example contains imu_0..imu_8 despite the eight-IMU product summary. Preserve every supplied index. */
    readonly data: SensoDk3RawData;
}
/** Flat state packet observed in the official cross-platform sample. Fields may be absent;no connection state is inferred from mode. */
export interface SensoStatePacket extends SensoObject {
    readonly src: string;
    readonly type: 'state';
    readonly version: string;
    readonly glove: SensoHand;
    readonly mode?: number;
    readonly calibrated?: number;
    readonly frames_rx?: number;
    readonly frames_tx?: number;
    readonly battery?: number;
    readonly v_b?: number;
    readonly v_p?: number;
    readonly temperature?: number;
    readonly hw_info?: string;
}
export interface SensoGesturePacket extends SensoObject {
    readonly src: string;
    readonly type: 'gesture';
    readonly version?: string;
    readonly data: {
        readonly hand: SensoHand;
        readonly name: 'pinch_start' | 'pinch_end' | (string & {});
        readonly fingers: readonly number[];
        readonly [key: string]: JsonValue;
    };
}
export interface SensoRaw {
    readonly bytes: Uint8Array;
    readonly text: string;
}
type Known<P extends SensoProtocol> = {
    readonly kind: 'position';
    readonly packet: SensoPositionPacket;
} | (P extends 'driver' ? {
    readonly kind: 'gesture';
    readonly packet: SensoGesturePacket;
} : {
    readonly kind: 'raw_data';
    readonly packet: SensoRawDataPacket;
} | {
    readonly kind: 'state';
    readonly packet: SensoStatePacket;
});
/** Unknown nonempty type packets (including undocumented scan/adapters replies) remain bounded raw JSON,without invented response fields. */
export type SensoFrame<P extends SensoProtocol = SensoProtocol> = {
    readonly protocol: P;
    readonly raw: SensoRaw;
} & (Known<P> | {
    readonly kind: 'unknown';
    readonly packet: SensoObject & {
        readonly type: string;
    };
});
export interface SensoDecodeOptions<P extends SensoProtocol = SensoProtocol> {
    readonly protocol: P;
    /** Default1MiB,max16MiB. */ readonly maxFrameBytes?: number;
    /** Default65536,max1M;duplicate keys and unsafe JSON integers reject. */ readonly maxValues?: number;
    /** Default32,max128. */ readonly maxDepth?: number;
}
export interface SensoDecoderOptions<P extends SensoProtocol = SensoProtocol> extends SensoDecodeOptions<P> {
    /** Default1MiB,max16MiB. */ readonly maxChunkBytes?: number;
    /** Default256,max16384. Includes every nonempty frame in one push. */ readonly maxFramesPerPush?: number;
}
export interface SensoDecoderStats {
    readonly bytes: number;
    readonly frames: number;
    readonly unknownFrames: number;
    readonly emptyFrames: number;
    readonly bufferedBytes: number;
    readonly finished: boolean;
    readonly failed: boolean;
}
export type SensoDriverCommand = {
    readonly type: 'vibration';
    readonly dst: string;
    readonly data: {
        readonly type: SensoFinger | 0 | 1 | 2 | 3 | 4; /** Source inclusive range0..65536ms. */
        readonly dur: number; /** Integer0..10;zero is documented early stop. */
        readonly str: number;
    };
} | {
    readonly type: 'orientation';
    readonly data: {
        readonly type: 'hmd'; /** Native radians. */
        readonly yaw: number;
    };
};
export type SensoDk3Command = {
    readonly type: 'adapters' | 'scan' | 'connect' | 'disconnect' | 'ping';
} | {
    readonly type: 'configure';
    readonly param: 'left' | 'right'; /** Optional literal observed in the official PHP example. */
    readonly value?: '1';
} | {
    readonly type: 'configure';
    readonly param: 'mac';
    readonly value: string;
} | {
    readonly type: 'vibration';
    readonly data: {
        /** Docs include index6 although six named motors imply0..5. Index6 remains unmapped,native-only. */ readonly type: SensoMotor | 0 | 1 | 2 | 3 | 4 | 5 | 6;
        /** GUI-defined effect ID,or up to8 space-separated IDs. Numeric form is observed in the official Unity source.
         * No universal effect duration,stop code or finite-output guarantee is inferred. */ readonly code: string | number;
    };
};
export type SensoCommand<P extends SensoProtocol> = P extends 'dk3' ? SensoDk3Command : SensoDriverCommand;
/** Pure encoding receipt. No connection,automatic setup,keepalive or output is performed. */
export interface SensoCommandOptions<P extends SensoProtocol = SensoProtocol> {
    readonly protocol: P;
    readonly transport: 'tcp' | 'udp';
}
export interface SensoEncodedCommand<P extends SensoProtocol = SensoProtocol> {
    readonly protocol: P;
    readonly transport: 'tcp' | 'udp';
    readonly text: string;
    readonly bytes: Uint8Array;
    readonly scope: 'query' | 'connection' | 'configuration' | 'orientation' | 'output';
}
export {};
