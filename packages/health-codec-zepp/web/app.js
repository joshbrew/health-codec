let status, busy = false;
const $ = id => document.getElementById(id);
const notice = message => { $('notice').textContent = message; };
async function api(action, input = {}) {
  const response = await fetch('/api/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Health-Codec-CSRF': status.csrf }, body: JSON.stringify(input) });
  const result = await response.json();if (!response.ok) throw Error(result.error);return result;
}
const messages = { 'google-client-not-configured': 'Configure your host’s Google OAuth client first.', 'connect-google-first': 'Connect your Google account first.', 'create-dataset-first': 'Create your dataset first.', 'busy': 'A sync is in progress. Please try again shortly.', 'quota': 'Google asked us to pause. Your queued data is retained.', 'sign-in-required': 'Sign in again to resume sync.', 'owner-mismatch': 'Use the Google account that owns this paired dataset.', 'connect-google-health-first': 'Reconnect Google Health before publishing.' };
const acquisitionMessages = {
  'reauthorization-required': 'Reconnect Google Health',
  disconnected: 'Connect Google Health',
  'missing-grant': 'Permission missing',
  unscheduled: 'Waiting for a poll to be scheduled',
  blocked: 'Polling paused after an error',
  retrying: 'Retry scheduled',
  scheduled: 'Polling scheduled',
};
messages['google-health-already-connected'] = 'Google Health is already connected. Disconnect it first if you need to change its grants.';
const healthMetricLabels = { 'heart-rate-variability': 'HRV (RMSSD)', 'nutrition-log': 'Nutrition', 'oxygen-saturation': 'Blood oxygen' };
const nextPollFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function showAcquisition(health) {
  const list = $('health-metrics');
  list.replaceChildren();
  const states = new Map(health.acquisition?.map(item => [item.metric, item]));
  for (const metric of health.metrics) {
    const item = states.get(metric);
    const row = document.createElement('li');
    let detail = item && acquisitionMessages[item.state];
    if (item?.state === 'blocked' && item.code === 'forbidden') detail = 'Google denied access. Check this metric’s API entitlement.';
    if (item?.state === 'retrying' && item.code === 'rate-limited') detail = 'Google rate limit. Retry scheduled.';
    if (detail && item?.dueAtMs > Date.now()) detail += ' · Earliest ' + nextPollFormat.format(item.dueAtMs);
    const name = document.createElement('strong');
    name.textContent = healthMetricLabels[metric] || metric.replaceAll('-', ' ');
    row.append(name, ...(detail ? [document.createTextNode(' · ' + detail)] : []));
    list.append(row);
  }
  list.hidden = !health.metrics.length;
}
async function run(fn, message) {
  if (busy) return;busy = true;document.querySelectorAll('button').forEach(button => button.disabled = true);
  try { await fn();if (message) notice(message);await refresh(); }
  catch (error) { notice(messages[error.message] || 'Could not complete that action. Your existing data and access settings have been retained.'); }
  finally { busy = false;document.querySelectorAll('button').forEach(button => button.disabled = false); }
}
async function refresh() {
  status = await (await fetch('/api/status')).json();
  $('connection').textContent = status.connected ? 'Connected' : 'Not connected';
  $('account').textContent = status.profile ? `${status.profile.name || ''} · ${status.profile.email || ''}` : 'Sign in to choose where your sensor data lives.';
  $('configuration').textContent = !status.configured ? 'Host setup: HC_GOOGLE_CLIENT_ID and HC_GOOGLE_CLIENT_SECRET; Google callback http://127.0.0.1:8789/oauth/callback.' : status.durable ? 'Encrypted local queue and credentials survive host restarts.' : 'Memory-only mode. Set HC_STORE_KEY for encrypted persistence across restarts.';
  const dataset = status.dataset;
  $('create').hidden = !!dataset;$('destination').hidden = !dataset;$('sharing').hidden = !dataset || !status.connected;
  if (dataset) { $('folder').href = `https://drive.google.com/drive/folders/${encodeURIComponent(dataset.folderId)}`;$('manifest-id').value = dataset.manifestId;$('queue').textContent = `${status.pending?.pending ?? '—'} queued samples${status.lastError ? ' · Sync paused' : ''}`; }
  const sheets = status.sheets;
  $('sheets').hidden = !dataset || !status.connected;
  $('sheets-toggle').textContent = sheets.enabled ? 'Pause Sheets sync' : 'Enable Sheets sync';
  $('sheets-sync').hidden = !sheets.enabled;
  $('sheets-link').hidden = $('sheets-share').hidden = !sheets.id;
  if (sheets.id) $('sheets-link').href = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheets.id)}/edit`;
  $('sheets-status').textContent = sheets.error ? `Sync needs attention (${sheets.error}).` : !sheets.enabled ? 'Sheets sync is paused.' :
    sheets.pending === null ? 'Sheets sync is scheduled.' : sheets.pending ? `${sheets.pending} archive files waiting.` : 'Sheets is caught up.';
  const health = status.googleHealth;
  $('health-sheets').hidden = !health || !status.connected;
  if (health) {
    $('health-connect').hidden = !health.canConnect || health.connected;
    $('health-connect').textContent = health.accountState === 'reauthorization-required' ? 'Reconnect Google Health' : 'Connect Google Health';
    $('health-disconnect').hidden = !health.canConnect || !health.connected;
    $('health-toggle').hidden = !health.connected;
    showAcquisition(health);
    $('health-toggle').textContent = health.enabled ? 'Pause Sheets publishing' : 'Enable Sheets publishing';
    $('health-sync').hidden = !health.enabled || !health.connected;
    $('health-link').hidden = !health.id;
    if (health.id) $('health-link').href = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(health.id)}/edit`;
    $('health-status').textContent = health.accountState === 'reauthorization-required' ? 'Google Health needs a new sign-in to continue reading.' :
      health.accountState === 'unavailable' ? 'Google Health polling status is temporarily unavailable.' :
      health.error === 'google-health-spreadsheet-shared' ? 'Restore owner-only access in Drive to resume publishing.' :
      health.error === 'temporary' ? 'Sheets publishing was delayed. The host will retry.' :
      health.error ? `Google Health needs attention (${health.error}).` :
      !health.connected ? 'Connect the Google Health account that has your readings.' :
      !health.enabled ? 'Sheets publishing is paused.' :
      health.result?.pending ? 'More Google Health windows are waiting to publish.' : health.result?.waitingForPages ? 'Waiting for complete Google Health windows.' :
      health.result ? 'All available readings are published.' : 'Sheets publishing is scheduled.';
  }
  if (dataset && status.connected) await sharing();
}
async function sharing() {
  const result = await api('sharing');$('permissions').replaceChildren();
  $('resource-key').hidden = !result.index.resourceKey;$('resource-key').textContent = result.index.resourceKey ? `Index resource key for link readers: ${result.index.resourceKey}` : '';
  for (const permission of result.permissions) {
    const row = document.createElement('div');row.className = 'permission';
    const label = document.createElement('span');label.textContent = `${permission.emailAddress || permission.type} · ${permission.role}`;row.append(label);
    if (['user', 'group'].includes(permission.type) && permission.role !== 'owner' && !permission.permissionDetails?.some(item => item.inherited)) {
      const remove = document.createElement('button');remove.className = 'secondary';remove.textContent = 'Remove';remove.onclick = () => run(() => api('revoke', { permissionId: permission.id }), 'Recipient access removed.');row.append(remove);
    }$('permissions').append(row);
  }
  const publicPermissions = result.permissions.filter(permission => permission.type === 'anyone');
  $('public-choice').checked = publicPermissions.length > 0;
  $('public-state').textContent = publicPermissions.length ? 'Current Drive permissions allow anyone with the link to read.' : 'No anyone-with-link permission is present. Named, domain or inherited access may still apply.';
}
$('connect').onclick = () => run(async () => { const result = await api('login');location.assign(result.url); });
$('disconnect').onclick = () => run(() => api('disconnect'), 'Disconnected. Existing Drive files and sharing permissions remain.');
$('reconnect').onclick = () => run(() => api('reconnect'), 'Sync resumed for the paired owner.');
$('create').onsubmit = event => { event.preventDefault();void run(() => api('dataset', { name: $('dataset-name').value }), 'Private dataset created in your Drive.'); };
$('share').onsubmit = event => { event.preventDefault();void run(() => api('share', { email: $('recipient').value, role: $('role').value }), 'Recipient access updated.'); };
$('public-apply').onclick = () => run(() => api('public', { enabled: $('public-choice').checked }), 'Link access updated in Google Drive.');
$('flush').onclick = () => run(() => api('flush'), 'Queued batch synced. Remaining samples, if any, stay queued.');
$('manifest').onclick = () => run(async () => { $('preview').textContent = JSON.stringify(await api('manifest'), null, 2);$('preview').hidden = false; });
$('sheets-toggle').onclick = () => run(() => api('sheets', { enabled: !status.sheets.enabled }));
$('sheets-sync').onclick = () => run(async () => { const result = await api('sheets-sync');notice(`${result.rows.toLocaleString()} readings written to Sheets.`); });
$('health-toggle').onclick = () => run(() => api('google-health-sheets', { enabled: !status.googleHealth.enabled }));
$('health-sync').onclick = () => run(async () => { const result = await api('google-health-sync');notice(`${result.rows.toLocaleString()} readings written across ${result.written} updated Google Health windows.`); });
$('health-connect').onclick = () => run(async () => { const result = await api('google-health-login');location.assign(result.url); });
$('health-disconnect').onclick = () => run(() => api('google-health-disconnect'), 'Google Health disconnected. Existing spreadsheet readings remain in Drive.');
$('health-refresh').onclick = () => run(async () => {});
void refresh().catch(() => notice('Could not read the local host. Refresh once it is available.'));
