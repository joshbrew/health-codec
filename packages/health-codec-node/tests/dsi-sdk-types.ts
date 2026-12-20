import {
  inspectDsiSdkRuntime,
  type DsiSdkExport,
  type DsiSdkRuntimeOptions,
  DsiSdkNativeError,
} from "health-codec-node/dsi/sdk";
declare const options: DsiSdkRuntimeOptions;
async function hints() {
  const report = await inspectDsiSdkRuntime(options);
  const names: readonly DsiSdkExport[] = report.availableExports;
  const bytes: Uint8Array = report.apiVersionBytes;
  const accepted: false = report.installedBinaryAbiAccepted;
  const handleOpened: false = report.close.deviceOpened;
  // @ts-expect-error A symbol inventory does not create callable native controls.
  report.startAcquisition();
  // @ts-expect-error Export names are concrete reviewed literals.
  const unknown: DsiSdkExport = "DSI_Invented";
  // @ts-expect-error No default expected runtime version.
  await inspectDsiSdkRuntime({
    pythonExecutable: "path",
    libraryPath: "path",
    librarySha256: "hash",
  });
  const error = new DsiSdkNativeError("deadline");
  const exited: boolean | undefined = error.close?.processExited;
  void [names, bytes, accepted, handleOpened, unknown, exited];
}
void hints;
