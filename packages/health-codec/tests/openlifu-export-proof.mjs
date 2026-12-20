/** Original portable file/worker proof;no upstream source or runtime dependencies. */
export async function proveOpenLifuExports(load, loadApi) {
  const { parseOpenLifuExport, iterateOpenLifuLog, openLifuExportDevice } =
      await load(),
    { createHealthApi } = await loadApi();
  const raw =
    ' {"sequence":{"pulse_count":9007199254740993},"target_constraints":[{"min":-Infinity,"max":Infinity}],"extra":NaN} ';
  const p = parseOpenLifuExport("protocol", raw);
  if (
    p.raw !== raw ||
    p.native.sequence.pulse_count !== 9007199254740993n ||
    p.native.target_constraints[0].min !== -Infinity ||
    !Number.isNaN(p.native.extra)
  )
    throw Error("Lossless native metadata");
  const s = parseOpenLifuExport("solution", "{}", {
      fileName: "dir/s.v2.json",
    }),
    v = parseOpenLifuExport("volume", '{"data_filename":"../native.nii"}');
  if (
    s.references[0].nativePath !== "dir/s.nc" ||
    v.references[0].relativePath !== undefined ||
    v.references[0].nativePath !== "../native.nii"
  )
    throw Error("Reference boundary");
  const text = "a\r\n\nlast";
  if (
    [...iterateOpenLifuLog(text)].map((l) => l.text + l.eol).join("") !== text
  )
    throw Error("Opaque log bytes");
  const d = createHealthApi({ run: openLifuExportDevice("run") }).device("run");
  await d.start({ text: '{"success_flag":false,"note":"synthetic"}' });
  const r = await d.getEvents();
  if (
    r.status !== "ok" ||
    r.data.events.success_flag !== false ||
    r.raw.native.note !== "synthetic"
  )
    throw Error("Common run metadata");
  const c = d.api.connection();
  await d.disconnect();
  if (!c.closed) throw Error("Metadata cleanup");
  return {
    nativeJsonAndRawText: true,
    losslessIntegersAndNonfinite: true,
    binaryReferencesOnly: true,
    opaqueLogEndings: true,
    commonFiniteHandle: true,
    documentReleased: true,
    deviceOpened: false,
    planningRuntimeImported: false,
    optionalBackends: 0,
  };
}
