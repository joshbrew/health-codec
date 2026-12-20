import { type SourceIdentity } from "../../core/index.js";
import type { ViatomA5FileOptions, ViatomA5FileDownload } from "./file-transfer.js";
type Close = {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
    readonly fileReadClosed: boolean | null;
};
export interface ViatomNativeFileAcquisition<M, F extends string> {
    readonly metadata: M;
    readonly download: Omit<ViatomA5FileDownload<F>, "bytes">;
    readonly close: Close;
}
export type ViatomFileAcquisitionInput<N, F extends string> = {
    readonly source: SourceIdentity;
} & ({
    readonly bytes: Uint8Array;
    readonly native?: never;
} | {
    readonly bytes?: never;
    readonly native: N & {
        readonly fileName: string;
        readonly download?: Omit<ViatomA5FileOptions<F>, "signal">;
    };
});
interface Client<M, F extends string> {
    readonly ready: Promise<void>;
    metadata(): M;
    readFile(name: string, o: ViatomA5FileOptions<F>): Promise<ViatomA5FileDownload<F>>;
    close(): Promise<Close>;
}
/** One finite native acquisition composition. Family callbacks own pin/policy snapshots and native factory.
 * All options/bytes are captured at definition;F4 and acknowledged link close precede parser exposure.
 */
export declare function prepareViatomFileAcquisition<N extends {
    readonly expectedDeviceId: string;
}, F extends string, M>(input: ViatomFileAcquisitionInput<N, F>, maxBytes: number, snapshot: (native: N, source: SourceIdentity) => N, open: (native: N, source: SourceIdentity, signal: AbortSignal) => Client<M, F>): {
    source: Readonly<SourceIdentity>;
    acquire(signal: AbortSignal): Promise<{
        bytes: Uint8Array;
        receipt: ViatomNativeFileAcquisition<M, F> | null;
    }>;
};
export {};
