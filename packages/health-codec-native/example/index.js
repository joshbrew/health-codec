import { Capacitor } from '@capacitor/core';
import { createHealthConnect, createHealthKit } from 'health-codec/local/health';
import { createCapacitorHealthBridge } from 'health-codec-native';
import { createNativeBluetooth } from 'health-codec-capacitor-ble';
import { enableSamsungSync } from './samsung-sheets.js';
import { enableHealthKitSync } from './healthkit-sheets.js';
// Exposed only in this isolated validation host. Construction never initializes/scans/pairs.
globalThis.healthCodecBleSmoke = createNativeBluetooth();
const $ = id => document.getElementById(id);
const connectionId = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');
const provider = Capacitor.getPlatform() === 'ios' ? 'healthkit' : 'health-connect';
const createStore = provider === 'healthkit' ? createHealthKit : createHealthConnect;
const bridge = createCapacitorHealthBridge();
enableSamsungSync(bridge);
enableHealthKitSync(bridge);
function openStore(originAppIds) {
  return createStore({
    targetUserId: 'local-test-profile',
    deviceId: 'local-phone-health-store',
    connectionId: connectionId(),
    bridge,
    originAppIds,
  });
}
const store = openStore();
const deviceCheck = $('healthkit-check');
let filteredStore;
async function refreshAccess() {
  const access = await store.readAccess(['heartRate', 'steps']);
  $('access').textContent = Object.entries(access.readAccess).map(([metric, status]) => `${metric}: ${status}`).join('\n');
  // HealthKit does not disclose read grants. The user can explicitly attempt a read after requesting access.
  $('history').disabled = provider === 'health-connect' && access.readAccess.heartRate !== 'granted';
  return access;
}
async function initialize() {
  try {
    const state = await store.availability();
    globalThis.healthCodecOriginAvailability=state; // Isolated validation host only; no records or permissions are requested here.
    $('status').textContent = `${Capacitor.isNativePlatform() ? 'Native plugin connected' : 'Browser preview'}\n${state.provider}: ${state.availability}\n${state.metrics.length} supported record types`;
    if (state.availability === 'available') {
      await refreshAccess();
      $('permission').disabled = false;
      if (provider === 'healthkit' && state.metrics.includes('steps') && state.originFilterAvailability === 'supported') {
        $('healthkit-acceptance').hidden = false;
      }
    }
    console.info('HEALTH_CODEC_SMOKE ' + JSON.stringify({ native: Capacitor.isNativePlatform(), ...state }));
  } catch (error) { $('status').textContent = `Bridge error: ${error.message}`; console.error('HEALTH_CODEC_SMOKE_ERROR', error.message); }
}
$('permission').onclick = async () => {
  $('permission').disabled = true;
  try { await store.requestReadAccess(['heartRate', 'steps']); await refreshAccess(); }
  catch (error) { $('access').textContent = error.message; }
  finally { $('permission').disabled = false; }
};
$('history').onclick = async () => {
  $('history').disabled = true;
  try {
    const toTimeMs = Date.now(); let pages = 0, upserts = 0, deletions = 0;
    for await (const page of store.history({ metric: 'heartRate', fromTimeMs: toTimeMs - 3600000, toTimeMs, pageSize: 50 })) {
      pages++; for (const change of page.changes) if (change.type === 'upsert') upserts++; else deletions++;
    }
    $('result').textContent = `${pages} pages\n${upserts} source records\n${deletions} deletion notices\nRead locally; no records retained by this test app.`;
  } catch (error) { $('result').textContent = error.message; }
  finally { await refreshAccess(); }
};
deviceCheck.onclick = async () => {
  deviceCheck.disabled = true;
  const output = $('healthkit-result');
  output.textContent = 'Checking step history…';
  try {
    const toTimeMs = Date.now();
    const fromTimeMs = toTimeMs - 7 * 86400000;
    const historyQuery = { metric: 'steps', fromTimeMs, toTimeMs, pageSize: 1 };
    const discovery = await store.historyPage(historyQuery);
    const firstStep = discovery.changes.find(change => change.type === 'upsert');
    if (!firstStep) {
      output.textContent = 'Inconclusive. The first page contains no readable step sample. Check the Health app and your read access.';
      return;
    }

    const appId = firstStep.record.origin.appId;
    filteredStore = openStore([appId]);
    const first = await filteredStore.historyPage(historyQuery);
    const sample = first.changes.find(change => change.type === 'upsert');
    if (!sample) {
      output.textContent = 'Inconclusive. The selected publisher has no readable step sample in the filtered page.';
      return;
    }
    if (!first.hasMore || !first.nextCursor) throw new Error('The one-record history page has no continuation');
    const next = await filteredStore.historyPage({ ...historyQuery, cursor: first.nextCursor });
    if (next.changes.some(change => change.type === 'upsert' && change.record.id === sample.record.id)) {
      throw new Error('Resumed history repeated its first record');
    }

    const changes = await filteredStore.changesPage({ metric: 'steps', fromTimeMs, pageSize: 1 });
    const resumed = await filteredStore.changesPage({ metric: 'steps', cursor: changes.nextCursor, pageSize: 1 });
    output.textContent = [
      'Publisher-filtered step read passed.',
      `History checkpoint resumed with ${next.changes.length} changes.`,
      `Anchored checkpoint resumed with ${resumed.changes.length} changes.`,
    ].join('\n');
  } catch (error) {
    output.textContent = `Check failed: ${error.message}`;
  } finally {
    filteredStore?.close();
    filteredStore = undefined;
    deviceCheck.disabled = false;
  }
};
addEventListener('pagehide', () => {
  store.close();
  filteredStore?.close();
});
void initialize();
