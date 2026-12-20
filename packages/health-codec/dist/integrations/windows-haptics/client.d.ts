import { type WindowsInputHapticsBridge, type WindowsInputHapticsOptions, type WindowsInputHapticsConnection } from "./types.js";
/** Bind one native input-thread owner without triggering feedback. Windows chooses the most recent input device.
 * Does not enumerate/retarget a physical device or move the SDK manager to a background worker.
 */
export declare function connectWindowsInputHaptics<B extends WindowsInputHapticsBridge>(input: WindowsInputHapticsOptions<B>, signal?: AbortSignal): Promise<WindowsInputHapticsConnection<B>>;
