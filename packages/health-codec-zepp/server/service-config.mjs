import { resolve, join } from 'node:path';
import { createRequire } from 'node:module';
import { createEncryptedStateFile } from './state-store.mjs';
import { createCalendarDelivery } from '../lib/calendar-delivery.mjs';

/** Validate configuration before listeners, leases or state writes. Never return secrets in diagnostics. */
export function readServiceConfiguration(env = process.env) {
  const integer = (name, fallback, min, max) => {
    const text = env[name];const value = text === undefined ? fallback : typeof text === 'string' && /^\d+$/.test(text) ? Number(text) : NaN;
    if (!Number.isSafeInteger(value) || value < min || value > max) throw Error(`Invalid ${name}: expected an integer from ${min} to ${max}`);
    return value;
  };
  const boolean = (name, fallback = false) => {
    const text = env[name];if (text === undefined || text === '') return fallback;
    if (text !== 'true' && text !== 'false') throw Error(`Invalid ${name}: use true or false`);return text === 'true';
  };
  const encoded = env.HC_STORE_KEY ?? '', stateKey = Buffer.from(encoded, 'base64');
  if (stateKey.length !== 32 || stateKey.toString('base64') !== encoded) throw Error('HC_STORE_KEY must be the existing canonical base64 32-byte key');
  const dataDirectory = resolve(env.HC_DATA_DIRECTORY || '.local/health-codec-harvest');
  const port = integer('HC_CONTROL_PORT', 8789, 0, 65535), ingressPort = integer('HC_INGRESS_PORT', 8790, 0, 65535);
  if (port && port === ingressPort) throw Error('HC_CONTROL_PORT and HC_INGRESS_PORT must differ');
  const clientId = env.HC_GOOGLE_CLIENT_ID || undefined, clientSecret = env.HC_GOOGLE_CLIENT_SECRET || undefined;
  if (!!clientId !== !!clientSecret) throw Error('Configure both HC_GOOGLE_CLIENT_ID and HC_GOOGLE_CLIENT_SECRET');
  if (clientId && port === 0) throw Error('Google OAuth requires a fixed HC_CONTROL_PORT matching the registered redirect URI');
  const calendarEnabled = boolean('HC_GOOGLE_CALENDAR'), calendarId = env.HC_GOOGLE_CALENDAR_ID || 'primary';
  if (calendarId.length > 256 || /[\r\n]/.test(calendarId)) throw Error('Invalid HC_GOOGLE_CALENDAR_ID');
  const freshnessNotifications = boolean('HC_FRESHNESS_NOTIFICATIONS');
  if (freshnessNotifications && !calendarEnabled) throw Error('HC_FRESHNESS_NOTIFICATIONS requires HC_GOOGLE_CALENDAR=true');
  const reviewerToken = env.HC_REVIEWER_TOKEN || undefined;
  if (reviewerToken && !/^[a-f0-9]{64}$/.test(reviewerToken)) throw Error('HC_REVIEWER_TOKEN must be a separate 32-byte hexadecimal capability');
  if (reviewerToken && !calendarEnabled) throw Error('HC_REVIEWER_TOKEN requires HC_GOOGLE_CALENDAR=true');
  const expectedIntervalMs = integer('HC_EXPECTED_CAPTURE_SECONDS', 60, 1, 86400) * 1000;
  const staleAfterMs = integer('HC_STALE_AFTER_SECONDS', 300, 1, 30 * 86400) * 1000;
  if (staleAfterMs < expectedIntervalMs) throw Error('HC_STALE_AFTER_SECONDS must be at least HC_EXPECTED_CAPTURE_SECONDS');
  const rotateAtBatches = integer('HC_ROTATE_AT_BATCHES', 3500, 1, 3500), maxWorkbookCells = integer('HC_MAX_WORKBOOK_CELLS', 8000000, 50000, 8000000);
  const soakDurationMs = integer('HC_SOAK_HOURS', 72, 1, 720) * 3600000;
  return { options: { dataDirectory, stateKey, port, ingressPort, clientId, clientSecret,
    calendar: calendarEnabled ? { calendarId } : undefined, reviewerToken, freshnessNotifications,
    expectedIntervalMs, staleAfterMs, rotateAtBatches, maxWorkbookCells }, soakDurationMs };
}

/** Read-only local preflight. No Google request, account identity, token value or SDK import. */
export async function inspectServiceConfiguration({ options }) {
  let backendAvailable = false;
  try { createRequire(import.meta.url).resolve('google-auth-library');backendAvailable = true; } catch {}
  const settings = await createEncryptedStateFile(join(options.dataDirectory, 'settings.bin'), options.stateKey).load();
  const session = await createEncryptedStateFile(join(options.dataDirectory, 'google-session.bin'), options.stateKey).load();
  // Authenticate all known state files with this key, without exposing their payloads.
  for (const name of ['outbox', 'calendar', 'telemetry', 'freshness-monitor']) await createEncryptedStateFile(join(options.dataDirectory, name + '.bin'), options.stateKey).load();
  const configured = !!options.clientId, issues = [];
  if (!configured) issues.push('Configure your Google OAuth client ID and secret before account setup');
  if (configured && !backendAvailable) issues.push('Install the optional google-auth-library@11.3.1 backend in the service package');
  if (!session?.credentials?.refresh_token) issues.push('Complete owner sign-in through the local control dashboard');
  if (!settings?.dataset) issues.push('Create the owner archive through the local control dashboard');
  if (!settings?.spreadsheetId || settings.sheetsEnabled !== true) issues.push('Enable Sheets in the local control dashboard if Task Manager should read the archive');
  let calendarState = null;
  if (options.calendar && settings?.ownerPermissionId) {
    const delivery = createCalendarDelivery({ ownerId: settings.ownerPermissionId, calendarId: options.calendar.calendarId,
      store: createEncryptedStateFile(join(options.dataDirectory, 'calendar.bin'), options.stateKey),
      getAccessToken: () => { throw Error('doctor-does-not-use-tokens'); }, verifyAccount: () => settings.ownerPermissionId });
    try { const status = await delivery.status();calendarState = { state: 'valid', pending: status.pending, withheld: status.withheld };
      if (status.withheld) issues.push('Review withheld notices and explicitly re-enqueue only currently authorized work');
    } catch { calendarState = { state: 'needs-review' };issues.push('Calendar state needs review under its original owner; retain the encrypted file and reapprove unverified work'); }
    finally { delivery.close(); }
  }
  return { configurationValid: true, dataDirectory: options.dataDirectory,
    controlUrl: `http://127.0.0.1:${options.port}`, ingressUrl: `http://127.0.0.1:${options.ingressPort}/snapshots`,
    oauth: { configured, backendAvailable, redirectUri: `http://127.0.0.1:${options.port}/oauth/callback`, savedGrant: !!session?.credentials?.refresh_token },
    archiveCreated: !!settings?.dataset, sheetsEnabled: settings?.sheetsEnabled === true,
    calendarEnabled: !!options.calendar, calendarState, reviewerEnabled: !!options.reviewerToken, freshnessNotifications: options.freshnessNotifications,
    expectedCaptureSeconds: options.expectedIntervalMs / 1000, staleAfterSeconds: options.staleAfterMs / 1000,
    readyForOwnerSetup: configured && backendAvailable, issues };
}
