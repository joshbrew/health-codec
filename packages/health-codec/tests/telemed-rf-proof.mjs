/** Original portable RF0004 fixture:two changing records,planar I/Q and uint32 clocks. */
export function telemedRfProofBytes() {
  const records = [];
  for (const [rows, samples] of [
    [2, 3],
    [1, 2],
  ]) {
    const header = 44 + rows * 16,
      payload = rows * samples * 4,
      raw = new Uint8Array(header + payload),
      d = new DataView(raw.buffer);
    [0, header, payload, 4, 7500000, 5251, samples, rows, 25, 32, -7].forEach(
      (n, i) => d.setInt32(i * 4, n, true),
    );
    for (let r = 0; r < rows; r++) {
      d.setInt32(44 + r * 12, -r - 1, true);
      d.setUint32(44 + rows * 12 + r * 4, r ? 0x80000000 : 0xffffffff, true);
    }
    for (let i = 0; i < rows * samples * 2; i++)
      d.setInt16(header + i * 2, i === 0 ? -32768 : i, true);
    records.push(raw);
  }
  const bytes = new Uint8Array(6 + records.reduce((n, r) => n + r.length, 0));
  bytes.set(new TextEncoder().encode("RF0004"));
  let at = 6;
  for (const r of records) {
    bytes.set(r, at);
    at += r.length;
  }
  return bytes;
}
export async function proveTelemedRf(load, loadApi) {
  const { openTelemedRf, telemedRfDevice } = await load(),
    { createHealthApi } = await loadApi(),
    bytes = telemedRfProofBytes();
  const source = {
    size: bytes.length,
    read: async (o, n) => bytes.slice(o, o + n),
    customTool: () => 7,
  };
  const file = await openTelemedRf(source);
  if (file.stats().framesRead !== 0 || file.api.source().customTool() !== 7)
    throw Error("Lazy concrete source");
  const f = (await file.read()).frame;
  if (
    f.kind !== "iq" ||
    f.i[0] !== -32768 ||
    f.q[0] !== 6 ||
    f.header.rowTimestamps[0] !== 0xffffffff ||
    f.header.rowTimestampUnit !== "unresolved" ||
    f.raw.buffer !== f.samples.buffer ||
    "timestamp" in f
  )
    throw Error("Native planes/clock");
  const second = await file.readFrame(1);
  if (
    second.shape[1] !== 1 ||
    second.shape[2] !== 2 ||
    file.stats().nextFrame !== 1
  )
    throw Error("Changing positional layout");
  await file.seek(0);
  if ((await file.read()).frame.index !== 0) throw Error("Seek");
  await file.close();
  let closed = 0;
  const device = createHealthApi({
    p: telemedRfDevice({
      open: () => ({
        input: bytes,
        close() {
          closed++;
        },
      }),
    }),
  }).device("p");
  await device.start({});
  if ((await device.getProfile()).data.profile.format !== "RF0004")
    throw Error("Profile");
  let count = 0;
  for await (const r of device.stream("imaging")) {
    if (r.status !== "ok" || r.data.imaging.kind !== "iq")
      throw Error("Common imaging");
    count++;
  }
  if (count !== 2 || device.api.connection().stats().cachedFrames !== 0)
    throw Error("Finite demand stream");
  await device.disconnect();
  if (closed !== 1) throw Error("Owned close");
  return {
    nativeMetadata: true,
    planarIq: true,
    unsignedClocks: true,
    changingLayout: true,
    lazySetup: true,
    concreteSourceTools: true,
    commonImagingAndProfile: true,
    rawSampleViews: true,
    noInventedClock: true,
    cachedFrames: 0,
    cachedIndexEntries: 0,
    cleanClose: true,
    vendorSdk: false,
    physicalHardware: false,
  };
}
