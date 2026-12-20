/** Synthetic selected-store proof; no physical Xiaomi/native-phone compatibility claim. */
export async function proveXiaomi(loadDevice, loadApi) {
  const { xiaomiHealthDevice } = await loadDevice(), { createHealthApi } = await loadApi();
  const check = (value, message) => { if (!value) throw new Error(message); };
  let reads = 0, prompts = 0;
  const originAppIds = ['observed.mifitness.publisher'], provider = 'health-connect';
  const access = async q => ({ provider, readAccess: Object.fromEntries(q.metrics.map(m => [m, 'granted'])) });
  const bridge = {
    availability: async () => ({ provider, platform: 'android', availability: 'available', metrics: ['steps', 'sleep'], originFiltering: { version: 1, appIds: true, history: true, changes: true } }),
    readAccess: access, requestReadAccess: async q => { prompts++;return { ...await access(q), promptCompleted: true }; },
    readHistory: async q => { reads++;check(q.originAppIds[0] === originAppIds[0], 'Native source scope');return { provider, originAppIds: q.originAppIds, changes: [{ type: 'upsert', record: { id: 'native-zero', metric: q.metric, nativeType: 'SyntheticSdkRecord', origin: { appId: originAppIds[0] }, startTimeMs: 0, endTimeMs: 2000, startZoneOffsetSeconds: -3600, kind: 'quantity', unit: 'count', value: 0 } }], hasMore: false }; },
    cancel: async () => {},
  };
  const definition = xiaomiHealthDevice({ provider, originAppIds, bridge, targetUserId: 'owner', connectionId: 'sync', deviceId: 'phone-store', records: { steps: 'steps' } });
  check(reads === 0 && prompts === 0 && !('getHrv' in definition), 'Inert configured keys');
  const band = createHealthApi({ band: definition }).device('band');await band.start({});check(reads === 0 && prompts === 0, 'Inert setup');
  const result = await band.getSteps({ fromTimeMs: 0, toTimeMs: 3000 });
  check(result.status === 'ok' && result.raw === result.data.steps && result.raw.changes[0].record.value === 0, 'Canonical zero');
  check(result.raw.changes[0].record.startTimeMs === 0 && result.raw.changes[0].record.startZoneOffsetSeconds === -3600, 'Native clock');
  check(result.raw.originAppIds[0] === originAppIds[0] && typeof band.api.historyPage === 'function', 'Scoped native API');
  const profile = (await band.getProfile()).data.profile;check(profile.records.steps === 'steps' && profile.mapping === 'host-observed-native-types', 'Explicit profile');
  await band.disconnect();check(band.api.closed, 'Owned close');
  return { observedRecordMapping: true, configuredGettersOnly: true, nativePublisherScope: true, canonicalPage: true, nativeZeroAndClock: true, fullNativeApi: true, cleanDisconnect: true, noImplicitDataOrPrompt: true, physicalXiaomi: false, nativePhoneStore: false };
}
