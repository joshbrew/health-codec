# Zepp / Amazfit

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../ZEPP.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md) · [Example](../../../RECIPES.md#zepp-watch-to-google-drive-and-sheets)

**GTR4 app/foreground/background → phone → host → Drive/Sheets**

Watch build, synthetic queues and selected software checks. Physical GTR4, background reliability and live Google acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { zeppSnapshotDevice } from "health-codec-zepp/device"
~~~

<!-- end overview -->

Integration ID: `zepp`. [Full guide](../../../ZEPP.md). [Machine-readable routes](integration.json).

Selected review **3/3 complete**, overall **partial/gated**: [final model/access sources](final-source.json) and the [setup matrix](../../../ZEPP-MODELS.md) separate watch API/layout, Ring, Pro, store provenance and approved cloud access. The [common watch/archive workflow](../../../../health-codec-zepp/DEVICE.md) provides `zeppSnapshotDevice` from `health-codec-zepp/device`; [workflow sources](workflow-source.json) document native clocks/subscriptions and Google access. The [Helio Strap broadcast handle](../helio-strap/README.md) remains separate. Existing Google delivery remains the selected cloud bypass.

- native: watch app and passive App Service implemented; physical GTR 4 validation pending. Sources: [../../../../health-codec-zepp/app/lib/sensors.js](../../../../health-codec-zepp/app/lib/sensors.js), [../../../../health-codec-zepp/app/app-service/collector.js](../../../../health-codec-zepp/app/app-service/collector.js), [../../../../health-codec-zepp/README.md](../../../../health-codec-zepp/README.md). Imports: `health-codec-zepp/data`.
- cloud: Google Drive bypass implemented; live account validation pending. Sources: [../../../../health-codec-zepp/lib/google-drive.mjs](../../../../health-codec-zepp/lib/google-drive.mjs), [../../../../health-codec-zepp/lib/queue.mjs](../../../../health-codec-zepp/lib/queue.mjs), [../../../../health-codec-zepp/server/google-host.mjs](../../../../health-codec-zepp/server/google-host.mjs), [../../../../health-codec-zepp/GOOGLE.md](../../../../health-codec-zepp/GOOGLE.md). Imports: `health-codec-zepp/google-drive`, `health-codec-zepp/queue`, `health-codec-zepp/server`.
- cloud: Zepp Cloud expected-model research only; client deferred in favor of Google. Sources: [cloud/models.ts](cloud/models.ts). Imports: No runnable route.



Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## Zepp / Amazfit

Selected public software review **3/3 complete**; overall family **partial/gated**. [Helio Strap broadcast](../../../HELIO-STRAP.md) and the optional [watch/Google common workflow](../../../../health-codec-zepp/DEVICE.md) provide typed native/common access. The [model and setup matrix](../../../ZEPP-MODELS.md) separates watch API/layout requirements, Ring, Pro components, phone-store provenance and partner-cloud approval. Background permission setup now handles immediate/late/duplicate results and changed selection. [Final observations](../../../src/integrations/zepp/final-source.json), [final audit](../../../zepp-final-audit.json). Physical/accounts remain deferred; simulator stays paused.

The [standalone Zepp package](../../../../health-codec-zepp/README.md) owns the watch app, companion and optional Google host. [Google dataset/API guide](../../../../health-codec-zepp/GOOGLE.md). [Route metadata](../../../src/integrations/zepp/integration.json). [Coverage audit](../../../zepp-coverage.json).

The watch sends selected native readings through the Zepp phone companion and authenticated host to the user's Drive archive. One-minute delivery is the default for foreground batches and passive background snapshots. The watch settings expose 18 selectable readings, including foreground motion, GPS, barometer and compass. Optional Google Sheets sync publishes sparse, timestamped rows with source identity. The Task Manager Wearable data dashboard reads the spreadsheet and imports reviewed values to the active profile. Named reader/editor grants and link-public reading remain explicit owner actions. [Collection and import guide](../../../../health-codec-zepp/GOOGLE.md)

Public imports belong to optional `health-codec-zepp/{device,data,google-drive,queue,server}`. Only `/device` needs the optional `health-codec` peer; data/Drive/queue/server do not. Core gains no Zepp/Google dependency. API-level 3.0+ is required by the watch app's App Service/LocalStorage. See the standalone guide for GTR 4 firmware, registration and physical phone HTTPS setup.

The updated preflight passed 58 focused checks, strict types, the official GTR 4 build, isolated package installs and an Edge module worker. The portable server works without core or the Google SDK. Real-watch background behavior and live Google-account delivery remain pending.

`cloud/models.ts` remains expected-model research,not a client or live entitlement. Current [partner onboarding](https://devopen.zepp.com/docs/getting-started/partner-onboarding) requires enterprise/application/data approval and distinguishes health-summary push from activity FIT ping-pull. No universal polling is inferred,and the requested Google bypass remains intact. No enterprise access,private strap history or Helio Ring native sensor compatibility is claimed.
