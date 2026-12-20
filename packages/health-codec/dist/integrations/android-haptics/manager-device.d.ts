import type { HealthOperationContext as Context } from "../../api/types.js";
import type { AndroidVibratorFrequencyRequest, AndroidVibratorPresetId } from "./envelope-types.js";
import { type AndroidVibratorClose, type AndroidVibratorEffectId, type AndroidVibratorPrimitiveId } from "./vibrator-types.js";
import type { AndroidVibratorManagerBridge, AndroidVibratorManagerOptions, AndroidVibratorManagerConnection as Connection, AndroidVibratorManagerPlay, AndroidVibratorTarget } from "./manager-types.js";
/** Common setup/profile/commands/disconnect workflow; only this manager backend is selected. */
export declare function androidVibratorManagerDevice<B extends AndroidVibratorManagerBridge>(options: AndroidVibratorManagerOptions<B>): Readonly<{
    id: "android-vibrator-manager";
    transport: "android-vibrator-manager";
    api: Readonly<{
        connection(): Connection<B>;
        readonly lastCloseResult: AndroidVibratorClose | undefined;
    }>;
    setup(r: Record<string, never>, c: Context): Promise<{
        readonly status: 'ready';
        readonly session: Connection<B>;
    }>;
    disconnect(c: Context<Connection<B>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: Context<Connection<B>>): Promise<import("../../api/types.js").HealthPayload<import("./manager-types.js").AndroidVibratorManagerOpened, import("./manager-types.js").AndroidVibratorManagerOpened, never>>;
    commands: Readonly<{
        frequencyProfile: (r: AndroidVibratorFrequencyRequest & {
            readonly vibratorId: AndroidVibratorTarget;
        }, c: Context<Connection<B>>) => Promise<import("./envelope-types.js").AndroidVibratorFrequencyResponse & {
            readonly vibratorId: AndroidVibratorTarget;
        }>;
        presetSupport: (r: {
            readonly vibratorId: AndroidVibratorTarget;
            readonly ids: readonly AndroidVibratorPresetId[];
        }, c: Context<Connection<B>>) => Promise<import("./envelope-types.js").AndroidVibratorPresetResponse & {
            readonly vibratorId: AndroidVibratorTarget;
        }>;
        play: (r: AndroidVibratorManagerPlay, c: Context<Connection<B>>) => Promise<import("./manager-types.js").AndroidVibratorManagerReceipt>;
        stop: (r: Record<string, never> | undefined, c: Context<Connection<B>>) => Promise<import("./vibrator-types.js").AndroidVibratorCancellation>;
        snapshot: (r: Record<string, never> | undefined, c: Context<Connection<B>>) => Promise<import("./manager-types.js").AndroidVibratorManagerSnapshot>;
        targetProfile: (r: {
            readonly vibratorId: AndroidVibratorTarget;
        }, c: Context<Connection<B>>) => Promise<import("./manager-types.js").AndroidVibratorTargetProfile>;
        effectSupport: (r: {
            readonly vibratorId: AndroidVibratorTarget;
            readonly ids: readonly AndroidVibratorEffectId[];
        }, c: Context<Connection<B>>) => Promise<import("./manager-types.js").AndroidVibratorManagerEffectSupport>;
        primitiveSupport: (r: {
            readonly vibratorId: AndroidVibratorTarget;
            readonly ids: readonly AndroidVibratorPrimitiveId[];
        }, c: Context<Connection<B>>) => Promise<import("./manager-types.js").AndroidVibratorManagerPrimitiveSupport>;
        primitiveDurations: (r: {
            readonly vibratorId: AndroidVibratorTarget;
            readonly ids: readonly AndroidVibratorPrimitiveId[];
        }, c: Context<Connection<B>>) => Promise<import("./manager-types.js").AndroidVibratorManagerPrimitiveDurations>;
    }>;
}>;
