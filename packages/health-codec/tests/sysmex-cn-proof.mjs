/** Portable original synthetic proof for browser module worker and installed package. */
export async function proveCn(load, loadApi, loadAstm) {
  const {
    parseSysmexCnMessage,
    sysmexCnResults,
    sysmexCnComments,
    sysmexCnDevice,
    sysmexCnResultViews,
  } = await load();
  const record = (t, n, v) => {
    const a = Array(n).fill("");
    a[0] = t;
    for (const [p, x] of Object.entries(v)) a[p - 1] = x;
    return a.join("|") + "\r";
  };
  let finalRaw;
  for (const model of ["CN-3000", "CN-6000", "CN-3500", "CN-6500"]) {
    const text =
      record("H", 14, {
        2: "\\^&",
        5: model + "^00-30^00001^^^synthetic^SITE",
        13: "E1394-97",
      }) +
      record("P", 6, { 2: "1", 5: "SYNTHETIC" }) +
      record("O", 12, {
        2: "1",
        4: "000001^01^       ID^B^E^M^0001",
        12: "N",
      }) +
      record("R", 14, {
        2: "1",
        3: "^^^991^Native count^^9",
        4: "12345678901234567890",
        5: "",
        9: "S",
        13: "",
      }) +
      record("C", 5, {
        2: "1",
        3: "I",
        4: "CAL^992^20260101^0000001^CALLOT",
        5: "I",
      }) +
      record("C", 5, { 2: "2", 3: "I", 4: "LOT^990^A^^C", 5: "I" }) +
      record("C", 5, {
        2: "3",
        3: "I",
        4: "QC^990^202610310201^^LOT1\\QC^990^202610300159^^LOT2",
        5: "I",
      }) +
      record("L", 3, { 2: "1", 3: "N" });
    const raw = Uint8Array.from(text, (c) => c.charCodeAt(0)),
      m = parseSysmexCnMessage(raw, { model }),
      r = sysmexCnResults(m)[0],
      comments = sysmexCnComments(m);
    if (
      m.model !== model ||
      r.native.value.raw !== "12345678901234567890" ||
      r.native.completedTime.raw !== "" ||
      comments.length !== 4 ||
      comments[0].calibratorLot !== "CALLOT" ||
      comments[1].lots.join(",") !== "A,,C" ||
      comments[3].controlLot !== "LOT2" ||
      !m.original.raw.every((b, i) => b === raw[i])
    )
      throw Error("CN proof failed");
    finalRaw = raw;
  }
  const { createHealthApi } = await loadApi(),
    { encodeAstmFrame } = await loadAstm();
  const frames = [];
  let offset = 0;
  for (let i = 0; i < finalRaw.length; i++)
    if (finalRaw[i] === 13) {
      frames.push(
        encodeAstmFrame(
          (frames.length + 1) % 8,
          finalRaw.subarray(offset, i + 1),
          "final",
          64000,
        ),
      );
      offset = i + 1;
    }
  const capture = Uint8Array.of(5, ...frames.flatMap((f) => Array.from(f)), 4);
  const port = {
    ready: Promise.resolve(),
    closed: false,
    reads: 0,
    writes: 0,
    async read() {
      this.reads++;
      if (this.reads > 1) throw Error("extra read");
      return {
        bytes: Uint8Array.of(...capture, ...capture),
        receivedTimeMs: 123,
      };
    },
    async write() {
      this.writes++;
    },
    async close() {
      this.closed = true;
      return { forced: false };
    },
  };
  const lab = createHealthApi({
    lab: sysmexCnDevice({
      model: "CN-6500",
      source: {
        targetUserId: "proof-owner",
        connectionId: "selected-feed",
        deviceId: "configured-cn6500",
        transport: "serial",
      },
      mode: "passive-tap",
      openPort: () => port,
    }),
  }).device("lab");
  await lab.start({});
  if (port.reads !== 0) throw Error("CN prefetched");
  const first = await lab.getEvents(),
    second = await lab.getEvents();
  if (
    first.status !== "ok" ||
    second.status !== "ok" ||
    first.raw.message !== first.data.events ||
    first.data.events.model !== "CN-6500" ||
    sysmexCnComments(first.data.events).length !== 4 ||
    port.reads !== 1 ||
    lab.api.connection().api.port() !== port
  )
    throw Error("CN common feed");
  const connection = lab.api.connection();
  await lab.disconnect();
  if (!port.closed || port.writes !== 0 || lab.api.lastCloseResult.forced)
    throw Error("CN cleanup");
  if (
    connection.stats().application.capacityBytes !== 0 ||
    connection.stats().transport.wire.capacityBytes !== 0
  )
    throw Error("CN scratch retained");
  let opened = 0,
    rejected = false;
  const cancelled = createHealthApi({
    cn: sysmexCnDevice({
      model: "CN-6500",
      source: {
        targetUserId: "proof-owner",
        connectionId: "cancelled",
        deviceId: "configured-cn6500",
        transport: "serial",
      },
      mode: "passive-tap",
      openPort: () => {
        opened++;
        return port;
      },
    }),
  }).device("cn");
  try {
    await cancelled.start({ signal: AbortSignal.abort() });
  } catch {
    rejected = true;
  }
  if (!rejected || opened !== 0) throw Error("CN startup cancellation");
  const views = sysmexCnResultViews(
    parseSysmexCnMessage(
      Uint8Array.from(
        String.fromCharCode(...finalRaw).replace(
          "^^^991^Native count^^9",
          "^^^^~AUC/sec^^9",
        ),
        (c) => c.charCodeAt(0),
      ),
      { model: "CN-6500" },
    ),
  );
  if (
    views[0]?.kind !== "platelet-evaluation" ||
    views[0].reference.unit !== "%"
  )
    throw Error("CN view");
  return {
    selectedModels: 4,
    typedNative: true,
    largeCountPreserved: true,
    repeatedQcControls: true,
    plainReagentLots: true,
    rawBytes: true,
    resultViews: true,
    common: {
      singleCursor: true,
      noPrefetch: true,
      nativePortRetained: true,
      zeroWrites: true,
      confirmedCleanup: true,
      scratchReleased: true,
      startupCancellation: true,
    },
    deviceOpened: false,
    optionalBackendsInstalled: 0,
  };
}
