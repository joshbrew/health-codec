export async function proveAndroidViewPort(
  load,
  loadFixture,
  loadPortFixture,
  MessageChannel,
) {
  const m = await load(),
    { androidViewFixture } = await loadFixture(),
    { viewPortFixture, BootstrapWindow, tick } = await loadPortFixture(),
    check = (v, s) => {
      if (!v) throw Error(s);
    };
  const f = viewPortFixture(
    MessageChannel,
    m.androidViewFeedbackConstants,
    androidViewFixture,
  );
  let host;
  try {
    host = m.createAndroidViewFeedbackPortHost(f.port, f.token);
    check(
      host === m.createAndroidViewFeedbackPortHost(f.port, f.token),
      "one host per port",
    );
    const bridge = m.createAndroidViewFeedbackBridge(host),
      c = await m.connectAndroidViewFeedback({ bridge });
    check(f.ready, "native handoff ready");
    check(
      f.requests.map((r) => r.method).join(",") === "open",
      "no setup output",
    );
    const r = await c.play({ type: "LONG_PRESS" });
    check(r.id === 0 && r.performed === true, "native receipt");
    await c.close();
    check(
      c.closeResult.native.outputStop === "unsupported",
      "no physical stop",
    );
    host.close();
    await tick();
  } finally {
    host?.close();
    f.close();
  }
  const w = new BootstrapWindow(),
    g = viewPortFixture(
      MessageChannel,
      m.androidViewFeedbackConstants,
      androidViewFixture,
    ),
    hosts = [];
  const binding = m.installAndroidViewFeedbackBootstrap(w, {
    onHost: (h) => hosts.push(h),
  });
  try {
    w.emit(
      JSON.stringify({
        channel: "health-codec.android-view-feedback",
        type: "port",
        token: g.token,
      }),
      [],
    );
    check(hosts.length === 0, "unarmed message");
    check(w.__healthCodecAndroidViewBootstrap(g.token) === true, "native arm");
    w.emit(
      JSON.stringify({
        channel: "health-codec.android-view-feedback",
        type: "port",
        token: "wrong-token",
      }),
      [],
    );
    check(hosts.length === 0, "forged token");
    w.emit(
      JSON.stringify({
        channel: "health-codec.android-view-feedback",
        type: "port",
        token: g.token,
      }),
      [g.port],
    );
    check(hosts.length === 1, "one accepted port");
    const c = await m.connectAndroidViewFeedback({
      bridge: m.createAndroidViewFeedbackBridge(hosts[0]),
    });
    g.closeNative();
    await tick();
    await tick();
    check(
      hosts[0].signal.aborted && c.closed,
      "native closure aborts idle device",
    );
  } finally {
    binding.close();
    g.close();
  }
  return {
    fixtureOnly: true,
    nativeAndroidRuntime: false,
    physicalAndroid: false,
    optionalBackendInstalled: false,
    realMessageChannel: true,
    readyHandshake: true,
    tokenArmRequired: true,
    forgedTokenIgnored: true,
    noSetupOutput: true,
    rawReceiptPreserved: true,
    nativeClosureAbortsOwner: true,
    canonicalPortIdentity: true,
  };
}
