import {
  createWindowsInputHapticsPortHost,
  installWindowsInputHapticsBootstrap,
  waitForWindowsInputHapticsHost,
  createWindowsInputHapticsBridge,
  connectWindowsInputHaptics,
  type WindowsInputHapticsPort,
  type WindowsInputWebView,
} from "health-codec/local/windows-input-haptics";
declare const port: WindowsInputHapticsPort & { customPort(): string },
  webview: WindowsInputWebView & { customNative(): number };
async function hints() {
  const host = createWindowsInputHapticsPortHost(
      port,
      "selected-token-00000001",
    ),
    c = await connectWindowsInputHaptics({
      bridge: createWindowsInputHapticsBridge(host),
    });
  const portHint: string = c.api.bridge.host.port.customPort();
  await c.close();
  host.close();
  const b = installWindowsInputHapticsBootstrap(window, {
    webview,
    async onHost(host) {
      const exact: number = host.webview.customNative(),
        kind: "windows-input-haptics" = host.protocol;
      const c = await connectWindowsInputHaptics({
        bridge: createWindowsInputHapticsBridge(host),
      });
      const native: number = c.api.bridge.host.webview.customNative();
      await c.close();
      void [exact, kind, native];
    },
  });
  b.close();
  const h = await waitForWindowsInputHapticsHost(window, { webview });
  const exact: number = h.webview.customNative();
  h.close();
  // @ts-expect-error Callback required.
  installWindowsInputHapticsBootstrap(window, { webview });
  // @ts-expect-error Port retains only its actual methods.
  host.port.getEeg();
  void [portHint, exact];
}
void hints;
