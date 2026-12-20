import {
  createAndroidViewFeedbackPortHost,
  createAndroidViewFeedbackBridge,
  connectAndroidViewFeedback,
  installAndroidViewFeedbackBootstrap,
  waitForAndroidViewFeedbackHost,
  type AndroidViewFeedbackPort,
} from "health-codec/local/android-view-feedback";
declare const port: AndroidViewFeedbackPort & { nativeExtension(): string };
async function hints() {
  const h = createAndroidViewFeedbackPortHost(port, "selected-token-00000001"),
    b = createAndroidViewFeedbackBridge(h),
    c = await connectAndroidViewFeedback({ bridge: b });
  const native: string = c.api.bridge.host.port.nativeExtension(),
    signal: AbortSignal = h.signal;
  void [native, signal];
  await c.snapshot();
  await c.close();
  h.close();
  const binding = installAndroidViewFeedbackBootstrap(window, {
    async onHost(host) {
      const actual: MessagePort = host.port;
      actual.onmessage = null;
      const c = await connectAndroidViewFeedback({
        bridge: createAndroidViewFeedbackBridge(host),
      });
      await c.close();
    },
    onError(error) {
      void error;
    },
  });
  binding.close();
  const once = await waitForAndroidViewFeedbackHost(window, {
    timeoutMs: 1000,
  });
  const actual: MessagePort = once.port;
  void actual;
  once.close();
  // @ts-expect-error PortHost preserves native port types instead of inventing other APIs.
  h.port.getEeg();
  // @ts-expect-error The bootstrap callback is required.
  installAndroidViewFeedbackBootstrap(window, {});
}
void hints;
