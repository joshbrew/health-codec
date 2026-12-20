export async function runProof({
  entry,
  apiEntry,
  wireEntry,
  fixture: fixturePath,
}) {
  const { createSenseGloveHost, senseGloveDevice } = await import(entry),
    { createHealthApi } = await import(apiEntry),
    { fixture } = await import(fixturePath),
    wire = await import(wireEntry);
  const { rpc, state } = fixture(),
    host = createSenseGloveHost(rpc),
    definition = senseGloveDevice({ host, model: "nova2" }),
    api = createHealthApi({ glove: definition }),
    glove = api.device("glove");
  await glove.start({ deviceId: "nova2-right", hand: "right" });
  const reading = await glove.getActivity(),
    raw = reading.raw;
  const cloned = structuredClone(raw);
  const transported = wire.decodeHealthWire(wire.encodeHealthWire(raw));
  if (
    !Number.isNaN(transported.sensors.value.imuRotation.x) ||
    transported.rawSensor.value[2] !== 255
  )
    throw Error("Lossless wire data fidelity");
  if (
    !Number.isNaN(cloned.sensors.value.imuRotation.x) ||
    cloned.rawSensor.value[2] !== 255
  )
    throw Error("Native data fidelity");
  const stream = glove.stream("activity", { intervalMs: 1 });
  await stream.next();
  const before = state.calls.length;
  await Promise.resolve();
  if (state.calls.length !== before) throw Error("Unexpected prefetch");
  await stream.return();
  const output = await glove.command("output", {
    holdMs: 200,
    forceLevels: [0, 0.2, 0.4, 0.6, 0.8],
    squeezeLevel: 0.1,
  });
  const native = await definition.api
    .connection()
    .api.host.rpc.customDiagnostic();
  await api.close();
  if (
    !output.data.accepted ||
    native.code !== 7 ||
    definition.api.lastCloseResult.forced
  )
    throw Error("Common/native/close workflow");
  return {
    commonWorkflow: true,
    model: "nova2",
    nativeExtensions: true,
    typedBytesPreserved: true,
    nonfinitePreserved: true,
    losslessWire: true,
    streamBackpressure: true,
    softwareCleanup: true,
    optionalBackendImported: false,
    vendorRuntimeExecuted: false,
    physicalOutput: false,
  };
}
