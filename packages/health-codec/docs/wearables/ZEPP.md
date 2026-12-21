# Zepp / Amazfit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Zepp / Amazfit](../../src/integrations/zepp/README.md)

**External resources** · [Supported watches](https://docs.zepp.com/docs/reference/related-resources/device-list/) · [Compatibility](https://docs.zepp.com/docs/guides/framework/device/compatibility/) · [Permissions](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app/requestPermission/) · [Google Sheets setup](https://developers.google.com/sheets/api/quickstart/nodejs)
<!-- end guide navigation -->

Selected public software review **3/3 complete**; overall family **partial/gated**. [Helio Strap broadcast](HELIO-STRAP.md) and the optional [watch/Google common workflow](../../../health-codec-zepp/DEVICE.md) provide typed native/common access. The [model and setup matrix](ZEPP-MODELS.md) separates watch API/layout requirements, Ring, Pro components, phone-store provenance and partner-cloud approval. Background permission setup now handles immediate/late/duplicate results and changed selection. [Final observations](../../src/integrations/zepp/final-source.json), [final audit](../../evidence/audits/zepp-final-audit.json). Physical/accounts remain deferred; simulator stays paused.

The [standalone Zepp package](../../../health-codec-zepp/README.md) owns the watch app, companion and optional Google host. [Google dataset/API guide](../../../health-codec-zepp/GOOGLE.md). [Route metadata](../../src/integrations/zepp/integration.json). [Coverage audit](../../evidence/coverage/zepp-coverage.json).

The watch sends selected native readings through the Zepp phone companion and authenticated host to the user's Drive archive. One-minute delivery is the default for foreground batches and passive background snapshots. The watch settings expose 18 selectable readings, including foreground motion, GPS, barometer and compass. Optional Google Sheets sync publishes sparse, timestamped rows with source identity. The Task Manager Wearable data dashboard reads the spreadsheet and imports reviewed values to the active profile. Named reader/editor grants and link-public reading remain explicit owner actions. [Collection and import guide](../../../health-codec-zepp/GOOGLE.md)

Public imports belong to optional `health-codec-zepp/{device,data,google-drive,queue,server}`. Only `/device` needs the optional `health-codec` peer; data/Drive/queue/server do not. Core gains no Zepp/Google dependency. API-level 3.0+ is required by the watch app's App Service/LocalStorage. See the standalone guide for GTR 4 firmware, registration and physical phone HTTPS setup.

The updated preflight passed 58 focused checks, strict types, the official GTR 4 build, isolated package installs and an Edge module worker. The portable server works without core or the Google SDK. Real-watch background behavior and live Google-account delivery remain pending.

`cloud/models.ts` remains expected-model research, not a client or live entitlement. Current [partner onboarding](https://devopen.zepp.com/docs/getting-started/partner-onboarding) requires enterprise/application/data approval and distinguishes health-summary push from activity FIT ping-pull. No universal polling is inferred, and the requested Google bypass remains intact. No enterprise access, private strap history or Helio Ring native sensor compatibility is claimed.
