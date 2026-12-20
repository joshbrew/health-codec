import type { HealthOperationContext as Context } from "../../api/types.js";
import type { AndroidVibratorFrequencyRequest, AndroidVibratorPresetId } from "./envelope-types.js";
import { type AndroidVibratorBridge, type AndroidVibratorOptions, type AndroidVibratorConnection as Connection, type AndroidVibratorClose, type AndroidVibratorPlay, type AndroidVibratorEffectId, type AndroidVibratorPrimitiveId } from "./vibrator-types.js";
/** Register only this actuator. Commands preserve native receipts/support results under the common device workflow. */
export declare function androidVibratorDevice<B extends AndroidVibratorBridge>(options: AndroidVibratorOptions<B>): Readonly<{
    id: "android-vibrator";
    transport: "android-vibrator";
    api: Readonly<{
        connection(): Connection<B>;
        readonly lastCloseResult: AndroidVibratorClose | undefined;
    }>;
    setup(r: Record<string, never>, c: Context): Promise<{
        readonly status: 'ready';
        readonly session: Connection<B>;
    }>;
    disconnect(c: Context<Connection<B>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: Context<Connection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./vibrator-types.js").AndroidVibratorOpened, import("./vibrator-types.js").AndroidVibratorOpened, never>>;
    commands: Readonly<{
        frequencyProfile: (r: AndroidVibratorFrequencyRequest | undefined, c: Context<Connection<B>>) => Promise<import("./envelope-types.js").AndroidVibratorFrequencyResponse>;
        presetSupport: (r: {
            readonly ids: readonly AndroidVibratorPresetId[];
        }, c: Context<Connection<B>>) => Promise<import("./envelope-types.js").AndroidVibratorPresetResponse>;
        play: (r: AndroidVibratorPlay, c: Context<Connection<B>>) => Promise<import("./vibrator-types.js").AndroidVibratorReceipt>;
        stop: (r: Record<string, never> | undefined, c: Context<Connection<B>>) => Promise<import("./vibrator-types.js").AndroidVibratorCancellation>;
        snapshot: (r: Record<string, never> | undefined, c: Context<Connection<B>>) => Promise<import("./vibrator-types.js").AndroidVibratorSnapshot>;
        effectSupport: (r: {
            readonly ids: readonly AndroidVibratorEffectId[];
        }, c: Context<Connection<B>>) => Promise<import("./vibrator-types.js").AndroidVibratorEffectSupport>;
        primitiveSupport: (r: {
            readonly ids: readonly AndroidVibratorPrimitiveId[];
        }, c: Context<Connection<B>>) => Promise<import("./vibrator-types.js").AndroidVibratorPrimitiveSupport>;
        primitiveDurations: (r: {
            readonly ids: readonly AndroidVibratorPrimitiveId[];
        }, c: Context<Connection<B>>) => Promise<import("./vibrator-types.js").AndroidVibratorPrimitiveDurations>;
    }>;
}>;
