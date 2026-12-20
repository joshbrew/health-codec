/** Selected Windows input-thread haptics. No native package,SDK,WebView or worker is imported. */
export { connectWindowsInputHaptics } from "../integrations/windows-haptics/client.js";
export { windowsInputHapticsDevice } from "../integrations/windows-haptics/device.js";
export { createWindowsInputHapticsBridge } from "../integrations/windows-haptics/host.js";
export { WindowsInputHapticsError } from "../integrations/windows-haptics/types.js";
export type * from "../integrations/windows-haptics/types.js";
export { createWindowsInputHapticsPortHost, installWindowsInputHapticsBootstrap, waitForWindowsInputHapticsHost } from "../integrations/windows-haptics/port.js";
export type * from "../integrations/windows-haptics/port.js";
