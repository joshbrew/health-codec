import { createHealthApi } from "health-codec/api";
import {
  clariusCastNativeDevice,
  inspectClariusCast,
  openClariusCast,
  type ClariusCastNativeOptions,
} from "health-codec-node/clarius";
declare const options: ClariusCastNativeOptions;
async function hints() {
  const { signal, ...pinned } = options;
  const probe = createHealthApi({
    scan: clariusCastNativeDevice(pinned),
  }).device("scan");
  await probe.start({});
  const imaging = await probe.getImaging();
  if (imaging.status === "ok" && imaging.data.imaging.kind === "raw") {
    const t: bigint = imaging.raw.kind === "raw" ? imaging.raw.info.tm : 0n;
    const hz: number = imaging.data.imaging.info.samplingRate;
    void [t, hz];
  }
  const native = probe.api.connection();
  const f: number = (await native.probeInfo()).frequency;
  const n: number = (await native.status()).reservedBytes;
  const offset: number =
    native.runtime.structures.CusInitParams.offsets.newImageReadyFn;
  void [f, n, offset];
  // @ts-expect-error A remote common setup cannot retarget the endpoint.
  probe.start({ address: "other" });
  // @ts-expect-error Receive acquisition does not invent an unimplemented control method.
  native.setParameter("depth", 3);
  // @ts-expect-error Source structs retain exact known fields.
  native.runtime.structures.CusPosInfo.offsets.timestamp;
  const c = await openClariusCast(options);
  const r = await c.close();
  const closed: boolean = r.processExited;
  void closed;
  const info = await inspectClariusCast({
    pythonExecutable: options.pythonExecutable,
    libraryPath: options.libraryPath,
    librarySha256: options.librarySha256,
  });
  const noVersion: null = info.runtime.runtimeVersion;
  void noVersion;
  await probe.disconnect();
}
void hints;
