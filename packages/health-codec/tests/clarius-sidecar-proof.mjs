/** Original synthetic browser/offline proof;no published recordings or YAML runtime dependency. */
export async function proveClariusSidecars(load, loadApi) {
  const {
      parseClariusMetadata,
      parseClariusImu,
      openClariusSidecar,
      clariusSidecarDevice,
    } = await load(),
    { createHealthApi } = await loadApi();
  const m = parseClariusMetadata(
    "sampling rate: 60 MHz\nsize: {sample size: 2 bytes}\ntgc: {0mm, 30dB}{4cm, 32dB}\n",
  );
  if (
    m.quantities["sampling rate"].unit !== "MHz" ||
    m.nominalTgc[1].depth.unit !== "cm"
  )
    throw Error("Native quantity conversion");
  const text =
    "timestamp: 9007199254740993\naccelerometer x: 1\nmagnetometer x: 0.5\norientation: {q0: 2, q1: 0, q2: 0, q3: 0}\nstationary: false\n";
  const i = parseClariusImu(text);
  if (
    i.timestampNs !== 9007199254740993n ||
    i.native.orientation.q0 !== 2 ||
    i.magnetometer.unit !== "unresolved"
  )
    throw Error("Native IMU");
  const c = await openClariusSidecar(
    "imu",
    new Blob([text + "---\r\n" + text]),
    { chunkBytes: 1 },
  );
  let n = 0;
  for (;;) {
    const r = await c.read();
    if (r.record) n++;
    if (r.done) break;
  }
  if (n !== 2 || c.stats().cachedRecords !== 0) throw Error("Lazy finite IMU");
  await c.close();
  const d = createHealthApi({
    imu: clariusSidecarDevice("imu", { open: () => ({ input: text }) }),
  }).device("imu");
  await d.start({});
  const r = await d.getMagnetometer();
  if (
    r.status !== "ok" ||
    r.data.magnetometer.unit !== "unresolved" ||
    r.raw.record.native.stationary !== false
  )
    throw Error("Common axes");
  await d.disconnect();
  return {
    nativeMetadataAndUnits: true,
    completeImuFields: true,
    exactBigintTimestamps: true,
    unresolvedUnitsExplicit: true,
    oneByteChunks: true,
    commonAxes: true,
    cachedRecords: 0,
    cleanClose: true,
    deviceOpened: false,
    hardwareSdkImported: false,
    yamlBackend: false,
  };
}
