import type { HealthOperationContext, HealthSetupResult } from "../../api/types.js";
import { type AppleHapticsOptions, type CoreHapticsBridge, type CoreHapticsCapabilitiesBase, type AppleHapticsConnection, type AppleHapticsClose, type CoreHapticsAtTime, type CoreHapticsPlayerRequest, type CoreHapticsPlayerOptions, type AppleHapticsCommandRequest } from "./native-types.js";
import type { AhapDocument } from "./types.js";
/** Independently selected Core Haptics native bridge. Setup allocates an engine without output. */
export declare function appleHapticsDevice<B extends CoreHapticsBridge<CoreHapticsCapabilitiesBase>>(options: AppleHapticsOptions<B>): Readonly<{
    id: "apple-haptics";
    transport: "apple-core-haptics";
    api: Readonly<{
        connection(): AppleHapticsConnection<B>;
        readonly lastCloseResult: AppleHapticsClose | undefined;
    }>;
    setup(input: Record<string, never>, c: HealthOperationContext): Promise<HealthSetupResult<AppleHapticsConnection<B>>>;
    disconnect(c: HealthOperationContext<AppleHapticsConnection<B>>): Promise<void>;
    getProfile(request: Record<string, never> | undefined, c: HealthOperationContext<AppleHapticsConnection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./native-types.js").CoreHapticsOpened<Extract<Awaited<ReturnType<B["request"]>>, CoreHapticsCapabilitiesBase>>, import("./native-types.js").CoreHapticsOpened<Extract<Awaited<ReturnType<B["request"]>>, CoreHapticsCapabilitiesBase>>, never>>;
    commands: Readonly<{
        prepare: (r: {
            readonly ahap: AhapDocument | string;
        }, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsPlayer>;
        play: (r: CoreHapticsAtTime, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        stop: (r: CoreHapticsAtTime, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        pause: (r: CoreHapticsAtTime, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        resume: (r: CoreHapticsAtTime, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        seek: (r: AppleHapticsCommandRequest<"seek">, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        configure: (r: CoreHapticsPlayerOptions, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        sendParameters: (r: AppleHapticsCommandRequest<"sendParameters">, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        scheduleCurve: (r: AppleHapticsCommandRequest<"scheduleCurve">, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        releasePlayer: (r: CoreHapticsPlayerRequest, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        snapshot: (r: Record<string, never> | undefined, c: HealthOperationContext<AppleHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsSnapshot>;
    }>;
}>;
