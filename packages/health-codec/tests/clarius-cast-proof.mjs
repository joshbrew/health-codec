/** Original synthetic callback proof. No vendor runtime or physical probe is used. */
export async function proveClariusCast(load, loadApi) {
  const {
      captureClariusCastEvent,
      clariusCastDevice,
      clariusCastSourceDevice,
    } = await load(),
    { createHealthApi } = await loadApi();
  const position = {
    tm: 9007199254740993n,
    gx: 1,
    gy: 2,
    gz: 3,
    ax: NaN,
    ay: 5,
    az: 6,
    mx: 7,
    my: 8,
    mz: 9,
    qw: 2,
    qx: 3,
    qy: 4,
    qz: 5,
  };
  let callbacks,
    closed = 0;
  const definition = clariusCastDevice({
    connect: async (_input, cb) => {
      callbacks = cb;
      return {
        headerVersion: "13.1.0",
        closed: false,
        nativeTool: () => 13,
        close() {
          closed++;
        },
      };
    },
  });
  const device = createHealthApi({ probe: definition }).device("probe");
  await device.start({});
  callbacks.newImuDataFn(position);
  position.qw = 99;
  const r = await device.getEvents();
  if (
    r.status !== "ok" ||
    r.data.events.position.tm !== 9007199254740993n ||
    r.raw.position.qw !== 2 ||
    !Number.isNaN(r.raw.position.ax)
  )
    throw Error("Native callback ownership");
  callbacks.newImuDataFn(position);
  const m = await device.getMagnetometer();
  if (
    m.status !== "ok" ||
    m.data.magnetometer.unit !== "earth-field-normalized"
  )
    throw Error("Native header units");
  const bytes = new Uint8Array([7, 9]),
    frame = {
      kind: "spectral",
      data: bytes,
      info: {
        lines: 1,
        samples: 2,
        bitsPerSample: 8,
        period: 0.1,
        micronsPerSample: 2,
        velocityPerSample: 0.3,
        pw: 1,
      },
    };
  const copy = captureClariusCastEvent(frame);
  bytes.fill(0);
  if (copy.data[0] !== 7 || "tm" in copy.info)
    throw Error("Spectral ownership/clock");
  if (
    device.api.connection().nativeTool() !== 13 ||
    device.api.bufferStats().retainedReadings !== 0
  )
    throw Error("Native tools/ring");
  await device.disconnect();
  if (closed !== 1) throw Error("Native cleanup");
  let demands = 0,
    pullCloses = 0;
  const pull = createHealthApi({
    source: clariusCastSourceDevice({
      connect: async () => ({
        headerVersion: "13.1.0",
        closed: false,
        read: async () => {
          demands++;
          return { kind: "imu", position };
        },
        close() {
          pullCloses++;
        },
      }),
    }),
  }).device("source");
  await pull.start({});
  if (demands !== 0) throw Error("Unexpected prefetch");
  const gyro = await pull.getGyroscope();
  if (
    gyro.status !== "ok" ||
    gyro.data.gyroscope.unit !== "rad/s" ||
    demands !== 1
  )
    throw Error("Demand-driven source");
  await pull.disconnect();
  if (pullCloses !== 1) throw Error("Pull-source cleanup");
  return {
    nativeBigintAndNaN: true,
    callbackSnapshot: true,
    spectralHasNoInventedClock: true,
    commonAxes: true,
    concreteNativeTools: true,
    cachedHistory: 0,
    cleanClose: true,
    demandDrivenSource: true,
    hardwareSdkImported: false,
    physicalProbe: false,
  };
}
