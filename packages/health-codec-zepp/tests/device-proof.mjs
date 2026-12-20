export async function proveZeppSnapshot(loadDevice, loadApi) {
  const { zeppSnapshotDevice } = await loadDevice(), { createHealthApi } = await loadApi();
  const check = (value, message) => { if (!value) throw new Error(message); };
  let reads = 0;
  const client = { nativeOnly: () => 3, readSnapshot({ metrics, signal }) {
    reads++;check(!signal.aborted && metrics.length === 1 && metrics[0] === 'sleep', 'Selected request');
    return { schema: 'health-codec.zepp.snapshot.v1', observedAt: 0, heartRate: { current: 0, resting: null }, steps: { current: 0 }, sleep: { info: { totalTime: 0, startTime: 0 }, stages: [{ model: 0, start: 0, stop: 1 }] } };
  } };
  const watch = createHealthApi({ watch: zeppSnapshotDevice(client) }).device('watch');
  check(reads === 0 && watch.api === client, 'Inert exact client');await watch.start({ metrics: ['sleep'] });
  check((await watch.getHeartRate()).status === 'unsupported' && reads === 0, 'Excluded acquisition');
  const sleep = await watch.getSleep();check(sleep.status === 'ok' && sleep.data.sleep.info.totalTime === 0 && sleep.raw.observedAt === 0, 'Native clocks and zeros');
  check(!('heartRate' in sleep.raw) && !('steps' in sleep.raw), 'Selected raw');
  const one = await watch.command('snapshot');check(one.status === 'ok' && reads === 2 && one.data.sleep.stages[0].stop === 1, 'Coherent snapshot');
  await watch.disconnect();check((await watch.getSleep()).status === 'setup-required', 'Closed reads');
  return { canonicalEnvelope: true, typedNativeFields: true, selectedRaw: true, exactNativeApi: true, cleanDisconnect: true, noImplicitIo: true, physicalWatch: false, liveGoogleAccount: false };
}
