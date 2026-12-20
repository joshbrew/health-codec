# Background harvesting and notification service

The watch's opt-in App Service collects passive snapshots, the phone persists them before sending a receipt, and the Node service commits them to the owner's Drive and optional Sheets archive. Google refresh credentials stay on the server. Closing the watch page does not stop the enabled App Service. Firmware may replace its single service slot or require a restart after reboot; physical acceptance is still pending.

Software readiness steps **1–5 are implemented**. Step **6, real watch/phone/Google-account soak acceptance**, remains open. The included tests use synthetic accounts and readings. They do not establish battery life, continuous phone execution, Google delivery, or notification display.

## Start a persistent host

From the repository root, with Node 22.18+:

```sh
npm --prefix packages/health-codec-zepp install --no-save google-auth-library@11.3.1
node packages/health-codec-zepp/server/service-cli.mjs init
```

`init` creates `.local/health-codec-harvest/service.env` once, with a new encryption key. It refuses to overwrite the file or generate a replacement key over existing saved state, and does not print the key. Edit that file locally, retaining `HC_STORE_KEY` and the absolute `HC_DATA_DIRECTORY`. Set your OAuth client ID and secret; enable Drive and Sheets in the Google project. Use the redirect URI `http://127.0.0.1:8789/oauth/callback`. For reminders, enable Calendar API and set `HC_GOOGLE_CALENDAR=true` before signing in. Calendar scopes are requested only on opt-in: `calendar.events.owned` and `calendar.calendarlist.readonly`. Enabling Calendar after an earlier Drive-only login requires consent again.

```sh
node packages/health-codec-zepp/server/service-cli.mjs doctor
node packages/health-codec-zepp/server/service-cli.mjs start
```

Open the printed **local control** URL. Sign in as the intended owner, create the archive and enable Sheets. The saved offline grant is refreshed automatically. Temporary startup/refresh/provider failures back off; revoked or invalid grants require sign-in again. Filesystem/checkpoint integrity failures stop the affected pipeline for explicit repair. Disconnect stops acquisition and clears local OAuth credentials while preserving Drive files and grants.

The CLI automatically loads `service.env` in `HC_DATA_DIRECTORY` when no store key is already supplied in the environment. Every command also accepts `--config "path with spaces/service.env"`; existing environment variables take precedence. `--help` needs no key. `doctor` makes no Google request or SDK import: it checks configuration, decryptability of all known state files, optional OAuth backend availability and Calendar queue validity. It reports the exact callback URL, enabled features and next setup steps without tokens, account names or sensor values. A saved grant is a local observation, not proof it is still authorized remotely. A configured missing OAuth backend exits nonzero; unconfigured first-run accounts report their remaining setup steps.

For unattended use, check the OAuth project's audience/publishing state. External apps left in **Testing** receive refresh tokens that expire after seven days for this Drive/Calendar scope set. Moving to a production deployment requires the applicable Google publishing/verification steps; token refresh cannot bypass those limits. Revocation and Workspace policy can still require reauthorization. [Google refresh-token expiration](https://developers.google.com/identity/protocols/oauth2#expiration)

To see the ingest capability, run this **locally**, never in shared logs/chat:

```sh
node packages/health-codec-zepp/server/service-cli.mjs pairing
```

Enter that token and your HTTPS `/snapshots` URL in the mini app's Zepp settings. The upload token cannot read the dashboard, mutate sharing or create notifications. Secure the environment file and state directory to the service user, back them up together, and retain the same encryption key through restart. On Windows, the installer restricts the environment file ACL to the current user. Never copy real credentials into source, the watch build or the package. Generated default state/environment paths are ignored and excluded from package files.

## Keep it running

`deploy/install-windows.ps1` registers an explicit Task Scheduler task for the current user's logon, with limited privileges, restart-on-failure and no execution time limit:

```powershell
& ./packages/health-codec-zepp/deploy/install-windows.ps1 -EnvironmentFile ./.local/health-codec-harvest/service.env
# Add -StartNow only when ready. Inspect/remove an existing task before replacement.
```

The installer runs the read-only doctor before changing permissions or registering a task. This task resumes at logon and stops at logoff. Keep the laptop awake for continuous harvesting, or use a continuously available server. `deploy/health-codec-harvest.service` is a systemd template for boot-time operation: provision the `healthcodec` user, copy the package to `/opt/health-codec-zepp`, install its optional OAuth peer, place the environment file at `/etc/health-codec-harvest.env` with mode 600, and set `HC_DATA_DIRECTORY=/var/lib/health-codec-harvest`. The unit creates/owns that state directory with mode 700 using `StateDirectory`, including with `ProtectSystem=strict`; see the [systemd directory contract](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#StateDirectory=). Adjust the Node executable path if needed. Sign in over an SSH local forward to control port 8789; the OAuth callback also uses that forward. These assets are supplied for deployment; no OS task, service or public endpoint has been registered by the tests.

Configuration is checked before opening listeners or writing encrypted state. Ports must be distinct (zero is allowed only for non-OAuth test listeners); boolean flags accept `true`/`false`; notification features require Calendar. `HC_EXPECTED_CAPTURE_SECONDS` defaults to 60, `HC_STALE_AFTER_SECONDS` to 300 and must be at least the capture interval. `HC_ROTATE_AT_BATCHES` is 1–3500, `HC_MAX_WORKBOOK_CELLS` is 50000–8000000 and `HC_SOAK_HOURS` is 1–720. Set both OAuth client fields together. Use the same environment/configuration for doctor, pairing, interactive startup and the scheduled service.

One OS-owned loopback lease protects each canonical state directory. Process termination/reboot releases it; there is no stale PID-file override. A hash-selected port collision fails closed with `harvest-directory-lease-unavailable`: inspect the other listener or choose another data directory. Do not run another writer against the same Google dataset on another host; this is a local lease, not a distributed lock.

## TLS ingress and backend notices

The service has two distinct loopback listeners:

| Listener | Default | Access |
| --- | --- | --- |
| Local control | 8789 | Browser cookie, origin and CSRF checks; owner setup/sharing/OAuth/status |
| Ingress | 8790 | `/snapshots`: ingest capability; `/notices*`: separate reviewer capability; `/healthz`: `{ok:true}` only |

Use the supplied `deploy/Caddyfile` as a TLS proxy template, replacing its domain and provisioning DNS. It exposes only `/snapshots`, preserves authorization and rewrites Host for the strict loopback receiver. It never proxies the control listener. The receiver has its own body/time/connection limits even behind the proxy. See [Caddy's body-limit directive](https://caddyserver.com/docs/caddyfile/directives/request_body).

Reviewer notices default to loopback/private networking. If a separate trusted backend needs them, expose only those exact routes over your authenticated TLS/private ingress, with rate limits. Generate a **different** random 32-byte hexadecimal `HC_REVIEWER_TOKEN`, store it only in the backend/service secret configuration, and never put it in the watch or browser. This credential can create reminders for the one configured owner; your application must check reviewer role, recipient consent and record access before using it. It is not a multi-tenant API or an arbitrary-recipient mail service.

```js
// Trusted backend, after checking its authenticated reviewer's access/consent.
const response = await fetch('http://127.0.0.1:8790/notices', {
  method: 'POST',
  headers: {
    authorization: `Bearer ${process.env.HC_REVIEWER_TOKEN}`,
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    id: 'review_episode_123',
    title: 'Task Manager: review requested',
  }),
});
if (response.status !== 202) throw Error('Notice was not queued');
// POST {id} to /notices/acknowledge or /notices/cancel to remove future reminders.
```

Request-supplied principal, owner, calendar, recipients and attendees are not accepted. A browser Origin is rejected. Each notice has a stable business ID, optional ISO start/end/expiry, timezone, HTTPS link and up to five popup/email reminder overrides. Default timing is two minutes after first enqueue, with popup and email at event start. Zero-minute overrides are valid. [Google's event contract](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert)

## Embed in Task Manager or another backend

Only import the entry points you use. Data, Calendar REST, Drive and Sheets are portable modules without native SDKs; the Node host loads the Google OAuth SDK only when needed. Host construction starts the requested listeners; import alone does no I/O.

```js
import { startHostedService } from 'health-codec-zepp/server';
import { createTaskManagerNoticeSink } from 'health-codec-zepp/task-manager-notices';

const service = await startHostedService({
  stateKey,
  dataDirectory,
  clientId,
  clientSecret,
  calendar: {},
  // Supply application authorization if this process has authenticated reviewers.
  // Omit reviewerToken unless the separate backend HTTP pathway is needed.
});
const ownerId = service.host.ownerId;
if (!ownerId)
  throw Error(
    'Complete local owner sign-in before binding notification recipients',
  );
const recipientNotices = createTaskManagerNoticeSink({
  recipientUserPid: participant.user_pid,
  principal: ownerId,
  delivery: {
    enqueue: (notice, principal) => service.host.notify(notice, principal),
    cancel: (id, principal) => service.host.cancelNotice(id, principal),
    acknowledge: (id, principal) =>
      service.host.acknowledgeNotice(id, principal),
  },
  // Check authoritative server records, not a browser-supplied boolean.
  authorizeRecord: ({ record, recipientUserPid }) =>
    canNotifyRecipient(record, recipientUserPid),
  timezone: participant.timezone,
});
await recipientNotices.syncTask(task); // due date, reminder policy and recipient binding
await recipientNotices.flag(careAlert); // one stable ID per review episode
await recipientNotices.acknowledgeAlert(careAlert);
await service.close(); // drains admitted work before releasing the lease
```

Call these after the business record commits, and retry with the same task/episode identity after uncertain replies. One service/state directory is paired to one Drive owner; bind the participant to that owner through trusted configuration. No account lookup is inferred from a PID or email. The adapter validates the recipient PID and calls `authorizeRecord` for every action; only boolean `true` authorizes it. Default notification content is generic. `includeDetails:true` explicitly permits record text in Calendar; opt-in `appUrl` adds a deep link containing the record ID.

For current consent/role checks at delivery, supply `calendar.authorize` on the service. A custom policy replaces the default owner/reviewer policy; it can deny either principal. The callback receives the persisted original `principal`, `action`, `noticeId`, owner and calendar IDs. It runs at enqueue and again before delivery, including after provider reads. Return boolean `false` for revoked permission: the job becomes `withheld`, makes no subsequent event write and does not block unrelated authorized jobs. Re-enqueue explicitly after approval; supply a future `startsAt` if the old notice expired. Permit authorized cancellation/acknowledgement in your policy when consent withdrawal should remove existing reminders. A policy backend failure should throw an appropriate retryable error rather than pretend permission was granted. `authorizeRecord` remains the adapter's business-record check; your service policy owns ongoing consent/role checks.

The existing browser's Calendar mirroring also accepts zero-minute popup/email reminders. Choose one writer for a given reminder: existing browser task mirroring and this backend adapter have separate event namespaces. The adapter is an integration hook, not a second implicit browser poller. Browser wearable threshold evaluation still requires the app to remain visible; backend automation must consume its authoritative records or run its own rules. No new frontend or always-on threshold engine is implied.

## Delivery semantics and watch notifications

Calendar notices use an encrypted bounded outbox and deterministic event IDs, owner/account checks and conditional updates. A lost create reply is recovered by reading the same owned event. Retry waits, including quota delays during ownership checks, persist across restart. New work cannot bypass an active quota wait. Expired queued upserts do not become late alerts. Acknowledgement/cancellation disables future overrides and keeps the stable event with a generic audit title; it does not undo a notification already displayed. Terminal queue records can be pruned after 30 days; queued work is never silently evicted. The queue stops at 1,000 records rather than discarding work.

The canonical queue records require their original principal. Stored work lacking that provenance is retained and refused; `doctor` reports a queue needing review. Do not attribute it to the owner automatically. Keep an encrypted backup and reapprove work from your authoritative business records before replacing any unverified queue state. Withholding an update does not recall an already delivered Google event or notification.

`scheduled` means Google accepted the event. Reminder preferences are per authenticated user. A shared Drive grant or Calendar editor role does not grant permission to configure another user's reminders. [Google reminder semantics](https://developers.google.com/workspace/calendar/api/concepts/reminders)

To reach a watch, enable Google Calendar notifications on the phone and permit the Zepp companion to mirror the appropriate phone notifications. Test this exact watch/phone pairing: email, phone popup and watch mirroring depend on OS notification permissions, focus modes, connectivity and firmware. There is no direct background watch inbox/action API in this pathway, and no claim that the user saw or acknowledged a popup. Use explicit Task Manager acknowledgement for that business action. This is a reminder/review channel, not an emergency paging service.

## Archive continuity and bounded resource use

At 3,500 batches by default, the host closes a hash-verified immutable history manifest and links it from the stable root. It persists the rotation plan before changing Drive, resumes an uncertain commit with the same IDs, and settles any prepared upload before rotating. Dataset ID, root manifest ID, folder and batch IDs remain unchanged. Existing folder grants cover future parts. There is no automatic data deletion or ownership transfer.

Sheets switches to a new owner-bound workbook part at eight million allocated cells by default, before the provider's capacity boundary. The original workbook contains a small hidden `Health Codec archive` catalog. `readWearableSheet` follows relevant parts with the same date/source filters and merges/deduplicates late rows. File checkpoints, day-row positions and observation timestamps stay separate; rollover copies only relevant file offsets, not old row-tail positions. A target without readings is checked for its dataset binding and reset before replaying an interrupted seed, so a smaller retry selection cannot leave stale offsets behind. Current data is processed before bounded historical backfill. Original Task Manager workbook links continue to work. Direct Google Sheets users can inspect the catalog to open older/newer parts.

History traversal stops at 10,000 pages; a workbook family stops at 256 parts. The encrypted store is capped at 8 MiB and may stop earlier with unusually large metadata. Provision a new explicit archive at those bounds. The independent Google Health/Samsung/HealthKit publishers retain their own workbook lifecycle; this rotation is for Zepp's archive. Integrity mismatches stop writes without deleting readings or guessing offsets. Keep a single writer and inspect/repair under the same lease.

No idle Calendar polling occurs when its outbox is empty. Watch collection uses native minute events, phone delivery is event-driven, upload is batched, and Sheets/Calendar work is serialized with bounded request/write budgets and retry waits. Defaults favor a one-minute upload cadence; foreground capture and faster batching remain explicit sensor/session options. Nothing starts a raw/high-power watch sensor in the background.

## Freshness and acceptance

`await service.host.status()` includes `connection`, `drive`, `sheets.retry`, `calendar.retry` and `freshness`. Capture, reported phone persistence, durable host receipt, Drive commit and Sheets commit use separate fields. Phone time is advisory; a remote host cannot verify that clock. Future capture times flag `clock-skew`; new plausible observations recover it. Late uploads cannot move the newest valid capture backwards. Gap counts are estimates from capture intervals, not proof of missing sensor samples. `received` counts accepted receipt attempts, including retries; it is not a unique-record count. Host capacity is explicit, with unknown/busy state preserved; it does not measure an unreachable phone's offline backlog.

Set `HC_EXPECTED_CAPTURE_SECONDS` to your chosen watch cadence and `HC_STALE_AFTER_SECONDS` to a larger acceptable delay. Optional `HC_FRESHNESS_NOTIFICATIONS=true` with Calendar enabled opens one durable stale-harvest episode and cancels its future reminders after recovery. It starts after a first captured observation, avoids notification loops, and reports monitor storage failures with a sanitized code. This monitor observes harvesting, not clinical thresholds.

```sh
node packages/health-codec-zepp/server/service-cli.mjs soak
```

`HC_SOAK_HOURS` defaults to 72. The command starts the same service, samples once per minute, atomically checkpoints a redacted `soak-report.json` after each sample and at completion, and continues harvesting until stopped. Stop another instance first; the lease prevents competing writers. The report retains only aggregate counts and the last 64 pipeline samples; no account names, sensor values, pairing tokens or CSRF nonce. `runHarvestSoak` is also available for embedding and abortable shorter checks. A report alone cannot certify physical behavior.

Record model/firmware, phone/Zepp versions, interval, battery start/end and explicit outcomes for this real-device checklist:

- [ ] Enable selected metrics, close the app page and return to the ordinary watch face; confirm original capture times and omitted metrics across at least 72 hours.
- [ ] Disconnect/reconnect Bluetooth, remove phone networking, restart the companion and fill/recover bounded queues. Confirm watch receipt means phone persistence, and replay creates no duplicate business observations.
- [ ] Restart/terminate the host, reboot the laptop, cross access-token expiry, and interrupt Drive/Sheets requests after server commit. Confirm pending plans resume under the same owner/key.
- [ ] Exercise permissions, service replacement/reboot, pause, consent withdrawal and later re-enable. Confirm no withdrawn fields reappear from a retained retry.
- [ ] Lower rotation thresholds in a separate test archive, span midnight/timezones, upload late readings, and read through the original workbook link. Check closed parts, hashes, offsets and row identity.
- [ ] Test owner, named reader and explicitly public access, then revoke it. Verify uploader cannot control sharing/notifications, reviewer cannot ingest, and public ingress cannot reach `/api/*`.
- [ ] Test popup, email and phone-to-watch Calendar delivery, focus/notification permissions, duplicate retries, acknowledgement, cancellation, expiry and revoked grants. Record Google acceptance separately from actual display.
- [ ] Inspect freshness/skew/gap/capacity diagnostics and measure radio use, battery impact and recovery latency. Attach the redacted soak report and physical notes before marking step 6 accepted.

None of these physical/live-account boxes is checked by the synthetic tests or build.
