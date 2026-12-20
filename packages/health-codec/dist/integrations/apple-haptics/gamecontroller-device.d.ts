import type { HealthOperationContext } from "../../api/types.js";
import { type CoreHapticsAtTime, type CoreHapticsPlayerRequest, type CoreHapticsPlayerOptions, type AppleHapticsCommandRequest, type AppleHapticsClose } from "./native-types.js";
import type { AhapDocument } from "./types.js";
import type { GameControllerHapticsBridge, GameControllerHapticsOptions, GameControllerHapticsConnection } from "./gamecontroller-types.js";
export declare function gameControllerHapticsDevice<B extends GameControllerHapticsBridge>(options: GameControllerHapticsOptions<B>): Readonly<{
    id: "apple-gamecontroller-haptics";
    transport: "apple-gamecontroller";
    api: Readonly<{
        discover: () => Promise<readonly import("./gamecontroller-types.js").GameControllerInfo[]>;
        connection(): GameControllerHapticsConnection<B>;
        readonly lastCloseResult: AppleHapticsClose | undefined;
    }>;
    setup(r: Record<string, never>, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: GameControllerHapticsConnection<B>;
    }>;
    disconnect(c: HealthOperationContext<GameControllerHapticsConnection<B>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<GameControllerHapticsConnection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./native-types.js").CoreHapticsOpened<import("./gamecontroller-types.js").GameControllerCapabilities>, import("./native-types.js").CoreHapticsOpened<import("./gamecontroller-types.js").GameControllerCapabilities>, never>>;
    commands: Readonly<{
        prepare: (r: {
            readonly ahap: AhapDocument | string;
        }, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsPlayer>;
        play: (r: CoreHapticsAtTime, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        stop: (r: CoreHapticsAtTime, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        pause: (r: CoreHapticsAtTime, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        resume: (r: CoreHapticsAtTime, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        seek: (r: AppleHapticsCommandRequest<"seek">, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        configure: (r: CoreHapticsPlayerOptions, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        sendParameters: (r: AppleHapticsCommandRequest<"sendParameters">, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        scheduleCurve: (r: AppleHapticsCommandRequest<"scheduleCurve">, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        releasePlayer: (r: CoreHapticsPlayerRequest, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsAck>;
        snapshot: (r: Record<string, never> | undefined, c: HealthOperationContext<GameControllerHapticsConnection<B>>) => Promise<import("./native-types.js").CoreHapticsSnapshot>;
    }>;
}>;
