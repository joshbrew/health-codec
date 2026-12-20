import type { ManusSdk } from "./types.js";
import type { ManusDecodeOptions } from "./reader.js";
import type { ManusFingerPowers } from "./types.js";
import type { ManusVibrationReceipt, ManusStopReceipt, ManusHapticsStatus } from "./native-haptics.js";
export interface ManusHapticAuthorization {
    readonly id: number;
    readonly dongleID: number;
    readonly netDeviceID: number;
    readonly familyType: ManusSdk.DeviceFamilyType;
    readonly side: 1 | 2;
}
/** Host-reported immutable configuration,not a live capability/consent claim. Values must match the native HapticsPolicy. */
export interface ManusHapticsSetup {
    readonly sessionId: number;
    readonly maxHoldMs: number;
    readonly maxPower: number;
    readonly gloves: readonly ManusHapticAuthorization[];
}
/** Native powers are explicitly converted to float32 by the bridge;the receipt reports actual dispatched values. */
export interface ManusOutputRequest {
    readonly gloveId: number;
    readonly holdMs: number;
    readonly powers: ManusFingerPowers;
    /** Caller cancellation. The native host receives its combined signal in context. */ readonly signal?: AbortSignal;
}
export interface ManusStopRequest {
    readonly gloveId: number;
    readonly signal?: AbortSignal;
}
export interface ManusStatusRequest {
    readonly signal?: AbortSignal;
}
export interface ManusCommandContext {
    /** Route to this exact opened SDK lifetime;never resolve a new connection from the glove ID alone. */ readonly sessionId: number;
    /** Remaining local response budget at dispatch. Native/transport queues must account for elapsed time and reject stale work. */ readonly timeoutMs: number;
    readonly signal: AbortSignal;
}
export interface ManusOutputContext extends ManusCommandContext {
    readonly intent: bigint;
}
export interface ManusStopContext {
    readonly sessionId: number;
    readonly intent: bigint;
}
/** Application bridge to Service.vibrate/stop/outputStatus. Stop must use the native reserved lane,not an ordinary request queue. */
export interface ManusHapticsHost {
    output(request: ManusOutputRequest, context: ManusOutputContext): Promise<ManusVibrationReceipt>;
    /** Cleanup continues after caller cancellation. Do not pass it a cancelled request signal. */
    stop(gloveId: number, context: ManusStopContext): Promise<ManusStopReceipt>;
    status(context: ManusCommandContext): Promise<ManusHapticsStatus>;
}
import type { ManusNativeConnectionInfo, ManusNativePayloads, ManusNativeRecord, ManusNativeStream, ManusNativeClose } from "./native-types.js";
/** Application-supplied native host. Core never installs/starts an SDK,process,server or addon.
 * One host represents one lifetime of the native Service/RecordQueue and must honor cancellation.
 * Use the C++ owner on its control thread;read waits belong on a separate caller/transport worker.
 */
export interface ManusHost<Api extends object = object> {
    /** Exact app-owned native tools;the inferred API tree is retained on handle.api.native. */
    readonly api: Api;
    /** Optional lifetime/transport-loss signal. Aborting it ends this context even while no reader is active. */
    readonly signal?: AbortSignal;
    /** Present only when the host explicitly enables native finite output. open() must report the matching policy. */
    readonly haptics?: ManusHapticsHost;
    /** Perform explicit configured startup/connect,then return checked connection and configured stream list.
     * Remote/Integrated mode,coordinates,version/host policy and licenses are host configuration.
     * All native data remains endpoint-wide;selection in JavaScript is not an authorization boundary.
     */
    open(signal: AbortSignal): Promise<{
        readonly connection: ManusNativeConnectionInfo;
        readonly streams: readonly ManusNativeStream[];
        readonly haptics?: ManusHapticsSetup;
    }>;
    /** Return exactly the next native RecordQueue item,without filtering/reordering/resetting sequence.
     * null is terminal clean EOF. SDK source/overflow errors must reject;never turn them into null.
     * Return decoded canonical wire DTOs,not C++ ABI bytes. No hidden prefetch/coalescing.
     */
    read(signal: AbortSignal): Promise<ManusNativeRecord | null>;
    /** Reserved cleanup lane,even after startup/read failure. Return native Closed,not invented success.
     * The host must arrange real owner cleanup if its transport or application disappears.
     */
    close(): Promise<ManusNativeClose>;
}
export interface ManusGloveSelection {
    /** Exact native glove ID,not a user/skeleton ID or authenticated patient identifier. */ readonly id: number;
    readonly familyType: ManusSdk.DeviceFamilyType;
    readonly side: 1 | 2;
}
export interface ManusSelection {
    readonly gloves: readonly ManusGloveSelection[];
}
export type ManusGloveStream = "ergonomics" | "rawDevices" | "rawSkeletons" | "gestures";
export interface ManusGloveSamples {
    readonly ergonomics: {
        readonly publishTime: ManusSdk.ManusTimestamp;
        readonly data: ManusSdk.ErgonomicsData;
    };
    readonly rawDevices: {
        readonly info: ManusSdk.RawDeviceDataInfo;
        readonly device: ManusSdk.RawDeviceData;
    };
    readonly rawSkeletons: {
        readonly info: ManusSdk.SkeletonStreamInfo;
        readonly skeleton: ManusNativePayloads["rawSkeletons"]["skeletons"][number];
    };
    /** Only isUserID:false sets are attributed to a glove;user-based sets stay in the full native raw record. */
    readonly gestures: {
        readonly info: ManusSdk.GestureStreamInfo;
        readonly set: ManusNativePayloads["gestures"]["sets"][number];
    };
}
/** One source callback,not an interpolated multisensor snapshot. No clocks/units/axes are converted.
 * Full ergonomics40 order is retained even for a single hand;no fabricated per-hand angle schema.
 */
export type ManusActivity<S extends ManusGloveStream = ManusGloveStream> = {
    [K in S]: {
        readonly stream: K;
        readonly sequence: number;
        readonly receivedMonotonicNs: bigint;
        readonly gloves: readonly {
            readonly id: number;
            readonly sample: ManusGloveSamples[K];
        }[];
    };
}[S];
export interface ManusActivityRequest {
    readonly stream?: ManusGloveStream;
    readonly gloveId?: number;
}
export interface ManusDeviceOptions<H extends ManusHost> extends ManusDecodeOptions {
    readonly host: H;
    /** Exact SDK-reported build/version string,matching the host's explicit native initialization. */
    readonly expectedSdkVersion: string;
    /** Whole startup/read budget,including skipped unselected records. Default30s,max5min. */
    readonly requestTimeoutMs?: number;
    /** Bounded wait for local cleanup receipt;does not preempt a blocked native SDK. Default5s,max30s. */
    readonly closeTimeoutMs?: number;
    /** Maximum nonmatching records inspected by one startup/read. Default256,max65536.
     * Reaching it is terminal/visible,not silent frame dropping or endless scanning.
     */
    readonly maxSkippedRecords?: number;
}
/** Local bridge cleanup:checked native receipt or a sanitized reason why it remains unconfirmed. */
export type ManusCloseResult = {
    readonly status: "reported";
    readonly native: ManusNativeClose;
} | {
    readonly status: "unconfirmed";
    readonly code: "deadline" | "source" | "format";
    readonly native?: never;
};
