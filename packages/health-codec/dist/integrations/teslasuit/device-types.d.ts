import type { CallbackDeviceDefinition, LocalBufferStats } from '../../api/callback.js';
import type { HealthPayload, HealthOperationContext } from '../../api/types.js';
import type { TsDevice, TsVersion, TsMocapSensor, TsMocapBone, TsHrv, TsEmgOptions, TsComplex, TeslasuitDecodeOptions } from './types.js';
/** Authored owned getter output,not a vendor C struct. Native status is kept verbatim.
 * available:true requires a good-family status AND actual initialized/copied output. GoodNotInitialized/GoodNothingTodo
 * do not themselves authorize reading output memory. Unavailable output has value:null,never fabricated zeros.
 */
export type TeslasuitValue<T> = {
    readonly status: number;
    readonly available: true;
    readonly value: T;
} | {
    readonly status: number;
    readonly available: false;
    readonly value: null;
};
export interface TeslasuitMocapSensors {
    readonly sensors: readonly {
        readonly index: number;
        readonly sensor: TeslasuitValue<TsMocapSensor>;
    }[];
}
export interface TeslasuitMocapSkeleton {
    readonly bones: readonly {
        readonly index: number;
        readonly bone: TeslasuitValue<TsMocapBone>;
    }[];
    readonly biomechanical_angles: readonly {
        readonly index: number;
        readonly angle: TeslasuitValue<number>;
    }[];
    /** Original native int flags,not coerced to booleans. */
    readonly foot_contacts: TeslasuitValue<{
        readonly left_foot: number;
        readonly right_foot: number;
    }>;
}
export interface TeslasuitPpg {
    /** Source uint8 count and copied uint8 identifiers,with their independent statuses. */
    readonly number_of_nodes: TeslasuitValue<number>;
    readonly node_indexes: TeslasuitValue<Uint8Array>;
    readonly nodes: readonly {
        readonly node_index: number;
        readonly heart_rate: TeslasuitValue<number>;
        /** Keep native measurement validity separate from successful getter/output availability. */
        readonly is_heart_rate_valid: TeslasuitValue<boolean>;
        readonly timestamp: TeslasuitValue<bigint>;
    }[];
}
export interface TeslasuitRawPpg {
    readonly number_of_nodes: TeslasuitValue<number>;
    readonly node_indexes: TeslasuitValue<Uint8Array>;
    readonly nodes: readonly {
        readonly node_index: number;
        readonly data_size: TeslasuitValue<bigint>;
        /** Exact source uint64 channels,independently available. No ADC/optical-unit rescaling. */
        readonly infrared_data: TeslasuitValue<BigUint64Array>;
        readonly red_data: TeslasuitValue<BigUint64Array>;
        readonly blue_data: TeslasuitValue<BigUint64Array>;
        readonly green_data: TeslasuitValue<BigUint64Array>;
        readonly timestamp: TeslasuitValue<bigint>;
    }[];
}
export interface TeslasuitHrv {
    readonly hrv: TeslasuitValue<TsHrv>;
}
export interface TeslasuitEmg {
    /** Options getter is frame-scoped,not a per-node getter. */
    readonly options: TeslasuitValue<TsEmgOptions>;
    readonly number_of_nodes: TeslasuitValue<number>;
    readonly node_indexes: TeslasuitValue<Uint8Array>;
    readonly nodes: readonly {
        readonly node_index: number;
        readonly number_of_channels: TeslasuitValue<bigint>;
        readonly channel_data_size: TeslasuitValue<bigint>;
        readonly channels: readonly {
            readonly channel_index: number;
            readonly channel_data: TeslasuitValue<BigInt64Array>;
        }[];
        /** Separate native timestamp count. No assumed one-to-one timestamp/sample relationship. */
        readonly number_of_timestamps: TeslasuitValue<bigint>;
        readonly timestamps: TeslasuitValue<BigUint64Array>;
    }[];
}
export interface TeslasuitBia {
    /** This passive host route attaches to an independently authorized producer;it never starts/configures excitation. */
    readonly number_of_channels: TeslasuitValue<bigint>;
    readonly channels_indexes: TeslasuitValue<Uint32Array>;
    readonly channels: readonly {
        readonly channel_index: number;
        readonly number_of_frequencies: TeslasuitValue<bigint>;
        readonly frequencies: TeslasuitValue<Uint32Array>;
        readonly measurements: readonly {
            readonly frequency_value: number;
            readonly complex_value: TeslasuitValue<TsComplex>;
        }[];
    }[];
}
export interface TeslasuitCurrentFeedback {
    readonly number_of_nodes: TeslasuitValue<bigint>;
    readonly nodes_indexes: TeslasuitValue<Uint8Array>;
    readonly nodes: readonly {
        readonly node_index: number;
        readonly number_of_channels: TeslasuitValue<bigint>;
        readonly channels_indexes: TeslasuitValue<Uint32Array>;
        readonly channels: readonly {
            readonly channel_index: number;
            readonly channel_value: TeslasuitValue<number>;
        }[];
    }[];
}
export interface TeslasuitForcePositions {
    /** Position observation only;no force-feedback enable/lock or stimulation command is issued. */
    readonly joints: readonly {
        readonly index: number;
        readonly flexion_angle: TeslasuitValue<number>;
        readonly abduction_angle: TeslasuitValue<number>;
    }[];
}
export interface TeslasuitStreamData {
    readonly mocapSensors: TeslasuitMocapSensors;
    readonly mocapSkeleton: TeslasuitMocapSkeleton;
    readonly ppg: TeslasuitPpg;
    readonly rawPpg: TeslasuitRawPpg;
    readonly hrv: TeslasuitHrv;
    readonly emg: TeslasuitEmg;
    readonly bia: TeslasuitBia;
    readonly currentFeedback: TeslasuitCurrentFeedback;
    readonly forcePositions: TeslasuitForcePositions;
}
export type TeslasuitStream = keyof TeslasuitStreamData;
export type TeslasuitStreamMode = 'owned' | 'attached';
/** Nonempty at runtime. Paired mocap sources and paired ppg/hrv sources must share ownership.
 * BIA is attach-only;stream acquisition here cannot configure/start excitation. Owned means this host owns starting/stopping
 * the selected passive producer. Attached means detach only its callbacks without stopping another owner's producer.
 */
export type TeslasuitStreams = Partial<{
    readonly [K in Exclude<TeslasuitStream, 'bia'>]: TeslasuitStreamMode;
}> & {
    readonly bia?: 'attached';
};
export interface TeslasuitSelection {
    readonly device: TsDevice;
    /** Explicit native product family:Suit1 or Glove2,not a claim about firmware/model capabilities. */
    readonly productType: 1 | 2;
    readonly deviceSide: 0 | 1 | 2;
    /** Optional exact copied serial string. UUID is always required. */
    readonly serial?: string;
}
export interface TeslasuitOpenRequest {
    readonly sourceId: string;
    readonly selection: TeslasuitSelection;
    /** Exact configured SDK components;the web documentation snapshot is not a detected version. */
    readonly expectedSdkVersion: TsVersion;
    readonly streams: TeslasuitStreams;
}
export interface TeslasuitDescriptor {
    readonly sourceId: string;
    readonly sessionId: string;
    /** Serializable provider lifetime token,not a native pointer or patient identity. */
    readonly handleId: string;
    readonly sdkVersion: TsVersion;
    readonly device: TsDevice;
    readonly productType: 1 | 2;
    readonly deviceSide: 0 | 1 | 2;
    readonly serial: string | null;
    readonly name: string | null;
    readonly streams: TeslasuitStreams;
    /** Provider verified the selected Control Center device is attached before resolving open. Not wearer calibration certification. */
    readonly attached: true;
}
interface Envelope {
    readonly sourceId: string;
    readonly sessionId: string;
    readonly device: TsDevice;
    /** Positive strictly increasing safe integer across all forwarded callback families. */
    readonly sequence: number;
    /** Nondecreasing host bigint receipt clock. Native sensor timestamps stay inside data,unaltered. */
    readonly receivedMonotonicNs: bigint;
}
export type TeslasuitDeviceEvent = Envelope & {
    readonly kind: 'deviceEvent';
    readonly data: {
        readonly event: number;
    };
};
export type TeslasuitStreamEvent<K extends TeslasuitStream = TeslasuitStream> = {
    readonly [S in K]: Envelope & {
        readonly kind: S;
        readonly data: TeslasuitStreamData[S];
    };
}[K];
/** Authored copied getter aggregation,not a native container struct or a serialized address. */
export type TeslasuitEvent = TeslasuitDeviceEvent | TeslasuitStreamEvent;
export type TeslasuitSubsystem = 'mocap' | 'ppg' | 'rawPpg' | 'emg' | 'bia' | 'currentFeedback' | 'forcePositions';
export interface TeslasuitStreamRelease {
    readonly subsystem: TeslasuitSubsystem;
    readonly mode: TeslasuitStreamMode;
    readonly callbacksDrained: boolean;
    /** true/false only for an owned producer;null for attached producers,which must not be stopped by this host. */
    readonly ownedStreamingStopped: boolean | null;
}
export interface TeslasuitNativeClose {
    readonly sourceId: string;
    readonly sessionId: string;
    readonly device: TsDevice;
    /** Null only when startup never acquired a native handle. */
    readonly handleId: string | null;
    /** Exact requested physical producer groups;paired callback kinds share one release record. */
    readonly streams: readonly TeslasuitStreamRelease[];
    readonly callbacksDrained: boolean;
    readonly deviceEventCallbackReleased: boolean;
    readonly deviceHandleClosed: boolean;
    readonly sdkReleased: boolean;
    readonly forced: boolean;
}
export type TeslasuitFailure = 'input' | 'identity' | 'format' | 'capacity' | 'source' | 'closed' | 'aborted' | 'busy' | 'ownership';
export type TeslasuitCloseResult<R extends TeslasuitNativeClose = TeslasuitNativeClose> = {
    readonly status: 'reported';
    readonly forced: boolean;
    readonly native: R;
} | {
    readonly status: 'unconfirmed';
    readonly forced: true;
    readonly code: 'source' | 'format' | 'deadline';
};
export interface TeslasuitConnection {
    readonly descriptor: TeslasuitDescriptor;
    readonly closed: boolean;
    close(): TeslasuitNativeClose | Promise<TeslasuitNativeClose>;
}
export interface TeslasuitCallbacks<E extends TeslasuitEvent = TeslasuitEvent> {
    /** Await delivery credit in pausable producers. Native callback threads need a bounded copied queue and must observe rejection. */
    push(event: E): Promise<void>;
    fail(error?: unknown): void;
}
export interface TeslasuitHost<C extends TeslasuitConnection = TeslasuitConnection, A extends object = object, E extends TeslasuitEvent = TeslasuitEvent> {
    readonly api: A;
    /** Open only the selected UUID/SDK and requested sources. Resolve after actual identity/stream ownership verification.
     * Honor the native lifetime signal;failed startup may supply an own-data closeResult receipt.
     */
    open(request: TeslasuitOpenRequest, callbacks: TeslasuitCallbacks<E>, signal: AbortSignal): Promise<C>;
}
export interface TeslasuitSession {
    readonly closed: boolean;
    close(): Promise<void>;
}
export interface TeslasuitStartRequest {
    readonly signal?: AbortSignal;
}
export interface TeslasuitDeviceOptions<H extends TeslasuitHost, S extends TeslasuitStreams> extends TeslasuitOpenRequest {
    readonly host: H;
    readonly streams: S;
    readonly decode?: TeslasuitDecodeOptions;
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
    readonly closeTimeoutMs?: number;
}
type Native<H extends TeslasuitHost> = Awaited<ReturnType<H['open']>>;
type SourceEvent<H extends TeslasuitHost> = Parameters<Parameters<H['open']>[1]['push']>[0];
type Selected<S extends TeslasuitStreams> = Extract<keyof S, TeslasuitStream>;
type Event<H extends TeslasuitHost, S extends TeslasuitStreams> = SourceEvent<H> & (TeslasuitDeviceEvent | TeslasuitStreamEvent<Selected<S>>);
type MetricKinds = {
    events: TeslasuitStream | 'deviceEvent';
    activity: 'mocapSensors' | 'mocapSkeleton' | 'forcePositions';
    accelerometer: 'mocapSensors';
    gyroscope: 'mocapSensors';
    magnetometer: 'mocapSensors';
    ppg: 'ppg' | 'rawPpg';
    heartRate: 'ppg';
    hrv: 'hrv';
    emg: 'emg';
    bodyComposition: 'bia';
};
type Routes<H extends TeslasuitHost, S extends TeslasuitStreams> = {
    readonly [M in keyof MetricKinds as Extract<MetricKinds[M], Selected<S> | 'deviceEvent'> extends never ? never : M]: {
        select(event: Event<H, S>): Extract<Event<H, S>, {
            readonly kind: MetricKinds[M];
        }>;
    };
};
type Base<H extends TeslasuitHost, S extends TeslasuitStreams> = CallbackDeviceDefinition<TeslasuitStartRequest | undefined, TeslasuitSession, Event<H, S>, Routes<H, S>>;
export interface TeslasuitStatus<D extends TeslasuitDescriptor = TeslasuitDescriptor, E extends TeslasuitDeviceEvent = TeslasuitDeviceEvent, R extends TeslasuitNativeClose = TeslasuitNativeClose> {
    readonly descriptor: D;
    readonly closed: boolean;
    readonly lastDeviceEvent: E | null;
    readonly lastFailure: TeslasuitFailure | null;
    readonly cleanup: TeslasuitCloseResult<R> | null;
    readonly validated: number;
    readonly lastSequence: number;
    readonly lastReceivedMonotonicNs: bigint | null;
}
/** Generic getters retain the complete typed authored/native envelope;data and raw share one owned tree.
 * One metric consumer at a time. Prefer stream('events') when several callback families are needed together.
 */
export type TeslasuitDeviceDefinition<H extends TeslasuitHost, S extends TeslasuitStreams> = Omit<Base<H, S>, 'api'> & {
    readonly getProfile: (request: Record<string, never> | undefined, context: HealthOperationContext<TeslasuitSession>) => HealthPayload<Native<H>['descriptor'], Native<H>['descriptor']>;
    readonly commands: {
        readonly status: (request: Record<string, never> | undefined, context: HealthOperationContext<TeslasuitSession>) => TeslasuitStatus<Native<H>['descriptor'], SourceEvent<H> & TeslasuitDeviceEvent, Awaited<ReturnType<Native<H>['close']>>>;
    };
    readonly reservedCommands: readonly ['status'];
    readonly api: {
        readonly native: H['api'];
        connection(): Native<H>;
        stats(): LocalBufferStats & {
            readonly validated: number;
            readonly lastSequence: number;
            readonly lastReceivedMonotonicNs: bigint | undefined;
        };
        readonly lastCloseResult: TeslasuitCloseResult<Awaited<ReturnType<Native<H>['close']>>> | undefined;
        readonly lastFailure: TeslasuitFailure | undefined;
        readonly lastDeviceEvent: (SourceEvent<H> & TeslasuitDeviceEvent) | undefined;
    };
};
export {};
