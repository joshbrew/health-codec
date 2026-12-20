import { connectStandardBle, standardBleProfiles, createFitnessMachineProfile, currentGssLayout, legacyFitnessLayout } from '../dist/local/standard/index.js';
const $ = id => document.getElementById(id), view = bytes => new DataView(Uint8Array.from(bytes).buffer);
const names = { 'blood-pressure': 'Blood pressure', 'cuff-pressure': 'Cuff progress', weight: 'Weight scale', 'oximetry-spot': 'Oximetry · spot', 'oximetry-continuous': 'Oximetry · continuous', 'indoor-bike': 'Indoor bike', treadmill: 'Treadmill', 'cross-trainer': 'Cross trainer', rower: 'Rower', 'stair-climber': 'Stair climber', 'step-climber': 'Step climber' };
const machines = ['indoor-bike', 'treadmill', 'cross-trainer', 'rower', 'stair-climber', 'step-climber'];
const cells = new Map();
for (const [id, name] of Object.entries(names)) { const row = document.createElement('tr'), label = document.createElement('td'), value = document.createElement('td'); label.textContent = name; value.textContent = '—'; row.append(label, value); $('rows').append(row); cells.set(id, value); }
let connection, controller, busy = false, simulation = false, readings = 0, errors = 0, latest, frame = 0;
const seen = new Set(), layout = () => $('layout').value === 'current' ? currentGssLayout : legacyFitnessLayout;
function controls() { const active = busy || connection && !connection.closed; for (const id of ['connect', 'replay', 'target', 'profile', 'layout']) $(id).disabled = Boolean(active); $('stop').disabled = !active; }
function metric(value, unit) { return value?.value === null ? `Unavailable (${value.status})` : `${Number(value?.value).toLocaleString(undefined, { maximumFractionDigits: 3 })}${unit ? ` ${unit}` : ''}`; }
function describe(reading) {
  switch (reading.kind) {
    case 'blood-pressure': return `${metric(reading.systolic, '')} / ${metric(reading.diastolic, reading.unit)}`;
    case 'cuff-pressure': return `${metric(reading.cuffPressure, reading.unit)} · in progress`;
    case 'weight': return metric(reading.weight, reading.weight.unit);
    case 'oximetry-spot': case 'oximetry-continuous': return `${metric(reading.normal.spo2Percent, '%')} · ${metric(reading.normal.pulseRateBpm, 'bpm')}`;
    case 'fitness-machine': {
      const keys = ['speed', 'strokeRate', 'floors', 'cadence', 'power', 'heartRate'];
      return keys.filter(key => reading.fields[key]).slice(0, 3).map(key => metric(reading.fields[key], reading.fields[key].unit)).join(' · ') + (reading.moreData ? ' · fragment' : '');
    }
  }
}
function render() { frame = 0; $('readings').textContent = readings.toLocaleString(); $('profiles').textContent = `${seen.size} / 11`; $('errors').textContent = errors; if (latest) $('raw').textContent = JSON.stringify(latest, null, 2); }
function schedule() { if (!frame) frame = requestAnimationFrame(render); }
async function receive(row) { await Promise.resolve(); if (controller?.signal.aborted) return; readings++; seen.add(row.profileId); latest = row; cells.get(row.profileId).textContent = describe(row.measurement); schedule(); }
function reset(sample) { readings = errors = 0; latest = undefined; seen.clear(); for (const cell of cells.values()) cell.textContent = '—'; $('mode').textContent = sample ? 'SYNTHETIC' : 'LIVE'; $('raw').textContent = 'No reading yet.'; render(); }
function options(profiles, device) { return { profiles, device, targetUserId: simulation ? 'synthetic-demo' : $('target').value.trim(), connectionId: crypto.randomUUID(), signal: controller.signal, maxPendingReadings: 16, onMeasurement: receive,
  onError: error => { errors++; $('status').textContent = error.message; schedule(); }, onDisconnect: reason => { if (!simulation) $('status').textContent = `Session stopped (${reason}).`; controls(); } }; }
$('connect').onclick = async () => {
  if (!$('target').value.trim()) { $('status').textContent = 'Enter a participant ID.'; return; }
  simulation = false; busy = true; controller = new AbortController(); reset(false); controls();
  try { const key = $('profile').value, profile = standardBleProfiles[key] ?? createFitnessMachineProfile(key, layout()); connection = await connectStandardBle(options([profile])); $('status').textContent = `Connected to ${connection.deviceName || 'device'}. Waiting for readings.`; }
  catch (error) { $('status').textContent = error.message; }
  finally { busy = false; controls(); }
};

// Only this explicitly selected replay uses a synthetic platform. No device chooser, recording or network service.
class SyntheticCharacteristic extends EventTarget {
  constructor(value) { super(); this.value = value; }
  async readValue() { return this.value; }
  async startNotifications() { return this; }
  async stopNotifications() { return this; }
  emit(bytes) { this.value = view(bytes); this.dispatchEvent(new Event('characteristicvaluechanged')); }
}
class SyntheticDevice extends EventTarget {
  id = 'synthetic-standard-ble'; name = 'Synthetic BLE replay';
  constructor(chars) { super(); this.gatt = { connected: false, connect: async () => { this.gatt.connected = true; return this.gatt; }, getPrimaryService: async () => ({ getCharacteristic: async id => { const characteristic = chars.get(id); if (!characteristic) throw new Error('Synthetic characteristic missing'); return characteristic; } }), disconnect: () => { this.gatt.connected = false; this.dispatchEvent(new Event('gattserverdisconnected')); } }; }
}
$('replay').onclick = async () => {
  simulation = true; busy = true; controller = new AbortController(); reset(true); controls(); $('status').textContent = 'Replaying synthetic packets through the real BLE client…';
  try {
    const chosenLayout = $('layout').value, response = await fetch('./fixtures/standard-fitness.json'); if (!response.ok) throw new Error('Cannot load synthetic fixtures'); const fixtures = await response.json();
    if (controller.signal.aborted) return;
    const profiles = [...Object.values(standardBleProfiles), ...machines.map(kind => createFitnessMachineProfile(kind, layout()))];
    const chars = new Map(), bytes = { 'blood-pressure': [0,120,0,80,0,93,0], 'cuff-pressure': [0,145,0,255,7,255,7], weight: [0,176,54], 'oximetry-spot': [0,98,0,72,0], 'oximetry-continuous': [0,97,0,73,0] };
    for (const profile of profiles) {
      const feature = profile.id === 'weight' ? [7,0,0,0] : machines.includes(profile.id) ? [255,255,31,0,0,0,0,0] : profile.id.startsWith('oximetry') ? [3,0,255,255,255,255,0] : [63,0];
      chars.set(profile.feature.characteristic, new SyntheticCharacteristic(view(feature))); chars.set(profile.characteristic, new SyntheticCharacteristic());
      if (machines.includes(profile.id)) bytes[profile.id] = fixtures.find(f => f.machine === profile.id && f.layout === (chosenLayout === 'current' ? 'current' : 'legacy')).bytes;
    }
    connection = await connectStandardBle(options(profiles, new SyntheticDevice(chars)));
    for (let cycle = 0; cycle < 30 && !controller.signal.aborted && !connection.closed; cycle++) { for (const profile of profiles) chars.get(profile.characteristic).emit(bytes[profile.id]); await new Promise(resolve => setTimeout(resolve, 16)); }
    await connection.close(); render(); $('status').textContent = controller.signal.aborted ? 'Replay stopped.' : `Replay complete · ${readings} synthetic readings · ${seen.size} profiles · ${errors} errors. Connection released.`;
  } catch (error) { $('status').textContent = error.message; await connection?.close(); }
  finally { busy = false; controls(); }
};
$('stop').onclick = async () => { controller?.abort(); await connection?.close(); $('status').textContent = 'Session stopped. Connection released.'; controls(); };
addEventListener('pagehide', () => { controller?.abort(); if (frame) cancelAnimationFrame(frame); });
controls();
