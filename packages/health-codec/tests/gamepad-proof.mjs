export async function proveGamepad(load, common, fixture) {
  const { connectGamepadHaptics, gamepadHapticsDevice } = await load(),
    { createHealthApi } = await common(),
    { gamepadFixture, deferred } = await fixture();
  const check = (v, n) => {
    if (!v) throw Error(n);
  };
  const f = gamepadFixture({
      effects: ["dual-rumble", "trigger-rumble", "future"],
    }),
    definition = gamepadHapticsDevice(f.options);
  check(f.reads === 0 && f.calls.length === 0, "inert");
  const api = createHealthApi({ feedback: definition }),
    h = api.device("feedback");
  await h.start({});
  check(f.calls.length === 0, "setup output");
  const profile = await h.getProfile();
  check(
    profile.status === "ok" &&
      profile.raw === f.pad &&
      profile.data.profile.device.timestamp === 0,
    "profile raw",
  );
  check(
    profile.data.profile.actuator.effects.includes("future"),
    "unknown metadata",
  );
  for (const effect of ["dual-rumble", "trigger-rumble"]) {
    const r = await h.command("play", {
      effect,
      parameters: {
        duration: 0,
        ...(effect === "trigger-rumble"
          ? { leftTrigger: 0, rightTrigger: 1 }
          : { strongMagnitude: 0, weakMagnitude: 1 }),
      },
    });
    check(
      r.status === "ok" &&
        r.data.result === "complete" &&
        r.data.raw === "complete",
      "typed receipt",
    );
  }
  const stopped = await h.command("stop");
  check(stopped.status === "ok" && stopped.data.raw === "complete", "reset");
  await h.disconnect();
  check(
    f.events.count + f.document.count === 0 &&
      h.api.lastCloseResult.forced === false,
    "cleanup",
  );
  const p = deferred(),
    g = gamepadFixture({
      play: () => p.promise,
      reset: () => {
        p.resolve("preempted");
        return Promise.resolve("complete");
      },
    }),
    c = connectGamepadHaptics(g.options);
  const play = c.play({ effect: "dual-rumble", parameters: { duration: 10 } });
  const failure = play.then(
    () => false,
    (e) => e.code === "closed",
  );
  const close = c.close();
  check(await failure, "pending close");
  check(
    (await close).forced === false && g.calls.at(-1).operation === "reset",
    "owned stop",
  );
  return {
    inertRegistration: true,
    setupHasNoOutput: true,
    explicitDualAndTrigger: true,
    nativeReceiptsAndRawProfile: true,
    unknownCapabilityMetadata: true,
    pendingPlayFenced: true,
    ownedResetAndCleanup: true,
    optionalBackendsInstalled: false,
    physicalGamepad: false,
  };
}
