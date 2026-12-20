import { createGoogleDriveArchive, driveBatchRows, parseDriveBatch, readPublicDriveFile } from 'health-codec-zepp/google-drive';
import { selectSnapshot, type ZeppSnapshot } from 'health-codec-zepp/data';
import { createSensorDriveQueue, type SensorQueueState, type SensorQueueStatus, type SensorQueueFlushResult } from 'health-codec-zepp/queue';
import { startGoogleHost, createMemoryState, type GoogleHostSession, type GoogleHostStatus, type GoogleHostSyncStatus, type GoogleHostOperationError } from 'health-codec-zepp/server';
import { createHealthApi } from 'health-codec/api';
import { zeppSnapshotDevice } from 'health-codec-zepp/device';
import { readWearableSheet, wearableSheetClient, wearableSyncTab, cloudSyncTab, cloudDayTitle, type WearableSheetTab } from 'health-codec-zepp/google-sheets';
import { createCalendarDelivery, type CalendarQueueState } from 'health-codec-zepp/calendar';
import { createTaskManagerNoticeSink } from 'health-codec-zepp/task-manager-notices';
import { startHostedService, runHarvestSoak, type GoogleHost } from 'health-codec-zepp/server';
import { walkDriveManifests } from 'health-codec-zepp/google-drive';

declare const runningHost: GoogleHost;
const calendar = createCalendarDelivery({ ownerId: 'owner', store: createMemoryState<CalendarQueueState>(), getAccessToken: () => 'token', verifyAccount: () => 'owner',
  authorize: context => context.action === 'upsert' && context.principal === context.ownerId });
const withheldNotices: number = (await calendar.status()).withheld;void withheldNotices;
declare const persistedNotices: CalendarQueueState;
const originalPrincipal: string = persistedNotices.rows[0].principal;void originalPrincipal;
const noticeSink = createTaskManagerNoticeSink({ delivery: calendar, recipientUserPid: 'recipient', principal: 'reviewer', authorizeRecord: context => context.recipientUserPid === 'recipient' });
await noticeSink.flag({ alert_pid: 'alert', user_pid: 'recipient', created_at: '2026-11-28T12:00:00Z', status: 'open', title: 'Review', recommendation: 'Check in' });
await runningHost.notify({ id: 'notice', title: 'Review', reminders: [{ method: 'popup', minutes: 0 }] }, 'owner');
// @ts-expect-error Calendar does not accept arbitrary recipient emails or attendee lists.
await runningHost.notify({ id: 'notice', title: 'Review', recipientEmail: 'other@example.com' }, 'owner');
// @ts-expect-error Canonical reminder methods are popup/email.
calendar.enqueue({ id: 'notice', title: 'Review', reminders: [{ method: 'sms', minutes: 0 }] }, 'owner');
const redacted = await runHarvestSoak({ host: runningHost, durationMs: 1 });
const staleCount: number = redacted.staleSamples;void staleCount;
// @ts-expect-error Redacted report never includes the control nonce.
redacted.csrf;
const persistentService = startHostedService({ stateKey: new Uint8Array(32), dataDirectory: '/private/harvest', calendar: {}, reviewerToken: 'b'.repeat(64) });void persistentService;
const freshness = (await runningHost.status()).freshness;
if (freshness.state !== 'unavailable') { const gapEstimate: number = freshness.estimatedMissedIntervals;void gapEstimate; }

const sheetClient = wearableSheetClient({ id: 'workbook', getAccessToken: () => 'synthetic-token' });
const orderedRanges: Promise<unknown[][][]> = sheetClient.valuesMany(["'Readings 2023-11-14'!A1:V1"] as const);
const sheetTabs: Promise<Map<string, WearableSheetTab>> = sheetClient.metadata();
// @ts-expect-error A1 range expressions are strings.
sheetClient.valuesMany([1]);
void orderedRanges;void sheetTabs;void wearableSyncTab;void cloudSyncTab;void cloudDayTitle;
import { createGoogleHealthSheetPublisher, type GoogleHealthSheetState } from 'health-codec-zepp/google-health-sheets';
import type { CloudEngine } from 'health-codec/cloud';
import type { createHealthConnect, createHealthKit } from 'health-codec/local/health';
import { createSamsungSheetPublisher } from 'health-codec-zepp/samsung-sheets';
import { createHealthKitSheetPublisher, type HealthKitSheetMetric } from 'health-codec-zepp/healthkit-sheets';
declare const cloudEngine: CloudEngine;
declare const hostStatus: GoogleHostStatus;
const hostRetryAt: number | undefined = hostStatus.sheets.retry.dueAtMs;
const hostRetryState: GoogleHostSyncStatus['state'] = hostStatus.drive.state;
const hostHealthRows: number | undefined = hostStatus.googleHealth?.result?.rows;
declare const operationError: GoogleHostOperationError;
const hostRetryAfter: number | undefined = operationError.retryAfterMs;
// @ts-expect-error Private host status does not expose access tokens.
hostStatus.drive.accessToken;
// @ts-expect-error Pipeline state has a concrete vocabulary.
const invalidHostState: GoogleHostSyncStatus['state'] = 'connected';
void hostRetryAt;void hostRetryState;void hostHealthRows;void hostRetryAfter;
if (hostStatus.pending && 'error' in hostStatus.pending) { const queueError: string = hostStatus.pending.error;void queueError; }
const hostSession: GoogleHostSession = {
  configured: true, profile: () => ({ sub: 'owner' }), accessToken: () => 'host-owned-token',
  begin: async () => 'https://accounts.google.com/example', complete: async ({ code, state }) => ({ code, state }), disconnect() {},
};
void startGoogleHost({ session: hostSession });
const publisher = createGoogleHealthSheetPublisher({ engine: cloudEngine, principalId: 'owner', ownerId: 'owner', targetUserId: 'participant',
  accountId: 'google-health', metrics: ['heart-rate', 'sleep'], store: createMemoryState<GoogleHealthSheetState>() });
void publisher;
declare const phone: ReturnType<typeof createHealthConnect>;
void createSamsungSheetPublisher({ client: phone, spreadsheet: 'example', fromTimeMs: 0, metrics: ['steps', 'nutrition'], getAccessToken: () => 'reader' });
declare const iphone: ReturnType<typeof createHealthKit>;
const applePublisher = createHealthKitSheetPublisher({ client: iphone, spreadsheet: 'example', fromTimeMs: 0, metrics: ['sleep', 'hrvSdnn'], getAccessToken: () => 'reader' });
void applePublisher.sync().then(({ emptyMetrics }): HealthKitSheetMetric[] => emptyMetrics);
void startGoogleHost;
const typedStore = createMemoryState<SensorQueueState>();
const archive = createGoogleDriveArchive({ expectedPermissionId: 'owner', getAccessToken: async () => 'token' });
const dataset = await archive.prepareDataset();
const rotation = await archive.prepareRotation(dataset);
const historyRoot = await archive.commitRotation(dataset, rotation);
for await (const page of walkDriveManifests({ manifest: historyRoot, readPage: link => link.fileId + (link.resourceKey ?? '') })) {
  const pageDataset: string = page.datasetId;void pageDataset;
}
// @ts-expect-error Rollover parts are numeric indices, never another owner's identifier.
archive.wearableSpreadsheet(dataset, { part: 'other-owner' });
const snapshot: ZeppSnapshot = { schema: 'health-codec.zepp.snapshot.v1', observedAt: 0, sleep: { info: { totalTime: 0 }, stages: [{ model: 0, start: 0, stop: 1 }] } };
const batch = await archive.prepareBatch(dataset, [selectSnapshot(snapshot, ['sleep'])], { deviceId: 'watch', receivedAt: [0] });
const data = await parseDriveBatch(batch.text, batch.sha256);
const row = driveBatchRows(data)[0];
const latitude: number | undefined = row.latitude;
// @ts-expect-error The archive exposes calibrated compass heading, not a magnetic field vector.
row.magnetometerX;
void latitude;
const sheet = await readWearableSheet({ spreadsheet: 'example', fromTimeMs: 0, toTimeMs: 1, getAccessToken: () => 'reader' });
const dailySheet = await readWearableSheet({ spreadsheet: 'example', fromTimeMs: 0, toTimeMs: 1, getAccessToken: () => 'reader',
  provider: 'zepp-os', deviceId: 'watch', metric: 'steps', latestPerDayTimezone: 'America/Los_Angeles', limit: 28 });
const nativeDailyTime: number | undefined = dailySheet.rows[0]?.observedAt;void nativeDailyTime;
const sourceProvider: string | undefined = sheet.rows[0]?.provider;
void sourceProvider;
const count: number | undefined = data.records[0].data.steps?.current ?? undefined;
// @ts-expect-error Native sleep info is typed, not an arbitrary record.
data.records[0].data.sleep?.info?.unknownField;
// @ts-expect-error Ownership transfer is not a share role.
archive.shareWith(dataset, { email: 'x@example.test', role: 'owner' });
// @ts-expect-error Metrics have a concrete vocabulary.
selectSnapshot(snapshot, ['unknown']);
let state: SensorQueueState | null = null;
const queue = createSensorDriveQueue({ archive, dataset, deviceId: 'watch', store: { load: async () => state, save: async value => { state = value; } } });
await queue.enqueueBatch([snapshot]);void count;
const queueStatus: SensorQueueStatus = await queue.status();
const queueResult: SensorQueueFlushResult = await queue.flush();
const committedFile: string | undefined = queueResult.descriptor?.fileId;
// @ts-expect-error Queue status deliberately avoids reading every raw snapshot body.
queueStatus.snapshots;
void committedFile;
await typedStore.save(state);
await readPublicDriveFile({ fileId: dataset.manifestId, apiKey: 'key' });
const native = { readSnapshot: async () => snapshot, nativeOnly: (id: string) => id };
const watch = createHealthApi({ watch: zeppSnapshotDevice(native) }).device('watch');
await watch.start({ metrics: ['sleep', 'heartRate', 'accelerometer'] });
const motion = await watch.getAccelerometer();
if (motion.status === 'ok') {
  const x: number = motion.data.accelerometer.samples[0][1];
  // @ts-expect-error Motion tuples contain observation time and three axes.
  motion.data.accelerometer.samples[0][4];
  void x;
}
const sleep = await watch.getSleep();
if (sleep.status === 'ok') {
  const minutes: number | undefined = sleep.data.sleep.info?.totalTime;
  const clock: number = sleep.raw.observedAt;
  // @ts-expect-error No invented UTC timestamp for a native sleep stage.
  sleep.data.sleep.stages?.[0].timestamp;
  void minutes;void clock;
}
const exactNative: string = watch.api.nativeOnly('watch');void exactNative;
const coherent = await watch.command('snapshot');
if (coherent.status === 'ok') { const current: number | null | undefined = coherent.data.heartRate?.current;void current; }
// @ts-expect-error Snapshot fields are not arbitrary history pagination arguments.
watch.getSleep({ since: 0 });
// @ts-expect-error No Zepp raw PPG snapshot metric is documented.
watch.start({ metrics: ['ppg'] });
// @ts-expect-error Concrete native client method preserves its argument type.
watch.api.nativeOnly(1);
await watch.disconnect();
