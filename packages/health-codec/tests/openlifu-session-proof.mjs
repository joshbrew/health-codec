import {
  packet,
  portFixture,
  source,
  float,
} from "./openlifu-session-fixture.mjs";
/** Portable original fake-port proof,run in actual browser worker and offline core-only installation. */
export async function proveOpenLifuSession(load, loadApi) {
  const { connectOpenLifu, openLifuDevice } = await load(),
    { createHealthApi } = await loadApi();
  let callbacks = 0;
  const p = portFixture((b, push) => {
    const id = b[1] * 256 + b[2];
    push(
      new Uint8Array([
        ...packet(0, 9, new Uint8Array(), 0xe4),
        ...packet(id, b[4], float(1.0000001192092896)),
      ]),
      88,
    );
  });
  const c = await connectOpenLifu({
    component: "console",
    source,
    openPort: () => p,
    onPacket: async () => {
      callbacks++;
      await Promise.resolve();
    },
  });
  if (p.reads || p.writes.length) throw Error("Eager I/O");
  const r = await c.query("voltage");
  if (
    r.observation.value !== 1.0000001192092896 ||
    r.receivedTimeMs !== 88 ||
    r.receivedPacketIndex !== 1 ||
    callbacks !== 2 ||
    r.request.command !== 0x32 ||
    !(r.request.raw instanceof Uint8Array)
  )
    throw Error("Native query/ownership");
  const close = await c.close();
  if (close.forced || c.stats().capacityBytes !== 0)
    throw Error("Native cleanup");
  const q = portFixture((b, push) =>
    push(packet(b[1] * 256 + b[2], b[4], float(31.125))),
  );
  const d = createHealthApi({
    probe: openLifuDevice(
      { component: "console", source, openPort: () => q },
      { temperature: "primary" },
    ),
  }).device("probe");
  await d.start({});
  const common = await d.getTemperature();
  if (
    common.status !== "ok" ||
    common.data.temperature.value !== 31.125 ||
    common.raw.request.command !== 0x37 ||
    d.api.connection().api.port().nativeTool() !== 17
  )
    throw Error("Common getters/native API");
  await d.disconnect();
  if (q.closes !== 1) throw Error("Common cleanup");
  return {
    demandDrivenNativeQueries: true,
    awaitedCallbacks: true,
    commonTemperature: true,
    nativePortPreserved: true,
    typedRawBytes: true,
    unroundedFloat: true,
    cleanClose: true,
    deviceOpened: false,
    optionalBackends: 0,
  };
}
