# CN9.03 final selected software audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Final corrections](#final-corrections)
- [Resource and ownership evidence](#resource-and-ownership-evidence)
- [Source/model boundary](#sourcemodel-boundary)
- [Verification and packaging](#verification-and-packaging)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

**Selected receive-only software contract complete: 3/3.** [Setup and source fields](SYSMEX-CN.md) · [common/native feed and result references](SYSMEX-CN-FEED.md) · [final audit receipt](../../evidence/audits/sysmex-cn-final-audit.json). Physical model/firmware/site acceptance remains priority 1, last.

The public API stays `sysmexCnDevice`, `connectSysmexCn`, `parseSysmexCnMessage`, `sysmexCnResults`, `sysmexCnComments` and `sysmexCnResultViews`, from `health-codec/clinical/sysmex-cn`. Common setup/getEvents/stream/disconnect share one native cursor; concrete ports/sockets and the original cleanup receipt remain on `.api`. No alias, extra receiver or compulsory backend was added.

## Final corrections

- Startup cancellation must be an own data property. An inherited `signal` is rejected instead of silently ignored; accessors are rejected without invocation. A pre-aborted startup opens no source. Model, source, endpoint and ACK policy stay pinned in factory options.
- The trusted Node registration now derives its configured source label from the selected model, rather than labeling every model CN-6500. Explicit model validation precedes source selection. Listener configuration remains host-owned.

The final checks confirm that delayed frame-acceptance callbacks cannot ACK after closure, and a forced cleanup receipt stays frozen and forced after the callback settles. Closing the wrapper does not assert that the instrument stopped acquisition. Existing shared ASTM ownership and cleanup rules remain canonical.

## Resource and ownership evidence

The demand-driven test reads **8,193 reports / 98,316 native frames**, in **482 host reads**. Each report includes five results, calibration and reagent comments, two QC controls and result-reference views. Values vary by report, native civil times reverse, and host receipt clocks decrease without being rewritten. Frame numbering wraps within each report; the final **host** wire-event index is 114,700, not a device sequence or timestamp.

With explicit128-byte frame-text/record budgets, active framing scratch remains135 bytes and record scratch128 bytes. Both are zero after close. The test makes no read beyond the requested window, retains no history queue, and preserves the last delivered report after cleanup. This verifies configured active buffer bounds; it is not an RSS or hardware throughput benchmark.

A separate shared-frame test mutates the first returned report's raw application bytes and frame copies. The next report remains intact, confirming that returned storage cannot overwrite an unread neighboring suffix. Native source references are still available to callers; raw frames can include neighboring report bytes and are not patient-filtered exports.

The 64,000-byte wire ceiling (63,993 text bytes plus seven framing bytes) retains an unknown native record at the limit. Overflow closes explicitly and releases buffers. Web Serial simulation, actual loopback IPU-client/host-server TCP, authenticated acquisition-worker HTTP, listener failed-bind recovery, startup abort and listener rebind all pass. These are software/simulated transport checks; no analyzer was opened.

## Source/model boundary

The source remains Sysmex **CN-6000/CN-3000, CN-6500/CN-3500 ASTM Host Interface Specifications**, Revision9.03, revision-history date December 8, 2025, [manufacturer-hosted document](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1178778). The 171-page PDF SHA256 is `57675720a29025d367a4296998fd8c429bd4974e63d5c1960fe52279b74f904f`. The PDF/vendor runtime is not redistributed. The receipt records the selected source boundary; it does not claim every page or clinical behavior has been fully validated.

The host selects one of four model literals, configures the source text/record settings, and provides an authorized serial port, accepted plain TCP port or sender mirror. Header model and `E1394-97` must match. The header cannot detect firmware, region, physical identity or compatibility with another revision. The selected record contract uses trailing CR and host-configured ISO-8859-1; 95-byte, no-CR and other encodings are separate contracts. Unexpected byte preservation does not certify source-conformant output.

All 130 named native fields and unknown extensions remain available. Advisory references cover146 default code/name pairs, twenty platelet evaluations, three MDA labels, seven image labels and four mixing-reference labels. Immuno reference hints are limited to CN-3500/CN-6500; native unexpected results are retained for every model. Source-table evidence includes90 native-text assay rows and twenty evaluation units compared against PDF coordinates, plus 56 visually reviewed scanned assay rows. Codes, units, padding, masks, repeated identifiers and unzoned completion/calculation/image/validation times are never normalized or merged.

No orders, dilution/calibration/IPU setting changes, clinical interpretation, file-share access, image/curve decoding or native acquisition-stop acknowledgment are implied. Callback ACK authorization is the host's explicit policy, not an automatic durability assertion.

## Verification and packaging

**152 core +29 Node =181 focused tests, zero skips**, plus strict core/concrete-port/socket/model consumer hints, independent byte/source-table references, an actual browser module worker, and fresh offline core-only/core+Node package installs. The browser and installed-package proofs also verify startup cancellation and post-close scratch release. Optional SDK backends remain uninstalled.

The parser/result/comment browser selection is 16,006 bytes unminified and excludes live transports and unused reference catalogs. The common device/result-view selection is 83,327 bytes across five contributing shared modules, with no other device profile, Node package or optional backend. These are build receipts, not production-network size guarantees. Core still has no runtime or optional dependencies; native TCP/worker hosting stays in the separately selected Node package.

The laboratory-analyzer queue's selected CS-2500 US3.01, OUS3.02 and CN9.03 model groups are now complete. Priority 9 advances to ultrasound exporters and the existing focused-ultrasound candidate list. Physical/live-account acceptance stays deferred until priority 1.
