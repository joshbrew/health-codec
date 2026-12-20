# Artinis OxySoft / Brite Connect LSL

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../ARTINIS-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Observed OxySoft/Brite LSL, gateway and scoped standard SNIRF**

Actual liblsl/browser path checked. Proprietary formats, direct radio/controls and current models remain gated.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { artinisDevice } from "health-codec/local/artinis"
import { artinisGatewayDevice } from "health-codec/local/artinis"
import { artinisDevice } from "health-codec-node/artinis"
import { artinisSnirfDevice } from "health-codec/files/artinis"
import { artinisSnirfDevice } from "health-codec-node/artinis/snirf"
~~~

<!-- end overview -->

[integration.json](integration.json) records the documented OxySoft/Brite Connect
LSL route. [device.ts](device.ts) applies host-declared provenance to the shared
NIRS factory. [../../../NIRS.md](../../../NIRS.md) describes exact UID/channel
mapping and native/gateway setup. Vendor configuration and model/clinical
acceptance remain separate; no proprietary native SDK is bundled.

The selected baseline is3/3 complete: [../../../ARTINIS.md](../../../ARTINIS.md)
documents canonical live/native/gateway and scoped standard recording factories.
[../../../ARTINIS-AUDIT.md](../../../ARTINIS-AUDIT.md) records the final source/model/resource
sweep and remaining proprietary/direct-radio/current-model contract boundaries.

<!-- generated driver guide -->

## Artinis: selected baseline 3/3

Observed-LSL profile,host-fixed native/gateway setup,scoped standard recordings and final source/model/resource audit are complete. **Overall Artinis remains partial/contract-gated** for proprietary files,direct radio/acquisition controls and current vendor/model acceptance. [ARTINIS.md](../../../ARTINIS.md) is the canonical workflow;[artinis-final-audit.json](../../../artinis-final-audit.json) records evidence and follow-ups. Physical/current acquisition acceptance remains priority1,last.

| Boundary | Implemented scope and remaining requirements |
| --- | --- |
| OxySoft / Brite Connect observed LSL | Explicit UID/channel/unit projection;optional exact observed publisher/name/rate/clock/format/XML/all-channel pins. No universal vendor channel order or label parser. |
| Native liblsl inlet | One existing isolated child;host fixes library/source/UID/native limits and empty setup cannot retarget it. Full typed native reads/frame/correction/close remain available. |
| Browser gateway | One existing browser module worker;host fixes endpoint/token/stream/worker URL. Actual browser to authenticated native liblsl verified;not browser UDP or direct sensor Wi-Fi/Bluetooth. |
| Standard SNIRF1.0/1.1 | Canonical core reader and optional readonly HDF5/file HTTP with exact SubjectID/tag selection and native API subject scoping. Raw/processed measurements,probe,aux/stim and extensions preserved. |
| Separate live event/physiology sources | Original native channels/unknown metadata retained. No separate marker stream,clock correction,patient mapping or clinical quantity is silently merged/inferred. Explicit existing LSL tools can consume separately authorized streams. |
| Proprietary `.oxy3/.oxy4/.oxyproj` | No new parser,COM/SDK invocation,raw optical/calibration or processing conversion claim. Need exact versioned format/runtime and authorized examples;standard SNIRF is a separate route. |
| Direct radio / vendor acquisition controls | No UUID/page/command/ack/firmware handshake inferred from vendor app support. Need complete exact-model protocol and safe lifecycle contracts. |
| Hardware/model families | Brite-family brain systems and OxyMon/PortaMon/PortaLite/OctaMon contexts remain distinct. A metadata declaration or standard file is not firmware/model/geometry/medical-use attestation. |
| Unannounced vendor processing changes | Metadata checks cannot detect a processing/UI change that the publisher does not describe. Lock the pipeline for a session;re-observe/reconnect after changes. No zero/NaN repair,unit conversion or signal-quality guess. |

Primary context:manufacturer [OxySoft](https://artinis.com/oxysoft),[Brite Connect](https://artinis.com/brite-connect),[device overview](https://artinis.com/device-overview),and version-specific acquisition documentation. The pinned SNIRF standard and historical original-author label consumer remain distinguished in prior audits. Public product compatibility is route evidence,not an implementable direct radio or universal stream schema. No blanket vendor-approval requirement is asserted where the missing item is an exact contract. No vendor app,SDK,firmware,account or vendor recording was run or redistributed.

Final hardening snapshots data-only gateway settings before use,rejects accessor-backed/unknown options,and bounds endpoint/worker URLs as well as credentials/stream choice. The copied worker URL cannot be changed after construction. Startup cancellation terminates the owned worker and late readiness cannot activate it. This extends existing host pins;there is no new authentication format or backend.

Five final regressions supplement the34route/regression checks:accessor/unknown-option rejection,bounded URL/credential/worker settings,independent worker-URL/transport snapshots,cancelled readiness fencing,and16384structural frames retaining native array identity with zero idle prefetch. The resource statements concern owned buffers/control flow,not measured total process RAM or a physical throughput/latency guarantee. Publisher pins run at setup,not per frame;the shared NIRS route keeps existing sample/point/retained-byte caps. Recording streams remain finite and scoped;no dense recording history is retained by the facade.

The final end-to-end proof uses an installed browser's real module workers,origin-bound authenticated WebSocket gateway and an actual isolated liblsl inlet fed by an original synthetic outlet. Exact double64 values,zeros,NaN/Infinity,unselected channels,XML and native timestamps survive;setup and idle add zero waveform pulls. Source correction stays separate clock evidence. Client disconnect is followed by acknowledged native cleanup. This closes the earlier Node-worker embedding gap without claiming physical vendor acceptance. The native library and optional HDF5 backend are loaded only by explicitly chosen runtime routes;core/import/construction remain inert.

Core/Node strict hints,registry/ownership pointers,package archives and offline installs without optional backends cover the public boundaries. Shared SNIRF setup/selection/error identity is reused by Artinis and OBELAB. No backend binaries,source credentials or vendor artifacts are packaged. Priority7 advances to NIRx;remaining contracts stay in the tracked follow-up queue.
