export async function proveWebXr(load, common, fixture, ordinary) {
  const { webXrHapticsDevice, connectWebXrHaptics } = await load(),
    { createHealthApi } = await common(),
    { webXrFixture } = await fixture(),
    check = (v, n) => {
      if (!v) throw Error(n);
    };
  for (const kind of ["pulse", "effect"]) {
    const f = webXrFixture(),
      d = webXrHapticsDevice(
        kind,
        kind === "pulse" ? f.pulseOptions : f.options,
      );
    check(f.calls.length === 0 && f.listeners === 0, "inert");
    const h = createHealthApi({ feedback: d }).device("feedback");
    await h.start({});
    check(f.calls.length === 0, "setup output");
    const p = await h.getProfile();
    check(
      p.status === "ok" &&
        p.raw === f.inputSource &&
        p.data.profile.gamepad.id === "" &&
        p.data.profile.gamepad.index === -1,
      "raw input",
    );
    const r = await h.command(
      "play",
      kind === "pulse"
        ? { value: 0, duration: 0 }
        : {
            effect: "trigger-rumble",
            parameters: { duration: 0, leftTrigger: 0, rightTrigger: 1 },
          },
    );
    check(
      r.status === "ok" &&
        r.data.raw === (kind === "pulse" ? true : "complete"),
      "native results",
    );
    const owner = h.api.connection();
    check(
      owner.api.session === f.session &&
        owner.api.inputSource === f.inputSource,
      "borrowed identity",
    );
    if (kind === "pulse")
      check(owner.stats().ownedEffectMayBeActive, "pulse not completion");
    await h.command("stop");
    await h.disconnect();
    check(
      f.sessionEnds === 0 &&
        f.listeners + f.events.count === 0 &&
        h.api.lastCloseResult.forced === false,
      "borrowed cleanup",
    );
  }
  const f = webXrFixture(),
    other = await ordinary(),
    g = other.connectGamepadHaptics({
      index: 0,
      targetUserId: "participant",
      connectionId: "ordinary",
      environment: {
        navigator: {
          getGamepads: () => [
            { ...f.pad, id: "ordinary", index: 0, mapping: "standard" },
          ],
        },
        events: f.events,
        document: f.document,
      },
    });
  let busy = false;
  try {
    connectWebXrHaptics("effect", f.options);
  } catch (e) {
    busy = e.code === "busy";
  }
  check(busy, "one lease pool");
  await g.close();
  const c = connectWebXrHaptics("effect", f.options);
  f.visibility("visible-blurred");
  check(c.closed, "XR visibility");
  await c.close();
  return {
    inertRegistration: true,
    setupHasNoOutput: true,
    explicitPulseAndEffect: true,
    nativeBooleanAndEnumDistinct: true,
    anonymousIdentityAndRawInput: true,
    borrowedSessionNeverEnded: true,
    sessionVisibilityAndCleanup: true,
    oneSharedActuatorLeasePool: true,
    optionalBackendsInstalled: false,
    physicalXr: false,
  };
}
