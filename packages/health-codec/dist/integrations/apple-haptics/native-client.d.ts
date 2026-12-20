import { type CoreHapticsBridge, type CoreHapticsCapabilitiesBase, type AppleHapticsOptions, type AppleHapticsConnection } from "./native-types.js";
export declare function appleHapticsFields(value: unknown, allowed: readonly string[]): Record<string, unknown>;
/** Explicit host bridge. Registration/setup never probes readiness with physical output. */
export declare function connectAppleHaptics<B extends CoreHapticsBridge<CoreHapticsCapabilitiesBase>>(input: AppleHapticsOptions<B>, signal?: AbortSignal): Promise<AppleHapticsConnection<B>>;
