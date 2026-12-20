/** Shared source workflow used in a real browser worker and a separately installed package. */
export async function runProof({ entry, apiEntry, fixture: fixturePath }) {
  const { bhapticsDevice } = await import(entry),
    { createHealthApi } = await import(apiEntry),
    { fixture, login, options, dot } = await import(fixturePath);
  const { sdk, state } = fixture();
  sdk.customDiagnostic = async () => ({ code: 7 });
  const definition = bhapticsDevice(options(sdk)),
    api = createHealthApi({ suit: definition }),
    suit = api.device("suit");
  await suit.start(login);
  const devices = await suit.getDevices(),
    mapping = await suit.command("mappings"),
    played = await suit.command("play", dot);
  const raw =
    devices.status === "ok" &&
    typeof devices.raw === "string" &&
    devices.data.devices[0].extension.raw === true;
  const native = await definition.api.connection().api.sdk.customDiagnostic();
  const stopped = await suit.command("stop", {
    requestId: played.data.requestId,
  });
  await api.close();
  const receipt = definition.api.lastCloseResult;
  if (
    !raw ||
    mapping.data.data[0].eventTime !== 100 ||
    played.data.requestId !== 0 ||
    native.code !== 7 ||
    stopped.data[0].playing !== false ||
    receipt.forced ||
    state.calls.some((c) => c.name === "stop_all")
  )
    throw Error("bHaptics workflow proof failed");
  return {
    commonWorkflow: true,
    rawJsonPreserved: true,
    nativeExtensions: true,
    scopedStop: true,
    confirmedSdkCleanup: true,
    optionalBackendImported: false,
    vendorRuntimeExecuted: false,
    physicalOutput: false,
  };
}
