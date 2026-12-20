export async function proveCapacitorHaptics(load, common, fixture) {
  const { connectCapacitorHaptics, capacitorHapticsDevice } = await load(),
    { createHealthApi } = await common(),
    { capacitorHapticsFixture, deferred } = await fixture(),
    check = (v, n) => {
      if (!v) throw Error(n);
    };
  const ack = { ack: 0 },
    f = capacitorHapticsFixture({ raw: ack }),
    d = capacitorHapticsDevice(f.options);
  check(f.calls.length === 0 && f.listeners === 0, "inert");
  const h = createHealthApi({ phone: d }).device("phone");
  await h.start({});
  check(f.calls.length === 0, "setup output");
  const p = await h.getProfile();
  check(
    p.status === "ok" &&
      p.raw === f.plugin &&
      p.data.profile.capabilities.physicalStop === false,
    "raw profile",
  );
  for (const kind of ["impact", "notification", "vibrate"]) {
    const r = await h.command("play", { kind });
    check(
      r.status === "ok" && r.data.raw === ack && r.data.outcome === "resolved",
      "raw ack",
    );
  }
  await h.command("selectionStart");
  await h.command("selectionChanged");
  await h.disconnect();
  check(
    f.calls.at(-1).method === "selectionEnd" && f.calls.length === 6,
    "full six methods",
  );
  check(
    h.api.lastCloseResult.outputStop === "unsupported" &&
      h.api.lastCloseResult.selectionEnd === "resolved" &&
      f.listeners === 0,
    "selection cleanup",
  );
  check(d.commands.stop === undefined, "no fake stop");
  const start = deferred(),
    g = capacitorHapticsFixture({
      run: (method) =>
        method === "selectionStart" ? start.promise : Promise.resolve(),
    }),
    owner = await connectCapacitorHaptics({ ...g.options, closeTimeoutMs: 5 }),
    pending = owner.selectionStart(),
    failed = pending.then(
      () => false,
      (e) => e.code === "closed",
    ),
    close = owner.close();
  check(await failed, "delivery fence");
  check(
    (await close).forced === true && g.calls.length === 1,
    "late start quarantine",
  );
  start.resolve();
  for (let i = 0; i < 100 && !owner.stats().leaseReleased; i++)
    await new Promise((r) => setTimeout(r, 0));
  check(
    owner.stats().leaseReleased && g.calls.at(-1).method === "selectionEnd",
    "late cleanup",
  );
  return {
    inertRegistration: true,
    setupHasNoOutput: true,
    allSixMethods: true,
    rawAcknowledgementsAndPlugin: true,
    noPhysicalStopInvented: true,
    selectionCleanupDistinct: true,
    lateSelectionQuarantined: true,
    ownedCleanup: true,
    optionalBackendsInstalled: false,
    physicalCapacitor: false,
  };
}
