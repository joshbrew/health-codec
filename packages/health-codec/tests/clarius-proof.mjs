import {
  clariusRawFixture as fixture,
  clariusRangeSource as source,
} from "./clarius-fixture.mjs";
/** Original browser/offline package proof;synthetic recordings,never a Clarius runtime. */
export async function proveClarius(load, loadApi) {
  const { openClariusRaw, clariusRawDevice } = await load(),
    { createHealthApi } = await loadApi();
  const s = source(fixture({ width: 4 }));
  s.nativeTool = () => 7;
  const c = await openClariusRaw(s, { kind: "iq" });
  if (s.reads.length !== 1 || s.reads[0][1] !== 20)
    throw Error("Eager frame read");
  const r = await c.read();
  if (
    !(r.frame.samples instanceof Int16Array) ||
    r.frame.samples.buffer !== r.frame.raw.buffer ||
    r.frame.timestampNs !== 9007199254740993n ||
    c.api.source().nativeTool() !== 7
  )
    throw Error("Native frame/type/clock");
  await c.seek(2);
  if ((await c.read()).frame.index !== 2 || !(await c.read()).done)
    throw Error("Finite random access");
  await c.close();
  const blob = new Blob([fixture({ width: 1 })]);
  const d = createHealthApi({
    scan: clariusRawDevice({ kind: "envelope", open: () => ({ input: blob }) }),
  }).device("scan");
  await d.start({});
  const image = await d.getImaging();
  if (
    image.status !== "ok" ||
    !(image.data.imaging.samples instanceof Uint8Array) ||
    image.raw.frame !== image.data.imaging
  )
    throw Error("Common imaging");
  await d.disconnect();
  return {
    nativeRawFrames: true,
    ownedTypedViews: true,
    nativeBigintTimestamps: true,
    lazyHeaderOnlySetup: true,
    randomAccess: true,
    commonImaging: true,
    cleanClose: true,
    deviceOpened: false,
    hardwareSdkImported: false,
    optionalBackends: 0,
  };
}
