export async function proveIntersonSource(load, loadApi) {
  const { intersonRfDevice } = await load(),
    { createHealthApi } = await loadApi(),
    data = new Uint8Array(127 * 2048 * 2),
    view = new DataView(data.buffer);
  view.setInt16(0, -32768, true);
  let reads = 0,
    closes = 0;
  const source = {
    format: "simpli-array-sdk2-rf",
    read: async () => {
      const native = {
        ticks: 0xffffffffffffffffn,
        unit: "unresolved",
        status: new Uint16Array([65535]),
      };
      return ++reads === 1
        ? { kind: "event", native }
        : { kind: "rf", data, native, done: reads === 3 };
    },
    close() {
      closes++;
      return { forced: false };
    },
    nativeTool: () => 7,
  };
  const d = createHealthApi({
    scan: intersonRfDevice({
      format: "simpli-array-sdk2-rf",
      open: () => source,
    }),
  }).device("scan");
  await d.start({});
  if ((await d.getProfile()).data.profile.lines !== 127 || reads !== 0)
    throw Error("Lazy profile");
  let frames = 0;
  if ((await d.getEvents()).data.events.kind !== "event")
    throw Error("Native events");
  for await (const r of d.stream("imaging")) {
    if (
      r.status !== "ok" ||
      r.data.imaging.samples[0] !== -32768 ||
      r.raw.native.ticks !== 0xffffffffffffffffn ||
      r.raw.native.status[0] !== 65535 ||
      "timestamp" in r.data.imaging
    )
      throw Error("Owned full RF/native DTO");
    frames++;
  }
  if (
    frames !== 2 ||
    d.api.connection().api.source().nativeTool() !== 7 ||
    d.api.connection().stats().cachedFrames !== 0
  )
    throw Error("Finite source/tools");
  await d.disconnect();
  if (closes !== 1 || d.api.lastCloseResult.forced) throw Error("Cleanup");
  return {
    commonImagingProfileEvents: true,
    finiteDemandStream: true,
    concreteSourceTools: true,
    ownedNativeDto: true,
    unsignedClockPreserved: true,
    noInventedClock: true,
    cachedFrames: 0,
    cleanClose: true,
    vendorSdk: false,
    physicalHardware: false,
  };
}
