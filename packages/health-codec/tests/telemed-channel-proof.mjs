/** Original portable synthetic worker/offline proof. */
export async function proveTelemedChannel(load, loadApi) {
  const { openTelemedChannel, telemedChannelDevice } = await load(),
    { createHealthApi } = await loadApi();
  // Custom/no beam-vector metadata,one channel/sample/beam,zero subframe tables.
  const bytes = new Uint8Array(96),
    d = new DataView(bytes.buffer);
  bytes.set(new TextEncoder().encode("CH0001"));
  [0, 25, 1, 1, 1, 16, 2, 0, 0, 0, 1, 0].forEach((n, i) =>
    d.setInt32(6 + i * 4, n, true),
  ); // Header54+aperture20+channel16=90.
  // Correct whole-file size is92,not96;all record tables remain zero-valued.
  const recordingBytes = bytes.slice(0, 92);
  new DataView(recordingBytes.buffer).setInt16(90, -32768, true);
  const source = {
    size: 92,
    read: async (o, n) => recordingBytes.slice(o, o + n),
    customTool: () => 7,
  };
  const file = await openTelemedChannel(source);
  if (file.stats().framesRead !== 0 || file.api.source().customTool() !== 7)
    throw Error("Lazy concrete source");
  const f = (await file.read()).frame;
  if (
    f.samples[0] !== -32768 ||
    f.raw.buffer !== f.samples.buffer ||
    file.header.native.SubFramesNumber !== 0 ||
    "timestamp" in f
  )
    throw Error("Native layout/clock");
  await file.close();
  let closed = 0;
  const device = createHealthApi({
    p: telemedChannelDevice({
      open: () => ({
        input: recordingBytes,
        close() {
          closed++;
        },
      }),
    }),
  }).device("p");
  await device.start({});
  if ((await device.getProfile()).data.profile.format !== "CH0001")
    throw Error("Profile");
  const r = await device.getImaging();
  if (
    r.status !== "ok" ||
    r.data.imaging.samples[0] !== -32768 ||
    r.raw.done !== true
  )
    throw Error("Generic imaging");
  await device.disconnect();
  if (closed !== 1) throw Error("Owned close");
  return {
    nativeMetadata: true,
    signed16: true,
    lazySetup: true,
    concreteSourceTools: true,
    commonImagingAndProfile: true,
    rawSampleViews: true,
    noInventedClock: true,
    cachedFrames: 0,
    cleanClose: true,
    vendorSdk: false,
    physicalHardware: false,
  };
}
