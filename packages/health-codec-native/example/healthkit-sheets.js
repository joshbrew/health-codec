import { Capacitor } from '@capacitor/core';
import { createHealthKit } from 'health-codec/local/health';
import { createHealthKitSheetPublisher, healthKitSheetMetrics, readHealthKitSheetStart } from '../../health-codec-zepp/lib/healthkit-sheets.mjs';
import { withPrivateSheet } from './private-sheet.js';

const $ = suffix => document.getElementById('apple-sheets' + suffix);
const newId = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');

export function enableHealthKitSync(bridge) {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'ios') return;
  const section = $(''), controls = section.querySelectorAll('input, button');
  const report = message => { $('-output').textContent = message; };
  const metrics = () => healthKitSheetMetrics.filter(metric => $('-' + metric).checked);
  const deviceKey = 'health-codec.apple.phone';
  const dateKey = 'health-codec.apple.history-start';
  const date = $('-date'), link = $('-workbook'), credential = $('-token');
  let abort;
  date.value = localStorage.getItem(dateKey) || new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  section.hidden = false;

  async function useClient(action) {
    if (abort) return;
    const selected = metrics();
    if (!selected.length) { report('Select at least one metric.'); return; }
    abort = new AbortController();
    for (const control of controls) control.disabled = true;
    let client;
    try {
      let deviceId = localStorage.getItem(deviceKey);
      if (!deviceId) {
        deviceId = newId();
        localStorage.setItem(deviceKey, deviceId);
      }
      const signal = abort.signal;
      client = createHealthKit({ bridge, targetUserId: 'phone-owner', deviceId, connectionId: newId() });
      const availability = await client.availability({ signal });
      if (availability.availability !== 'available') throw Error('Apple Health is unavailable on this device.');
      if (selected.some(metric => !availability.metrics.includes(metric))) throw Error('This device does not support all selected metrics.');
      await action(client, signal, selected);
    } catch (error) {
      if (error.code === 'healthkit-spreadsheet-shared') report('Restore owner-only access in Drive before syncing.');
      else if (error.code === 'cloud-sheet-binding-mismatch') report('This workbook is bound to another HealthKit store or app installation.');
      else if (error.message === 'healthkit-sheet-history-start-mismatch') report('Use the workbook’s original history date.');
      else report(error instanceof Error ? error.message : 'Could not sync Apple Health.');
    } finally {
      client?.close();
      abort = undefined;
      for (const control of controls) control.disabled = false;
    }
  }

  $('-permission').onclick = () => useClient(async (client, signal, selected) => {
    await client.requestReadAccess(selected, { signal });
    report('Use the Apple Health permission sheet to choose which readings to share. You can now try a sync.');
  });
  $('-publish').onclick = () => {
    const token = credential.value.trim();
    credential.value = '';
    link.hidden = true;
    if (!token) { report('Enter a short-lived Google access token with Drive file access.'); return; }
    return useClient(async (client, signal, selected) => {
      report('Checking your Google Drive account…');
      await withPrivateSheet('healthkit', token, signal, async destination => {
        const connection = { client, ...destination };
        const fromTimeMs = await readHealthKitSheetStart({ ...connection, signal }) ?? Date.parse(date.value + 'T00:00:00Z');
        if (!Number.isFinite(fromTimeMs) || fromTimeMs >= Date.now()) throw Error('Choose a valid history start date.');
        date.value = new Date(fromTimeMs).toISOString().slice(0, 10);
        localStorage.setItem(dateKey, date.value);
        const result = await createHealthKitSheetPublisher({ ...connection, fromTimeMs, metrics: selected }).sync({ signal });
        link.href = 'https://docs.google.com/spreadsheets/d/' + destination.spreadsheet + '/edit';
        link.hidden = false;
        report(result.rows + ' rows written across ' + result.written + ' changed records.' +
          (result.pending ? '\nSync again to continue.' : '') +
          (result.emptyMetrics.length ? '\nNo readable changes for ' + result.emptyMetrics.map(metric => $('-' + metric).parentElement.textContent.trim()).join(', ') + '.' : ''));
      });
    });
  };
  addEventListener('pagehide', () => abort?.abort());
}
