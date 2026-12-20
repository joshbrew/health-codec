import type { HealthOperationContext } from "../../api/types.js";
import type { ManusSdk } from "./types.js";
import type { ManusOutputRequest, ManusHapticsSetup, ManusStopRequest, ManusStatusRequest } from "./device-types.js";
import type { ManusNativeRecord, ManusNativePayloads } from "./native-types.js";
import type { ManusHost, ManusSelection, ManusGloveSelection, ManusDeviceOptions, ManusActivity, ManusActivityRequest, ManusCloseResult } from "./device-types.js";
export { ManusDeviceError } from "./device-input.js";
declare function configure<H extends ManusHost>(options: ManusDeviceOptions<H>): {
    host: H;
    haptics: import("./device-types.js").ManusHapticsHost | undefined;
    expectedSdkVersion: string;
    requestTimeoutMs: number;
    closeTimeoutMs: number;
    maxSkippedRecords: number;
    limits: {
        maxBytes: number | undefined;
        maxValues: number | undefined;
        maxDepth: number | undefined;
    };
};
declare class Connection<H extends ManusHost> {
    private config;
    readonly selected: readonly ManusGloveSelection[];
    private busy;
    private ended;
    private stopController;
    private closing;
    private lastSequence;
    private inspected;
    private skipped;
    private opened;
    private initial;
    private landscape;
    private streams;
    private nativeConnection;
    private controls;
    private hapticPolicy;
    lastCloseResult: ManusCloseResult | undefined;
    private lost;
    constructor(config: ReturnType<typeof configure<H>>, selected: readonly ManusGloveSelection[]);
    get closed(): boolean;
    get stats(): Readonly<{
        inspectedRecords: number;
        skippedRecords: number;
        lastSequence: number;
        closed: boolean;
        reading: boolean;
    }>;
    get profile(): Readonly<{
        connection: import("./native-types.js").ManusNativeConnectionInfo;
        streams: readonly (keyof ManusNativePayloads)[];
        gloves: ManusSdk.GloveLandscapeData[];
        haptics?: ManusHapticsSetup | undefined;
    }>;
    get devices(): readonly ManusSdk.GloveLandscapeData[];
    get sourceLandscape(): {
        readonly landscape: ManusSdk.Landscape;
        readonly gestureNames?: readonly ManusSdk.GestureLandscapeData[];
    };
    close(): Promise<ManusCloseResult>;
    private operation;
    private inspect;
    private next;
    start(signal?: AbortSignal): Promise<undefined>;
    /** Full unfiltered owned source record,including user gestures,retargeted skeletons,trackers and logs. */
    private control;
    output(request: ManusOutputRequest, signal?: AbortSignal): Promise<import("./native-haptics.js").ManusVibrationReceipt>;
    stop(request: ManusStopRequest, signal?: AbortSignal): Promise<import("./native-haptics.js").ManusStopReceipt>;
    outputStatus(request: ManusStatusRequest | undefined, signal?: AbortSignal): Promise<import("./native-haptics.js").ManusHapticsStatus>;
    get lastStopResults(): readonly import("./native-haptics.js").ManusStopReceipt[];
    readNative(signal?: AbortSignal): Promise<Readonly<{
        data: ManusNativeRecord;
        raw: Readonly<{
            value: unknown;
            text?: string | undefined;
            bytes?: Uint8Array<ArrayBufferLike> | undefined;
        }>;
        logicalBytes: number;
    }> | null>;
    read(request?: ManusActivityRequest, signal?: AbortSignal): Promise<import("../../api/types.js").HealthPayload<ManusActivity, Readonly<{
        value: unknown;
        text?: string | undefined;
        bytes?: Uint8Array<ArrayBufferLike> | undefined;
    }>, never> | null>;
}
/** One native context with an explicit list of exact glove identities. No SDK/backend or polling starts on creation.
 * start({gloves:[{id,familyType,side}]}) waits for a checked landscape before readiness.
 * getActivity/stream.activity read one source callback on demand;all selected gloves share one reader.
 * A bridge permits one SDK initialization attempt. Use a fresh supervised native process after closure/failure.
 * Output commands require an explicit matching native haptic host/policy. Native deadlines own the finite hold.
 */
export declare function manusDevice<H extends ManusHost>(options: ManusDeviceOptions<H>): Readonly<{
    id: "manus";
    transport: "manus-native";
    api: Readonly<{
        native: H["api"];
        connection: () => import("./native-types.js").ManusNativeConnectionInfo;
        readNative: (signal?: AbortSignal) => Promise<Readonly<{
            data: ManusNativeRecord;
            raw: Readonly<{
                value: unknown;
                text?: string | undefined;
                bytes?: Uint8Array<ArrayBufferLike> | undefined;
            }>;
            logicalBytes: number;
        }> | null>;
        /** Bounded counters only;selection skips are intentional,not native queue losses. */
        stats: () => Readonly<{
            inspectedRecords: number;
            skippedRecords: number;
            lastSequence: number;
            closed: boolean;
            reading: boolean;
        }>;
        readonly lastCloseResult: ManusCloseResult | undefined;
        /** Last observed stop per selected glove;bounded source receipts,not a live actuator state. */
        readonly lastStopResults: readonly import("./native-haptics.js").ManusStopReceipt[];
    }>;
    setup(request: ManusSelection, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Connection<H>;
    }>;
    disconnect(c: HealthOperationContext<Connection<H>>): Promise<void>;
    /** Last checked SDK connection/configuration and selected native glove profiles. Cached landscape;no polling or live capability inference. */
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<Connection<H>>): Promise<import("../../api/types.js").HealthPayload<Readonly<{
        connection: import("./native-types.js").ManusNativeConnectionInfo;
        streams: readonly (keyof ManusNativePayloads)[];
        gloves: ManusSdk.GloveLandscapeData[];
        haptics?: ManusHapticsSetup | undefined;
    }>, {
        readonly landscape: ManusSdk.Landscape;
        readonly gestureNames?: readonly ManusSdk.GestureLandscapeData[];
    }, never>>;
    /** Selected gloves from the latest consumed landscape;raw retains the endpoint-wide native landscape. */
    getDevices(r: Record<string, never> | undefined, c: HealthOperationContext<Connection<H>>): Promise<import("../../api/types.js").HealthPayload<readonly ManusSdk.GloveLandscapeData[], {
        readonly landscape: ManusSdk.Landscape;
        readonly gestureNames?: readonly ManusSdk.GestureLandscapeData[];
    }, never>>;
    /** Next matching source callback for selected gloves. Native40 ergonomics,raw transforms/raw skeletons/gesture chunks stay distinct.
     * No interpolation,coordinate conversion,synthetic IMU/PPG signals or user-to-glove attribution is performed.
     */
    getActivity(r: ManusActivityRequest | undefined, c: HealthOperationContext<Connection<H>>): Promise<import("../../api/types.js").HealthPayload<ManusActivity, Readonly<{
        value: unknown;
        text?: string | undefined;
        bytes?: Uint8Array<ArrayBufferLike> | undefined;
    }>, never>>;
    streams: Readonly<{
        /** Source-paced,one shared reader,no prefetch or polling timer. Breaking leaves acquisition open;disconnect explicitly.
         * For awaited callbacks,use consumeHealthStream from health-codec/api.
         */
        activity(r: ManusActivityRequest | undefined, c: HealthOperationContext<Connection<H>>): AsyncGenerator<import("../../api/types.js").HealthPayload<ManusActivity, Readonly<{
            value: unknown;
            text?: string | undefined;
            bytes?: Uint8Array<ArrayBufferLike> | undefined;
        }>, never>, void, unknown>;
    }>;
    reservedCommands: readonly string[];
    commands: Readonly<{
        /** Dispatch finite five-finger vibration for one selected,host-authorized glove. Native worker owns hold/zero;receipt is not physical confirmation. */
        output(request: ManusOutputRequest, c: HealthOperationContext<Connection<H>>): Promise<import("./native-haptics.js").ManusVibrationReceipt>;
        /** Reserved native stop with ordered intent;continues after caller cancellation once dispatched. Unconfirmed stops end the context and retain their receipt. */
        stop(request: ManusStopRequest, c: HealthOperationContext<Connection<H>>): Promise<import("./native-haptics.js").ManusStopReceipt>;
        /** Full native haptic status for this host policy. Source quarantine closes the context;status remains returned as data. */
        outputStatus(request: ManusStatusRequest | undefined, c: HealthOperationContext<Connection<H>>): Promise<import("./native-haptics.js").ManusHapticsStatus>;
    }>;
}>;
