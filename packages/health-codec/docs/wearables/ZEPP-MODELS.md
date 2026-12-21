# Zepp model and setup boundaries

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The selected public software review is complete at **3/3**. The family remains **partial/gated**: working watch/Google and standard Strap software do not establish every product's radio, sensor history, firmware or account compatibility. The [machine observations](../../src/integrations/zepp/final-source.json) record those boundaries; the [final audit](../../evidence/audits/zepp-final-audit.json) records checks and remaining gates.

| Route | Implemented software | Remaining boundary |
| --- | --- | --- |
| Zepp OS watch | Heart rate, steps and sleep snapshots; passive background service; common getters; phone/host queues and Google archive | Actual firmware API level, selected permissions, layout/build target and physical/account acceptance |
| Original Helio Strap | Explicit heart-rate push setup, standard HRS probe/decoder and common browser/injected Capacitor handle | Physical model/firmware; optional standard RR/contact/energy fields are not guaranteed; no private history/raw PPG |
| Other watch shapes/models | Existing app scales its round layout to runtime width | Below API3.0 cannot use this build. Square/band layouts and exact other models need separate work |
| Helio Ring | Existing generic authorized store infrastructure only | No dedicated ring radio/history decoder or verified Zepp-specific store field map |
| Helio Strap Pro | Documented third-party heart-rate push is a candidate for explicit standard-service probing | Separate HR/waist components; no inferred base-Strap firmware compatibility or proprietary motion/history decoder |
| Phone health stores | Existing HealthKit/Health Connect readers for records actually shared and authorized | Observe publisher, native type, units and origin; Zepp account/app fusion does not identify a single physical sensor |
| Zepp partner cloud | Expected models/research and documented access gate | Enterprise/application/data approval and authorized contracts; no runnable vendor client/poller claimed |

## Minimal setup paths

For a watch app, check its **actual API_LEVEL**, round screen and firmware first. This build's canonical `app/app.json` requires **3.0**. The [official model table](https://docs.zepp.com/docs/reference/related-resources/device-list/) lists newer GTR4 firmware at API3.6/OS3.5; installed firmware can differ. App Service, permissions and LocalStorage use API3.0; do not lower the manifest to force an older watch to install. OS4-only automatic reload is not requested by this app, and reboot/replacement behavior needs physical testing. [API compatibility](https://docs.zepp.com/docs/guides/framework/device/compatibility/), [App Service start](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app-service/start/).

Build with the installed development tools using `npm run zepp:build`. A build does not open the simulator or prove hardware support. For local delivery, start only `npm --prefix packages/health-codec-zepp run receiver`; for owner-controlled Google delivery, configure [Google OAuth/host settings](../../../health-codec-zepp/GOOGLE.md) and use `npm run zepp:google`. Use a registered app ID and an authenticated HTTPS ingress for a real phone. Configure watch metrics and explicitly enable background; leave it disabled if only manual snapshots are wanted.

Attach the resulting receiver or a verified Google record with the [common client](../../../health-codec-zepp/DEVICE.md). `start({ metrics })` on that client configures its own read handle; it does not enable the native watch service, log in or change sharing. The [Helio Strap guide](HELIO-STRAP.md) is a separate Bluetooth path that needs neither the watch app nor Google. Install only the packages for the route you select; [backend boundaries](../start/BACKENDS.md) remain explicit.

For a phone-store route, use the existing [source selection and capability tools](../api/HEALTH-ORIGINS.md) after observing actual publisher/type metadata. Do not guess Zepp bundle/package identifiers or normalize an app summary into a ring measurement. The [ring manual](https://support.amazfit.com/us/amazfit_helio_ring/files/user-manual.pdf.pdf) describes watch/ring fusion in the phone app. Retain the store's provenance and native clock; do not equate account identity with hardware identity. The Pro [vendor reference](https://support.amazfit.com/en/amazfit_helio_strap_pro/docs/XAqjduUc8oe5NUx2HoMcv38RnJb) likewise describes distinct components and connection limits rather than a general raw-motion protocol.

## Background setup and cancellation

The permission page handles both an immediate authorized result and the asynchronous prompt. One setup attempt owns its callbacks: repeated taps cannot start several services, late grants after closing/deselecting all data do not start collection, and exceptions/denials release the page for retry. Native failure completions cannot overwrite a later intent. Collection intent is disabled before a stop attempt; a failed stop remains visible and retryable. User intent and the native running-service list remain distinct.

Zepp's public start/stop docs and installed SDK typedefs disagree about the immediate result type: their descriptions/error tables specify numeric zero success, while `Result` is typed boolean. The app follows the documented zero/error-code contract and uses the documented boolean `complete_func.result`; it does not silently reinterpret a boolean immediate result as success. Exact SDK/firmware behavior is a physical acceptance item. [Permission request](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app/requestPermission/), [query](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app/queryPermission/), [stop](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app-service/stop/).

Physical acceptance remains priority 1, last: watch firmware/API and permissions, background/ordinary watch-face behavior, restart/service replacement, battery/delivery gaps, BLE/mobile reconnect, selected-field delivery, actual Google account/ACL/recipient/public access and real Strap GATT fields. The simulator remains paused. Research/access gates are recorded rather than treating absent protocols or approvals as implemented features.
