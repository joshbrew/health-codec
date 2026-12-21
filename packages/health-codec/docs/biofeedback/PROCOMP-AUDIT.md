# ProComp / BioGraph final selected-route audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The selected BioGraph export baseline is **3/3 complete**: independent core/browser reader, Node file/worker gateway and final source/resource audit. The overall ProComp target remains **partial/access-gated** because live TTLAPI/Connection Server acquisition is not implemented. Continue to HeartMath; do not count historical declarations as working native-device support.

Supported entry points remain `health-codec/files/biograph` and `health-codec-node/procomp/biograph`. The [usage/format guide](PROCOMP-BIOGRAPH.md) specifies exact accepted data, typed getters and original/raw access. [Final evidence](../../evidence/audits/procomp-final-audit.json) links the earlier proofs without inflating their counts. No additional response format, SDK/backend, native library download, hardware command or alias was introduced.

## Historical native contract: what is actually available

The pinned [Core_MPlusM source](https://github.com/opendragon/Core_MPlusM/tree/c82bb00761551a86abe50c86e0df1f247704c848/ProComp2/ProComp2InputService) contains generated Win32 COM declarations from March 2006 and inline wrappers. [The machine-readable inventory](../../evidence/reports/procomp-native-contract.json) records all 249 own raw `HRESULT` declarations, 15dispatch event declarations, 19enum groups/177members and 4coclasses across 9interfaces, with source lines and declaration hashes. It is an audit of historical declarations, **not a runtime binding or a public device type**. Prefixes such as `get_` classify spelling only, not side effects or safety.

| Historical interface | Own raw declarations | Boundary |
| --- | --- | --- |
| `ITTLLiveText` | 19 | Text descriptions of enums; not sensor acquisition |
| `ITTLChannel` | 42 | Native channel identity/type/unit/rate, bulk reads, event horizon and configuration |
| `ITTLLive` | 91 | Discovery/open/close/channel setup, bulk acquisition, status/configuration/recording/playback |
| `ITTLLive2` | 45 | Adds clock/master/gap/synchronization/protocol and typed channel/encoder access; 136effective raw members through `ITTLLive` |
| `ITTLEncoder` | 52 | Encoder identity/status/battery/time/playback/recording/events/synchronization |
| Four dispatch-event interfaces | 0 raw; 15 events | 13 live and 2internal event declarations; channel/encoder event interfaces are empty in this snapshot |

Counts exclude inherited `IUnknown`/`IDispatch` members and do not count generated convenience wrappers a second time. Enum aliases are source members, not distinct supported device models. No inference of current API coverage comes from these counts.

The [adapter repository license](https://github.com/opendragon/Core_MPlusM/blob/c82bb00761551a86abe50c86e0df1f247704c848/LICENSE.md) permits redistribution of that project under its conditions. This audit does not treat that as proof of independent vendor-DLL redistribution rights or a current vendor runtime agreement. The source inventory stores identifiers/hashes rather than copying generated SDK implementation or installing the bundled DLL. Both license records were inspected and hashed alongside the source evidence.

On 2026-10-31, a read-only check found no `TTLLive` InprocServer registration for the historical CLSID in either32-bit or 64-bit registry view on this machine. COM was never instantiated. This establishes local registration absence only; it does not prove that no unregistered runtime exists elsewhere or that other installations lack it.

## Live routes and controls: explicit dispositions

| Surface | Source evidence | What remains before a working route |
| --- | --- | --- |
| Connection/discovery/lifetime | Native open/close, client thread registration, channel setup/start/stop and COM references | Exact authorized runtime/type-library version/architecture; error semantics, device selection, apartment/notification ownership and acknowledged cancellation/cleanup |
| Full acquisition | Channel/encoder counts, connected/type/unit/rate, `ReadChannelData`/`ReadData` and VARIANT bulk forms | Checked buffer capacity/returned count, dimensional/type validation for SAFEARRAY, copy while locked, release ownership and exact status behavior |
| Sensor units/calibration | Sensor IDs/types, unit types, count/scale/offset/autozero and nominal rates | Actual selected sensor/model/firmware contract. Do not label counts as physical EEG/EMG/PPG or adopt a universal conversion |
| Timing/synchronization | Global/encoder tick rates, next-sample ticks, DATE time/adjustment, master and sync fields | Width/wrap/reset/epoch/rate rules; separate native clock from wall clock. COM DATE or Windows message time is not a verified sample UTC timestamp |
| Gaps/quality/events | Data-gap/time-out/status/switch events, event count/ticks/length, gap fill/force/late-fill and short-read masks | Verified bit/enum semantics and original indicators. Do not silently enable filling/interpolation, equate zero with a gap or fabricate loss totals |
| Impedance/battery/status | Impedance type/age/results, battery percentage/voltage/time, connection/encoder/sensor/decryption/quality | Native units/staleness/error meaning and explicit capabilities; no inferred clinical quality or undocumented status schema |
| Configuration/output | Active/type/unit/autozero/scale/offset/model/protocol, triggers/event output/sync controls | Exact current contract, idle-state rules and explicit host control grants. No automatic configuration writes |
| Recording/playback | Record start/stop, modes/start/end/position/speed | Approved path/overwrite/retention rules and receipts; playback is not live data. No new proprietary-file parser inferred from these names |
| Decryption | Unlock/state declarations | Exact authorized runtime/session/key contract. No key guessing, forced model selection or decryption bypass |
| TCP/Connection Server | [Vendor applications page](https://thoughttechnology.com/applications/) advertises TCP/IP and an SDK; [feature chart](https://thoughttechnology.com/content/docs/manual/MAR1020-00_Version_Based_Feature_Comparison.pdf) distinguishes developer tools | Actual sample framing, channel schema, rates/units, controls, session identity and timing/error vectors. Advertised TCP support alone is insufficient |

The old example requests the entire available count into a4096-float stack buffer without a visible local cap in that call branch, and forwards only the first returned sample per channel. Its alternate SAFEARRAY path also forwards only the first sample. It changes unit/type/notification settings automatically and uses a Windows message time for outgoing messages. These are historical example behaviors, not a lossless streaming design or defaults to copy into health-codec.

A future native implementation should use a host-supplied exact SDK/runtime in an isolated owned COM apartment, checked bulk reads and bounded queues. Never share apartment-bound COM pointers across JavaScript workers or retain borrowed SAFEARRAY memory after unlock/release. Gate explicit writes, retain original clocks/units/status and make overflow/forced cleanup observable. This is a design requirement for future work, not functionality shipped by this audit.

## Current file/data/resource boundary

The accepted nine-line/two-column UTF-8 channel/interval layout is pinned to the [PsPM importer source](https://github.com/bachlab/PsPM/blob/1739a7472e3284f58680f4401f340bdd3724a9c1/src/pspm_get_biograph.m), not a claimed current BioGraph-version handshake. Units, physiological meaning and rate are explicit host assertions; original cells/header bytes remain authoritative. Long numeric strings can round in JavaScript `Number` projections, and are retained exactly in raw cells. A new precision regression verifies this boundary.

The range-reader resource regression uses 10000 synthetic rows, reads only 5 rows through64-byte ranges (under1024 bytes total I/O), then disconnects and verifies no further range requests and one acknowledged close. This demonstrates demand-driven bounded access for that configuration, not a throughput or general RAM benchmark. The parser/Node owner retain no growing history, background poller or automatic restart. Existing finite cursor/abort/deadline/late-open/forced-close semantics remain unchanged.

Other header lengths/encodings, one-column IBI, vendor database files, current model/firmware/export fixtures, real sensor units/clocks/loss and sustained acquisition acceptance remain explicit follow-ups. Header text containing a vendor name is not hardware provenance. No clinical interpretation or proprietary processing is implemented.

The final scope checks build on the earlier actual browser-worker, Node authenticated-worker HTTP, typed business hook and offline two-package evidence. Only the focused17core export checks and source/inventory audit are newly run for this final increment; earlier Node/browser/offline proofs remain identified as historical. Physical/current-runtime/device acceptance stays priority 1, last.
