# Moxy Rev A converter codec and owned serial/common route

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../MOXY-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Selected Rev A converter serial feed and host TCP composition**

Independent frame/common/browser/Node worker baseline checked. Broader ANT/BLE/runtime and physical acceptance remain.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { moxyDevice } from "health-codec/local/moxy"
~~~

<!-- end overview -->

See [integration.json](integration.json) for owned files and routes, [../../../MOXY.md](../../../MOXY.md) for the public contract and [../../../MOXY-AUDIT.md](../../../MOXY-AUDIT.md) for final source/model/resource limits.

This folder owns the bounded Rev A codec, native connection, session types and canonical common factory. Shared byte-session/serial/pull tools supply ownership, deadlines and lifecycle; optional worker/HTTP/TCP composition does not force a backend install. Selected converter baseline3/3 complete;overall partial/contract-gated for direct radio/stored/cloud/native-export routes. No physical/current model acceptance,old device-decoder dependency or vendor backend is required.

<!-- generated driver guide -->

## Moxy: selected converter baseline 3/3

The independent Rev A converter codec, owned native/common route and final source/model/resource audit are complete. **Overall Moxy remains partial/contract-gated**, not a claim that every generation, radio mode, stored export or cloud API is implemented. [MOXY.md](../../../MOXY.md) is the canonical developer workflow; [moxy-final-audit.json](../../../moxy-final-audit.json) records the checked scope and outstanding contracts. Physical/current firmware acceptance stays priority1,last.

| Route or model boundary | Implemented scope / remaining evidence |
| --- | --- |
| ANT Analog Manual Rev A converter | Independent20-byte envelope,channels1..15,raw8-byte pages;explicit profile1/page1 tHb/SmO2 projection. |
| Native/common converter acquisition | `connectMoxy`, `moxyDevice`, `getNirs`, stream and raw `.api.connection().read()`;host-pinned source/channel and exclusive shared ownership. |
| Browser/worker serial | Existing explicit Web Serial facade;actual module-worker structural peer verified. Authorized physical port/electrical settings and current hardware remain priority1. |
| Optional Node TCP/worker HTTP | Host-approved byte tunnel,authenticated request/response and exact typed arrays verified. No assertion of native Moxy Wi-Fi;no backend dependency in core. |
| Other converter profiles/pages | Every native byte retained. No extra ANT+ sports profile decoder,rate,identity or loss-counter inference. |
| Moxy5 direct BLE | Current owner's manual confirms BLE/app workflows,but does not supply complete service/characteristic/page/control contracts. Not implemented;need exact model/firmware,bytes,acknowledgments and lifecycle vectors. |
| Current stored measurements / Settings / Portal | No stored-record/cloud endpoint/auth/share schema inferred from an app workflow. Versioned records,ownership,clocks,missing/status and export samples required. |
| Historical direct USB / CSV | Pinned original GoldenCheetah source inspected only. No engineering/download/erase commands,CSV parser,current-year insertion,timezone guess,row sorting or segment deletion adopted. Exact old model/protocol/time/column/sentinel contract required. |
| Raw ANT / full ANT+ acquisition | Existing generic ANT framing is separate. No network key,licensed profile/channel negotiation or inferred Moxy model support bundled. |
| Analog output / raw optical signals | No analog DAQ/calibration integration or raw detector/PPG access inferred from processed tHb/SmO2. Separate documented acquisition contracts required. |
| FIT / third-party receivers | Existing generic file/receiver routes are separate capabilities,not a new Moxy firmware/developer-field export acceptance claim. |

The manufacturer's [Moxy5 owner's manual Rev3](https://my.moxymonitor.com/hubfs/Software/Moxy5%20Owners%20Manual-Rev%203.pdf), PDF pages3,7and8, separately describes relative tHb and configurable update modes. It does not attest the Rev A converter's current firmware compatibility or fill in its wire sentinels. `thb.unit:null` therefore remains;no fixed cadence or clinical concentration conversion is added. Marketing pages and historical generations have different hardware descriptions,so a vendor name is not a universal model selector.

The Rev A framing source remains pinned by digest in the step1 audit. The current owner's manual,manufacturer Settings/device pages and pinned historical USB implementation are context-specific sources,not interchangeable wire specifications. No vendor code,PDF,firmware,license key,account credentials or downloaded backend is distributed by this increment.

The resource sweep confirms one20-byte decoder buffer,at most15assignments,one bounded copied input chunk (64KiB default,1MiB maximum),one reader,no retained output history and no background reads/per-frame worker creation. This describes owned buffers and control flow,not a whole-process heap or physical-throughput guarantee. Common unrelated-frame skipping is bounded;native reads preserve all frames in arrival order. Host receipt clocks and local accepted-frame indices stay distinct from sensor clocks and radio-loss detection.

Three new regressions supplement the33codec/session checks: a full1MiB chunk yields52428complete frames plus one completed suffix frame with the next chunk's clock;oversized input fails before decoding;unsettled readiness/read operations force bounded cleanup and late completion neither emits data nor releases quarantine. Existing100000-frame codec,4096-frame browser/common and actual TCP/threaded HTTP proofs remain synthetic. Strict public hints,registry,archive and isolated install checks cover the published entry boundaries. No physical signal,account,medical interpretation,total-RAM measurement or throughput guarantee is claimed.

Remaining routes are tracked as explicit contract follow-ups;they do not block completion of the selected converter baseline. Priority7 advances to Artinis,then NIRx.
