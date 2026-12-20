export async function proveWindowsFrame(load, loadFixture, MessageChannel) {
  const W = await load(),
    F = await loadFixture(),
    check = (v, s) => {
      if (!v) throw Error(s);
    };
  const f = F.windowsFramePortFixture(MessageChannel),
    h = W.createWindowsInputHapticsPortHost(f.port, f.token);
  try {
    const c = await W.connectWindowsInputHaptics({
      bridge: W.createWindowsInputHapticsBridge(h),
    });
    check(
      f.peer.ready && f.peer.requests.length === 1,
      "Inert ready handshake",
    );
    await c.play({
      kind: "duration",
      waveform: 1,
      waveformFallback: 0,
      intensity: 0,
      playDurationTicks: "9223372036854775807",
    });
    await c.play({
      kind: "play-count",
      waveform: 1,
      waveformFallback: 0,
      intensity: 1,
      playCount: 2,
      replayPauseIntervalTicks: 0,
    });
    check(
      (await c.snapshot()).state.controller.supportedFeedback[0]
        .durationTicks === "-9223372036854775808",
      "Native signed ticks",
    );
    await c.stop();
    await c.close();
  } finally {
    h.close();
    f.close();
  }
  const window = new F.WindowsFrameWindow(),
    webview = new F.WindowsWebViewFixture(),
    hosts = [],
    errors = [];
  const binding = W.installWindowsInputHapticsBootstrap(window, {
    webview,
    onHost: (h) => hosts.push(h),
    onError: (e) => errors.push(e),
  });
  try {
    webview.offer(window);
    const c = await W.connectWindowsInputHaptics({
      bridge: W.createWindowsInputHapticsBridge(hosts[0]),
    });
    check(
      hosts[0].webview.nativeExtension() === "native-extension",
      "Concrete WebView API",
    );
    webview.closeNative();
    check(c.closed, "Native closure did not abort owner");
    const fresh = new F.WindowsWebViewFixture();
    webview.source = fresh.source;
    webview.requests = [];
    webview.offer(window, "windows-token-000000000002");
    const d = await W.connectWindowsInputHaptics({
      bridge: W.createWindowsInputHapticsBridge(hosts[1]),
    });
    check(
      webview.requests.length === 1 && webview.requests[0].method === "open",
      "Playback replay",
    );
    await d.close();
    check(errors.length === 0, "Unexpected callback errors");
  } finally {
    binding.close();
  }
  return {
    fixtureOnly: true,
    windowsSdkRuntimeExecuted: false,
    physicalOutput: false,
    optionalBackendInstalled: false,
    realMessageChannel: true,
    webViewBootstrap: true,
    readyHandshake: true,
    concreteWebViewType: true,
    exactNativeTicks: true,
    noSetupOutput: true,
    nativeClosureAbortsOwner: true,
    explicitFreshOffer: true,
    noPlaybackReplay: true,
  };
}
