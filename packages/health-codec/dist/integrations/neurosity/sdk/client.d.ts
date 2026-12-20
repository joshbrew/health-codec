import { type SourceIdentity } from '../../../core/index.js';
import type { SignalBlock } from '../../../processing/processor.js';
import type { NeurositySdk, NeurosityDeviceInfo, NeurosityStream, NeurosityReading, NeurosityReadingFor, NeurosityStreamingState } from './models.js';
import { NeurosityError } from './validate.js';
export { NeurosityError } from './validate.js';
export interface NeurosityFactory<Sdk extends NeurositySdk> {
    /** Must return a fresh, exclusively owned SDK. Configure autoSelectDevice:false and transport here.
     * Browser Bluetooth choosers belong in a user gesture, not an automatic retry.
     */
    createClient(): Sdk | Promise<Sdk>;
    /** Required host-owned SDK teardown. This wrapper first unsubscribes all its observers.
     * SDK disconnect() alone closes only the active transport; stop auto-connect and release authentication/cloud resources as appropriate.
     * Reusing a disposed SDK is refused. Native calls cannot be forcibly cancelled by JavaScript.
     */
    dispose(sdk: Sdk): void | Promise<void>;
}
export interface NeurositySetup<Sdk extends NeurositySdk> {
    /** Exact, explicitly chosen claimed device ID; no first-device/account guessing. */
    readonly deviceId: string;
    /** Host owns API-key/password/custom-token/OAuth login and refresh. Never copied into readings or diagnostics. */
    readonly authenticate: (sdk: Sdk) => void | Promise<void>;
    /** Optional authenticated UID binding. A change after setup always closes collection. */
    readonly expectedUserId?: string;
}
export interface NeurosityConnection<Sdk extends NeurositySdk> {
    readonly sdk: Sdk;
    readonly info: NeurosityDeviceInfo;
    readonly closed: boolean;
    readonly streamingState: Readonly<NeurosityStreamingState> | null;
    /** Only selected streams are subscribed. Subscription alone can activate upstream device/cloud acquisition. */
    start(streams: readonly NeurosityStream[]): void;
    /** Unsubscribe acquisition while retaining account/device guard observers. */
    stop(): void;
    /** Unsubscribe synchronously, then await host disposal. Fences late SDK callbacks and pending setup. */
    close(): Promise<void>;
    stats(): {
        received: number;
        pending: number;
        retainedBytes: number;
    };
}
export type NeurosityConnectOptions<Sdk extends NeurositySdk> = NeurosityFactory<Sdk> & NeurositySetup<Sdk> & {
    readonly signal?: AbortSignal;
    readonly onReading: (reading: NeurosityReading) => void | Promise<void>;
    readonly onError?: (error: NeurosityError) => void;
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
    readonly clock?: () => number;
};
/** Read-only collection bridge for an explicitly owned official SDK. No runtime import, login, polling or device choice at construction.
 * Native SDK subscriptions push without ACK; overflow visibly closes acquisition, never replaces old EEG epochs.
 */
export declare function connectNeurosity<Sdk extends NeurositySdk>(options: NeurosityConnectOptions<Sdk>): Promise<NeurosityConnection<Sdk>>;
/** Explicit one-copy conversion for worker DSP. Original epoch remains untouched; PSD/band powers are not time-domain samples.
 * Native start time/sample rate are used nominally; this does not establish LSL synchronization or per-sample timing precision.
 * The caller declares units because firmware/SDK revisions must be verified before physical scaling is asserted.
 */
export declare function neurosityEpochToSignalBlock(reading: NeurosityReadingFor<'raw' | 'rawUnfiltered'>, options: {
    source: SourceIdentity;
    sequence: number;
    unit: string;
    clockId?: string;
}): SignalBlock;
