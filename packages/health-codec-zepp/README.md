# Health Codec · Zepp OS

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/src/integrations/zepp/README.md) · [Zepp OS](https://docs.zepp.com/) · [Google Drive API](https://developers.google.com/drive/api/quickstart/nodejs)

Independent watch app, companion outbox and Google Drive sensor archive. **Watch → Bluetooth → Zepp phone side service → your host → Google Drive.** This data path bypasses Zepp Cloud; the Zepp companion still provides the watch transport. Google authorization and refresh tokens stay on your host.

The selected software review is **3/3 complete**, with model/approval/physical limits recorded in the [setup and model matrix](../health-codec/docs/wearables/ZEPP-MODELS.md). Harvesting readiness **steps 1–5 are implemented**: durable receipts, archive/workbook rotation, persistent hosting, freshness diagnostics and Calendar reminders/reviewer notices. [Service setup, recipes and step 6 physical acceptance checklist](SERVICE.md). Ring, Strap Pro motion and another watch's API/layout are separate cases. This app does not promise automatic restart across firmware/reboot/service replacement.

For persistent collection, run the [service CLI](SERVICE.md#start-a-persistent-host): `init`, edit the generated local configuration, then `doctor` and `start`. Configuration loads automatically or through `--config`; the doctor checks local setup without contacting Google. Queue delivery rechecks current authorization, and withdrawn permission leaves notices withheld for explicit review.

## Quick start

Node 22.18+ is required. From the repository root:

```sh
npm --prefix packages/health-codec-zepp install
npm run zepp:build
npm run zepp:google
```

Open the dashboard address printed by the Google command. Configure your own Google client first as described in [GOOGLE.md](GOOGLE.md); building and the local memory receiver need no Google keys. Nothing signs in, uploads or grants public access simply by importing the modules. The CLI starts only the selected host/tool; `build` does not launch a simulator.

Use `npm run zepp:preview` later to generate Zepp's installation QR for the real watch. It requires a developer app ID registered to your Zepp account: replace the development `appId` in `app/app.json` before publishing/installing through your account. The current target is **Amazfit GTR 4**, API level 3.0+. If “GT4” refers to another manufacturer, that watch requires its own integration. Update GTR 4 firmware before testing App Service; the [official device table](https://docs.zepp.com/docs/reference/related-resources/device-list/) lists newer GTR 4 firmware at API 3.6 / Zepp OS 3.5. Earlier firmware differs.

On a physical phone, `127.0.0.1` is the phone itself. Configure a trusted HTTPS `/snapshots` ingress and its pairing capability in the mini app's **Zepp settings**; do not expose the local dashboard or its OAuth endpoints to the internet. The demo host is loopback-only. A production server can use the portable queue behind its own HTTP/socket authentication and TLS.

## Watch behavior

The main page shows background service status and the last heart-rate, step and sleep readings. **Start syncing** requests background permission and starts the native App Service. **Pause sync** disables collection before stopping it. Closing the page releases its UI controls while the enabled service continues. **Sensors & schedule** selects data and cadence. **Live sensor session** opens the foreground workbench for high-rate streams and manual sends.

The foreground workbench retains **Start sync**, **Send sample** and **Pause**. Its timer and live subscriptions close with that page. Unsaved foreground samples remain in watch memory until sent or the session ends. The home page reads passive previews without starting continuous sensors.

Home and live previews read only selected heart-rate, step and sleep metrics. Unselected cards stay empty; real zero step/sleep readings remain visible. Other selected metrics are collected for delivery rather than read just to populate these three cards. Split foreground windows resume at the first group the phone has not acknowledged, retaining the exact fragment IDs, observation times, samples and overflow counts. A companion receipt must contain boolean `accepted: true` before a group is removed.

Live delivery rechecks the selected metrics before sending another group and after each reply. Changing the selection stops the old session and clears its unsent watch-side groups; start again to acquire under the new selection. Pause/destroy generations fence late replies and failures so they cannot send more fragments or replace the current UI status. If native cleanup fails, **Retry Pause** stays visible and the settings button waits for a successful release. Previously acknowledged groups remain in the phone outbox under their original binding. Background split delivery also filters remaining parts against the current selection and requires a matching durable phone receipt before advancing.

**Sensors & schedule** pages through 18 selectable readings. The default selection is heart rate, steps and sleep. The live batch interval defaults to 60 seconds. Available settings are 15, 30, 60, 120, 300, 600, 1800 and 3600 seconds. Every selected native callback is timestamped on arrival within the bounds below. Slower readings keep their own times and a window can contain a single metric or sample.

The watch sensor coordinator allocates native instances only when a selected read/start or explicit `.api` getter needs them. Steps-only or battery-only collection does not construct heart-rate or sleep sensors. Failed passive constructors omit only their metric and retry on a later selected read; unavailable device metadata does not suppress readings. Native `.api.heartRate`, `.api.steps` and `.api.sleep` preserve instance identity and SDK method hints. Selected live core startup still rolls back on failure, and cleanup failures retain the existing retry requirement. [Watch sensor lifecycle and type checks](GOOGLE.md#watch-sensor-initialization)

Accelerometer and gyroscope use the highest SDK frequency mode. GPS, barometer and compass use their native change events. On supported API 4 firmware, compass also requests the highest mode. Actual callback rates depend on firmware and sensor state. GPS needs a valid fix and compass needs calibration. A window can hold 2,048 readings per motion axis group, 512 heart-rate samples and 256 readings each for GPS, barometer, compass or a metric with native change events. Overflow discards the oldest unsubmitted callbacks and records a count. [Accelerometer](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Accelerometer/) · [Gyroscope](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Gyroscope/) · [GPS](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Geolocation/) · [Barometer](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Barometer/) · [Compass](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Compass/)

Background collection is opt-in. Zepp App Service uses the native minute event after the page closes. Its default is one minute and the selector offers 1, 2, 5, 10, 15, 30 or 60 minutes. A previously saved interval is preserved. It reads selected passive snapshots and permits one message in flight. The five foreground sensors stay scoped to the live session. Normal watch use, battery impact and behavior after closing the page or rebooting require a device run. Pausing the phone queue suspends uploads. Stop collection on the watch to withdraw background consent. [Zepp App Service limits](https://docs.zepp.com/docs/guides/framework/device/app-service/)

The collector journals one bounded capture window before background transmission. Native minute wakes retry its original packet IDs/data until the phone confirms persistence. Every wake checks consent, including off-cadence/in-flight wakes. Withdrawn fields cannot return to a retained retry; changed payloads get new IDs so stale receipts cannot remove them. Selection/enable revisions also invalidate an old window after stopped-service consent changes. Session guards fence old callbacks/completions after destroy/restart. No global timer or watch HTTP is installed. [Watch journal and receipt contract](GOOGLE.md#durable-background-handoff)

The phone persists accepted snapshots before reporting success to a foreground request. Delivery-status writes and observer callbacks are best-effort and cannot invalidate that durable acceptance. A failed outbox write still refuses acceptance. Only HTTP 202 with boolean `accepted: true` removes acknowledged rows; malformed responses or failed local commit leave them available for retry. The outbox keeps its original pairing and observation times, and a restarted empty or paused queue reports its actual pending count.

Phone acceptance and archive ingestion use one shared canonical snapshot validator. Invalid native shapes, times or extra fields are rejected before persistence/acknowledgement. Restored outboxes validate their row shape, original endpoint/pairing, snapshot and size limits; damaged state stays retained and blocks sending. An unchanged validated storage string reuses a bounded cache, while failed saves cannot change that cache. Key order does not create a new duplicate observation. [Phone outbox validation and recovery](GOOGLE.md#phone-outbox-validation-and-recovery)

On the host, manual and scheduled Drive/Sheets publishing share one retry scheduler implementation. Manual failures schedule recovery; repeated calls and reconnects retain active quota waits. Drive, Zepp Sheets and optional Google Health publishing expose separate typed status/deadlines while sharing the host operation lock. OAuth reconnection resumes a pending outbox without another watch upload. Retry state is in memory; encrypted queue/checkpoint data keeps its existing persisted format. [Host recovery and retry status](GOOGLE.md#host-recovery-and-retry-status)

A login callback arriving during publishing returns `409 busy` and leaves the current connection intact. Await the idempotent `host.close()` before reopening a durable directory: it aborts transports, stops scheduling and waits for admitted work, preserving saved immutable upload plans for restart. Custom adapters must honor cancellation/deadlines. [Host lifecycle contract](GOOGLE.md#host-recovery-and-retry-status)

Queue restoration validates the exact prepared records before resuming an upload. Failed saves preserve prior state even with a store that returns shared objects. Invalid checkpoints remain retained and report an integrity error; status reads check metadata without rehashing the whole outbox. Original receipt times and valid immutable upload plans survive recovery. [Retained queue contract](GOOGLE.md#restoring-a-retained-queue)

Zepp Sheets publishing checks each touched day's header and committed tail before appending. Missing ledgers or untracked cells block publishing instead of overwriting data; blank tabs left by interrupted creation recover automatically. Small batched reads avoid scanning completed history. The shared Sheets client includes typed native request handles and ordered multi-range reads. [Sheets layout and recovery](GOOGLE.md#spreadsheet-rows-and-import-state)

Failed host requests wait before the next event-driven attempt: network/temporary/429 failures back off from one minute to 15 minutes, while pairing and other permanent 4xx rejections wait five minutes. Numeric or standard HTTP-date `Retry-After` headers can extend the wait up to 24 hours. New samples and repeated flush calls do not bypass it. Waits are scoped to the original endpoint/pairing and reset after successful local acknowledgement. No timer is added: another sensor wake, companion startup/settings change or explicit send must occur after the deadline. Retry state is in memory and resets when the companion restarts; the outbox itself stays persisted. Phone storage/OS lifetime and real HTTP timeout behavior still require physical testing.

The additional passive readings are calories burned, distance, standing, fat-burning time, PAI, blood oxygen, stress, skin temperature, wear status and battery. The watch reads an optional sensor only when selected. In the foreground it also listens for native changes to steps, calories burned, distance, standing, fat-burning time, blood oxygen, stress, wear status and battery. Blood oxygen keeps the SDK's reported measurement time and status without starting a new measurement. The public watch SDK documents calories burned. Food logs need a separate authorized source. [Zepp Calorie API](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Calorie/) · [Nutrition source and sync state](GOOGLE.md#spreadsheet-rows-and-import-state)

Zepp allows one continuously running App Service at a time, so another service may replace it. Background heart rate means the watch's last/resting values, with `current: null`; fresh continuous heart-rate callbacks belong to the foreground session. This is **not raw PPG, RR/HRV, EEG or a complete historical health-store export**. No fabricated samples or optical waveforms are derived from heart-rate estimates.

The watch journal alternates two bounded checksum-verified files and reads back each commit. Writes defer while the display is on, proceeding when screen-off or AOD is reported; uncommitted data is not transmitted. A torn slot can recover the preceding checked slot, with possible replay. The phone stores the canonical snapshot before returning a receipt; the host independently stores its outbox before HTTP acknowledgement. Drive retries reuse prepared file IDs and immutable bodies. This retains one capture window, not an accumulating offline history: later intervals wait while that window is pending. Physical power-loss durability, battery use and native background transport remain acceptance tests.

## Structure and public modules

| Folder / import | Purpose |
| --- | --- |
| `app/lib/sensors.js`, `app/lib/foreground.js` | Passive reads, foreground subscriptions and timestamped sensor buffers |
| `app/page/`, `app/app-service/` | Foreground controls, consent and background lifecycle |
| `app/app-side/`, `app/setting/` | Phone delivery and endpoint/pause settings |
| `health-codec-zepp/data` | Concrete snapshot/sleep/stage types, validation, metric selection and summaries |
| `health-codec-zepp/device` | Optional common getters and one-snapshot command; exact host client on `.api`. [Usage and I/O](DEVICE.md) |
| `health-codec-zepp/google-drive` | Portable REST archive, typed manifests/batches, sparse spreadsheet rows, ACL controls and private/public readers |
| `health-codec-zepp/google-sheets` | Provider-neutral wearable reads by observation time, metric and device |
| `health-codec-zepp/google-health-sheets` | Optional Google Health/Fitbit publisher for authorized cloud accounts |
| `health-codec-zepp/queue` | Awaited durable sink, retry plans and bounded deduplication |
| `health-codec-zepp/calendar` | Portable owner-bound reminder outbox with stable event IDs, expiry, acknowledgement and retry |
| `health-codec-zepp/task-manager-notices` | Authorized Task/CareAlertRecord notification adapter with generic content by default |
| `health-codec-zepp/server` | Optional Node host/service, isolated ingress, freshness/soak reporting and encrypted/memory stores |
| `deploy/` | Explicit Windows logon task, systemd and TLS ingress templates |
| `scripts/` | Pinned official Zeus toolchain and diagnostics |

Portable data/archive/queue modules import no Node, DOM SDK or runtime dependency. The optional host loads the official Google OAuth library only for login/refresh; explicitly install `google-auth-library@11.3.1` for that route. The receiver and server imports work without it. Watch build tools and pinned ZML are development dependencies, excluded from consumer runtime installation. Existing device-decoder packages are not runtime dependencies. See the [backend installation map](../health-codec/docs/start/BACKENDS.md).

Other tool commands: `npm --prefix packages/health-codec-zepp run receiver` (bounded memory-only receiver), `doctor`, `dev`, `simulator`, `login` and `bridge`. Simulator work is deliberately paused; there is no need to run it before real-watch testing. Pass target overrides after `--`, e.g. `npm --prefix packages/health-codec-zepp run build -- --target "Amazfit GTR 4"`. Zeus uses the device name, not the `round` asset target.

`build` and `preview` use an isolated unpaired copy of the app. Pair the physical phone through Zepp settings with the HTTPS endpoint and its matching ingest token. The local development fallback is used as a pair for `dev`. The outbox keeps each record tied to its original pairing.

## Validation and next physical test

Focused checks cover native capture and batching, background retry and page-exit behavior, pairing isolation, Sheets backfill, and Google Health corrections and removals. The Task Manager browser check covers Drive discovery, watch and cloud rows, filters, one-minute refresh with late uploads, preview isolation, account switching, phone layout and duplicate-safe tracker import. Open Trackers → Wearable data → Preview Zepp to see the dashboard with labeled example data. Connect Google and choose Find in Drive or paste an authorized spreadsheet link to load real readings. Strict consumer types pass. Sustained Bluetooth throughput, live watch behavior, and Google-account acceptance remain pending.

For the GTR 4 test: verify API level and permissions; install the registered app; pair the phone to your HTTPS sink; select one metric and verify omitted metrics never reach the archive; enable background and return to the ordinary watch face; check delivery and sleep units; disconnect/reconnect Bluetooth and phone networking; pause/resume delivery; reboot and inspect service status; deny/revoke permissions; stop collection; verify named-reader access and public access only after explicit owner action. Measure battery and delivery gaps instead of assuming simulator behavior predicts them.

Use `npm run zepp:test` for focused checks. [GOOGLE.md](GOOGLE.md) contains the data contract, ownership, account isolation, sharing, limits, storage and embedding examples.

The common-device tests also require the local `health-codec` package to be built and available as the optional peer in this package's development environment. The browser proof additionally uses a host-installed Playwright/browser; installed-package proofs pack local tarballs and install offline with scripts and optional dependencies disabled. These proof tools are development-only and are not loaded by a consumer import.
