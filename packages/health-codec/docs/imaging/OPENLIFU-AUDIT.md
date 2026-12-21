# Open-LIFU selected baseline audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Openwater Open-LIFU UART, read-only serial/common and native exports](../../src/integrations/openlifu/README.md)

**External resources** · [OpenLIFU SDK](https://github.com/OpenwaterHealth/openlifu-sdk/tree/85240fce9d9712a5510423ceca77741481758295)
<!-- end guide navigation -->

<img src="../../assets/icons/serial.svg" width="28" height="28" alt="Open-LIFU serial protocol">

**Priority 9 / ultrasound / Open-LIFU: 3/3 selected software increments complete.** This is observational device access and native metadata/log import. Physical hardware acceptance remains priority 1, last. Other ultrasound candidates remain separately tracked in [the ultrasound queue](ULTRASOUND.md).

| Increment | Implemented scope |
| --- | --- |
| 1. Native codec | UART length/CRC, owned bounded streaming, 21 native read response opcodes, typed transmitter/console observations and raw bytes |
| 2. Serial/common access | 23 component/query combinations, explicit port setup, read-only queries, getters, awaited callbacks, correlation/deadlines/cleanup and optional worker/gateway composition |
| 3. Exports/final review | Ten native JSON kinds, 19 model field sets/146 typed fields, ten index keys, opaque operational text logs, explicit binary references and final type/package/resource review |

Use the [serial guide](OPENLIFU-SERIAL.md), [packet guide](OPENLIFU.md) and [exports guide](OPENLIFU-EXPORTS.md). The [owned folder](../../src/integrations/openlifu/README.md) and [manifest](../../src/integrations/openlifu/integration.json) point to each protocol route and common factory. [Machine-readable final receipt](../../evidence/audits/openlifu-final-audit.json).

## Source and implementation boundary

Hardware layouts/requests use [openlifu-sdk commit 85240fce](https://github.com/OpenwaterHealth/openlifu-sdk/tree/85240fce9d9712a5510423ceca77741481758295). Metadata uses [openlifu-python commit b3440921](https://github.com/OpenwaterHealth/openlifu-python/tree/b344092119936e8daa2f14e37f52ea02477637bd). Both pinned repository licenses declare Apache-2.0. The SDK and planning runtime have separate Python/dependency requirements; neither is needed, downloaded or initialized by these public entries. Original factual protocol/schema implementations live in health-codec; no upstream firmware, SDK, planning source or reference recordings are distributed. See [provenance](../../src/integrations/openlifu/NOTICE.md), [UART source pin](../../src/integrations/openlifu/source.json) and [export source pin](../../src/integrations/openlifu/exports-source.json).

The selected contract has two explicit components, not inferred hardware models or firmware versions. Read queries do not enable acquisition, arm/transmit, change power/presets, calibrate, reset or flash firmware. Other configuration/register/control APIs are unimplemented, not hidden behind a generic arbitrary-command sender. Unsolicited/unknown packets and native errors remain visible. Planning method records are metadata, not executable plugins. NetCDF/HDF5, volumes and geometry remain unparsed references; no RF/IQ/image acquisition or acoustic reconstruction is claimed.

## Homogeneous access without forced backends

Both routes use `createHealthApi`: select a definition, start with its typed setup, get/read/stream, disconnect. Serial construction pins the authorized source/opener/component; metadata construction pins the kind and parser limits. Only explicitly supported getters are offered. Native `.api.connection()` retains concrete query/port tools or the original imported document, without aliases. Native bytes, text, units, flags and source clocks remain alongside common results. Host receipt/import time is never presented as an acquisition clock.

Select `health-codec/local/openlifu` for device access or `health-codec/files/openlifu` for metadata. Neither imports another device profile. Core has no runtime/optional dependencies. Browser permission UI remains explicit; acquisition/processing can run in a module worker. `health-codec-node` is separately selected for the existing server/host gateway; no native driver, Python environment or hardware runtime is installed by merely using the integration.

Serial reads are demand-driven with one exclusive native reader, one copied chunk, bounded scratch and no packet history or automatic polling. Awaited observers apply backpressure. Whole-operation deadlines and native I/O settlement share the canonical owner; unconfirmed cleanup keeps a port quarantined. JSON parsing bounds bytes, nodes and depth, retains unknowns and nonfinite/large integer values explicitly, and freezes the result. Log iteration adds no history. Disconnect releases owned resources/reference storage; caller-retained results remain caller-owned.

## Validation and remaining acceptance

The focused Open-LIFU set contains 50 tests: 17 codec, 20 session and 13 export tests. Source references cover 512 native packet vectors, 230 read-request vectors and 256 isolated upstream Run serialization vectors. Nineteen planning model declarations match all 146 exported known fields. The final build checks strict concrete I/O hints, including each query having a real output type, component exclusions, required selectors and concrete native port tools. Generated factory contracts cover both common definitions.

Actual browser module workers, authenticated acquisition-worker HTTP/TCP, lossless metadata wire transport, isolated offline core-only installs and selected bundle/package checks pass. Focused shared-owner checks and shared-JSON regressions supplement the integration tests. These prove software behavior against pinned/synthetic references; they are not physical firmware, USB/mobile-driver, operator/site or clinical acceptance.

Remaining acceptance: actual console/transmitter USB/UART and routing; exact firmware/module responses; long-running native timing, transport recovery and cleanup; operator/site permission and calibration/measurement provenance. These stay under priority 1. Closed/vendor-specific APIs and additional binary/planning/actuation runtimes require their own exact contracts and selected dependencies. Ultrasound-wide coverage remains in progress; this completed selected baseline does not mark the other candidates complete.
