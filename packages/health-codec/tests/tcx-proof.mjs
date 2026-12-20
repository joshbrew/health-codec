export async function proveTcx(loadFile, loadApi, xml) {
  const { tcxDevice, readTcx } = await loadFile(), { createHealthApi } = await loadApi();
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  let reads = 0;const bytes = new TextEncoder().encode(xml);
  const route = createHealthApi({ route: tcxDevice() }).device('route');
  await route.start({ size: bytes.length, async read(offset, length) { reads++;return bytes.slice(offset, offset + length); } });check(reads === 0, 'Inert file setup');
  const hr = await route.getHeartRate();check(hr.status === 'ok' && hr.data.heartRate.heartRateBpm === 65, 'Typed HR point');check(hr.raw.point.time === '2026-11-02T10:00:00+02:00' && hr.raw.rawXml.includes('u:Unknown'), 'Original clock and extension');
  const power = await route.getPower();check(power.status === 'ok' && power.data.power.powerWatts === 0, 'Zero power');
  const points = [];
  for await (const r of route.stream('activity')) { check(r.status === 'ok', 'Finite activity stream');if (r.raw.kind === 'point') points.push(r.raw); }
  check(JSON.stringify(points.map(p => [p.containerIndex, p.segmentIndex])) === '[[0,0],[0,1],[1,0]]', 'Native boundaries');check(points[2].point.heartRateBpm === undefined, 'Missing HR is not inferred');
  let native = 0;for await (const _ of readTcx(xml)) native++;
  check(native > points.length && typeof route.api.readTcx === 'function', 'Native full record tool');await route.disconnect();
  return { canonicalParser: true, typedNativeFields: true, originalTimeText: true, rawExtensions: true, containerBoundaries: true, missingHrPreserved: true, finiteEof: true, inertSetup: true, fullNativeApi: true, actualXiaomiCapture: false, runtimeXsdValidation: false };
}
