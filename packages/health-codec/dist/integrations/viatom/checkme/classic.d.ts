import { type ViatomFrame } from "../types.js";
import type { ViatomCheckmeLeNativeOptions, ViatomCheckmeLeInfo, ViatomCheckmeLeInfoPins, ViatomCheckmeLeDownloadOptions, ViatomCheckmeLeDownload, ViatomCheckmeLeClose, ViatomCheckmeLeCalendarInput } from "../checkme-le/native-types.js";
export type ClassicCheckmeProfile = "checkme-le-classic-v1" | "checkme-pod-classic-v1" | "checkme-pro-classic-v1" | "pulsebit-classic-sdk139";
type Pins = ViatomCheckmeLeInfoPins & {
    readonly BranchCode?: string;
};
export type ClassicCheckmeOptions<P extends ClassicCheckmeProfile, I extends Pins> = Omit<ViatomCheckmeLeNativeOptions, "profile" | "expectedInfo"> & {
    readonly profile: P;
    readonly expectedInfo: I;
};
/** Copy/validate pins before any I/O;also used by compact common acquisition definitions. */
export declare function snapshotCheckmeClassic<P extends ClassicCheckmeProfile, I extends Pins>(input: ClassicCheckmeOptions<P, I>, profile: P): ClassicCheckmeOptions<P, I>;
/** Selected read-only/demand native file session. One request,one source owner;no retry,scan,background polling,automatic clock or measurement control. */
export declare function createClassicCheckme<P extends ClassicCheckmeProfile, I extends Pins>(input: ClassicCheckmeOptions<P, I>): {
    tools: {
        ready: Promise<void>;
        readonly closed: boolean;
        getInfo: () => Promise<ViatomCheckmeLeInfo & I>;
        readFile: (name: string, input?: ViatomCheckmeLeDownloadOptions) => Promise<ViatomCheckmeLeDownload>;
        syncTime(input: ViatomCheckmeLeCalendarInput): Promise<{
            calendar: {
                year: number;
                month: number;
                day: number;
                hour: number;
                minute: number;
                second: number;
            };
            text: string;
            response: ViatomFrame;
            acknowledgement: "status-zero";
        }>;
        metadata(): {
            profile: P;
            deviceId: string;
            source: import("../../../core/source.js").SourceIdentity;
            info: ViatomCheckmeLeInfo & I;
            infoResponse: ViatomFrame;
            responseCounter: "echo-request" | "preserve";
            sizeReplyBytes: 4;
            startup: "info-only";
            fileState: "closed" | "none" | "possibly-open";
        };
        stats: () => {
            frames: number;
            requests: number;
            chunks: number;
            downloads: number;
            discardedPartialBytes: number;
        };
        close: () => Promise<ViatomCheckmeLeClose>;
    };
    poll: () => Promise<ViatomFrame>;
};
export {};
