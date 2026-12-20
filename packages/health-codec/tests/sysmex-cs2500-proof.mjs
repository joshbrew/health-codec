/** Portable synthetic proof; no manufacturer example, recording, patient or device connection. */
export async function proveCs2500(load, loadApi, loadAstm) {
  const {
    parseSysmexCs2500Message: parse,
    sysmexCs2500Results: results,
    sysmexCs2500Calibrations: calibrations,
    sysmexCs2500ReagentLots: lots,
    sysmexCs2500Device,
    sysmexCs2500PlateletResults,
  } = await load();
  const text =
    "H|\\^&|||CS-2500^synthetic^00001^^^DEMO^BV981798||||||||E1394-97\rP|1\rO|1||000001^01^    SYNTHETIC-1^B||R||||||Q\rR|1|^^^041^TEST^100.00^9^^R^^2|----.-|sec||A^[" +
    String.fromCharCode(0x81) +
    " synthetic error]||S||||\rC|1|I|CAL^041^^0000003^|I\rC|2|I|LOT^040^FIRST^000001\\SECOND^000002|I\rL|1|N\r";
  const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0)),
    m = parse(bytes),
    r = results(m)[0],
    c = calibrations(m)[0],
    l = lots(m)[0];
  const check = (v) => {
    if (!v) throw Error("CS-2500 portable proof failed");
  };
  check(
    r.native.value.raw === "----.-" &&
      r.native.status.raw === "S" &&
      r.native.completedTime.raw === "",
  );
  let common;
  if (loadApi && loadAstm) {
    const { createHealthApi, consumeHealthStream } = await loadApi(),
      { encodeAstmFrame } = await loadAstm();
    const frames = text
      .split("\r")
      .filter(Boolean)
      .map((r, i) =>
        encodeAstmFrame(
          (i + 1) % 8,
          Uint8Array.from(r + "\r", (c) => c.charCodeAt(0)),
          "final",
          63993,
        ),
      );
    const capture = Uint8Array.of(5, ...frames.flatMap((f) => [...f]), 4);
    let reads = 0,
      writes = 0,
      closes = 0;
    const port = {
      closed: false,
      ready: Promise.resolve(),
      async read() {
        reads++;
        return {
          bytes: Uint8Array.of(...capture, ...capture),
          receivedTimeMs: 123,
        };
      },
      async write() {
        writes++;
      },
      async close() {
        this.closed = true;
        closes++;
        return { forced: false };
      },
    };
    const lab = createHealthApi({
      lab: sysmexCs2500Device({
        source: {
          targetUserId: "synthetic-owner",
          connectionId: "feed",
          deviceId: "selected-cs2500",
          transport: "serial",
        },
        mode: "passive-tap",
        openPort: () => port,
      }),
    }).device("lab");
    let cancelled = false;
    try {
      await lab.start({ signal: AbortSignal.abort() });
    } catch (e) {
      cancelled = e.code === "aborted";
    }
    check(cancelled);
    await lab.start({ signal: new AbortController().signal });
    check(lab.api.connection().api.port() === port);
    const connection = lab.api.connection();
    const first = await lab.getEvents();
    check(
      first.status === "ok" &&
        first.raw.message === first.data.events &&
        first.data.events.records[5].kind === "reagent-lot-comment",
    );
    await consumeHealthStream(lab.stream("events"), async (r) => {
      check(r.status === "ok");
      return false;
    });
    check(reads === 1 && writes === 0 && closes === 0);
    await lab.disconnect();
    check(lab.api.lastCloseResult.forced === false && closes === 1);
    check(
      connection.stats().application.capacityBytes === 0 &&
        connection.stats().transport.wire.capacityBytes === 0,
    );
    common = {
      singleCursor: true,
      noPrefetch: true,
      nativePortRetained: true,
      awaitedCallback: true,
      zeroWrites: true,
      confirmedCleanup: true,
      scratchReleased: true,
      startupCancellation: true,
    };
  }
  check(r.sampleKind === "quality-control");
  check(r.native.abnormalFlags.repetitions[0][1].charCodeAt(1) === 0x81);
  check(
    c.calibrationId === "0000003" &&
      l.reagents.length === 2 &&
      l.reagents[1].lot === "000002",
  );
  check(
    m.records[5].parentRecordIndex === 2 &&
      m.records[4].parentRecordIndex === 3,
  );
  check(r.native === m.records[3].native);
  check(
    m.original.raw.length === bytes.length &&
      m.original.raw.every((v, i) => v === bytes[i]),
  );
  const ousProfile = "sysmex-cs2500-ous-3.02-e1394-97",
    ousText =
      text.split("\r").slice(0, 3).join("\r") +
      "\rR|1|^^^^~APAL^^A|  12.1|||||||||20261101020202\rR|1|^^^^Superimpose|PNG&R&synthetic.Png|||||||||20261101030303\rL|1|N\r";
  const ousBytes = Uint8Array.from(ousText, (c) => c.charCodeAt(0)),
    ous = parse(ousBytes, { profile: ousProfile }),
    platelets = sysmexCs2500PlateletResults(ous);
  check(
    platelets.length === 2 &&
      platelets[0].reference.scope === "sample-calculation" &&
      platelets[0].result.test.code === "" &&
      platelets[1].documentedTime === "image-created",
  );
  if (loadApi && loadAstm) {
    const { createHealthApi } = await loadApi(),
      { encodeAstmFrame } = await loadAstm();
    let closed = false,
      reads = 0;
    const frames = ousText
      .split("\r")
      .filter(Boolean)
      .map((r, i) =>
        encodeAstmFrame(
          (i + 1) % 8,
          Uint8Array.from(r + "\r", (c) => c.charCodeAt(0)),
          "final",
          63993,
        ),
      );
    const port = {
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      async close() {
        closed = true;
        return { forced: false };
      },
      async read() {
        reads++;
        return {
          bytes: Uint8Array.of(5, ...frames.flatMap((f) => [...f]), 4),
          receivedTimeMs: 123,
        };
      },
    };
    const lab = createHealthApi({
      lab: sysmexCs2500Device({
        profile: ousProfile,
        mode: "passive-tap",
        source: {
          targetUserId: "synthetic-owner",
          connectionId: "ous",
          deviceId: "selected-cs2500",
          transport: "serial",
        },
        openPort: () => port,
      }),
    }).device("lab");
    await lab.start({});
    const r = await lab.getEvents();
    check(
      r.status === "ok" &&
        r.data.events.profile === ousProfile &&
        sysmexCs2500PlateletResults(r.data.events).length === 2 &&
        reads === 1,
    );
    await lab.disconnect();
    check(lab.api.lastCloseResult.forced === false);
  }
  return {
    typedNative: true,
    rawBytes: true,
    partialMaskedQc: true,
    exactIsoOctets: true,
    calibrationAndRepeatedLots: true,
    ous: {
      explicitProfile: true,
      codeLessLevels: true,
      rawCurveReferences: true,
      commonDevice: !!loadApi,
    },
    ...(common ? { common } : {}),
    deviceOpened: false,
    optionalBackendsInstalled: 0,
  };
}
