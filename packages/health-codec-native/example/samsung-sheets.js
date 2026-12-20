import { Capacitor } from '@capacitor/core';
import { createHealthConnect, HealthCursorResetRequired } from 'health-codec/local/health';
import { createSamsungSheetPublisher, readSamsungSheetStart, samsungOrigin, samsungSheetMetrics } from '../../health-codec-zepp/lib/samsung-sheets.mjs';
import { withPrivateSheet } from './private-sheet.js';

const $ = id => document.getElementById(id);

export function enableSamsungSync(bridge) {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
  $('samsung-sheets').hidden = false;
  const report = text => { $('samsung-output').textContent = text; };
  const metrics = () => samsungSheetMetrics.filter(metric => $('samsung-' + metric).checked);
  let busy = false, abort;
  const dateKey = 'health-codec.samsung.history-start';
  const initial = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  $('samsung-date').value = localStorage.getItem(dateKey) || initial;
  let deviceId = localStorage.getItem('health-codec.samsung.phone');
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem('health-codec.samsung.phone', deviceId);
  }
  const open = () => createHealthConnect({
    bridge, targetUserId: 'phone-owner', deviceId, connectionId: crypto.randomUUID(), originAppIds: [samsungOrigin],
    maxRecordsPerResponse: 500, maxPointsPerResponse: 50000,
  });
  async function useClient(action) {
    if (busy) return;
    busy = true;
    for (const control of $('samsung-sheets').querySelectorAll('input, button')) control.disabled = true;
    abort = new AbortController();
    const client = open();
    try {
      if (!metrics().length) throw Error('Select at least one metric.');
      const availability = await client.availability({ signal: abort.signal });
      if (availability.availability !== 'available' || availability.originFilterAvailability !== 'supported') throw Error('Install or update Health Connect to read this publisher.');
      await action(client, abort.signal);
    } catch (error) {
      if (error instanceof HealthCursorResetRequired) report('Health Connect expired this checkpoint. Keep this workbook for reference and reconcile the source before creating a replacement.');
      else if (error.code === 'samsung-health-spreadsheet-shared') report('Restore owner-only access in Drive before syncing.');
      else if (error.message === 'samsung-sheet-history-start-mismatch') report('Use the original history date for this workbook.');
      else report(error instanceof Error ? error.message : 'Could not sync Samsung Health.');
    } finally {
      client.close();
      abort = undefined;
      busy = false;
      for (const control of $('samsung-sheets').querySelectorAll('input, button')) control.disabled = false;
    }
  }
  $('samsung-permission').onclick = () => useClient(async (client, signal) => {
    const { readAccess } = await client.requestReadAccess(metrics(), { signal });
    report(Object.entries(readAccess).map(([key, access]) => key + ' · ' + access).join('\n'));
  });
  $('samsung-publish').onclick = () => {
    // Keep the credential in memory for this operation only.
    const token = $('samsung-token').value.trim();
    $('samsung-token').value = '';
    if (!token) { report('Enter a short-lived Google access token with Drive file access.'); return; }
    void useClient(async (client, signal) => {
      report('Checking the signed-in Drive account…');
      await withPrivateSheet('samsung-health', token, signal, async destination => {
        const connection = { client, ...destination };
        const fromTimeMs = await readSamsungSheetStart({ ...connection, signal }) ?? Date.parse($('samsung-date').value + 'T00:00:00Z');
        if (!Number.isFinite(fromTimeMs) || fromTimeMs >= Date.now()) throw Error('Choose a valid history start date.');
        $('samsung-date').value = new Date(fromTimeMs).toISOString().slice(0, 10);
        localStorage.setItem(dateKey, $('samsung-date').value);
        const publisher = createSamsungSheetPublisher({ ...connection, fromTimeMs, metrics: metrics() });
        const result = await publisher.sync({ signal });
        const link = $('samsung-workbook');
        link.href = 'https://docs.google.com/spreadsheets/d/' + destination.spreadsheet + '/edit';
        link.hidden = false;
        report(result.rows + ' rows written across ' + result.pages + ' native pages.' +
          (result.pending ? '\nMore data remains. Use Sync to Sheets again to continue.' : '') +
          (result.missingPermissions.length ? '\nRead access needed for ' + result.missingPermissions.join(', ') + '.' : ''));
      });
    });
  };
  addEventListener('pagehide', () => abort?.abort());
}
