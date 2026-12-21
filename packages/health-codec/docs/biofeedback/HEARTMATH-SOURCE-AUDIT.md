# HeartMath historical source audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

This is the initial preimplementation source audit. The selected version 9native-record and read-only database baseline is now **3/3 complete**; see [the current reader guide](HEARTMATH-EMDB.md) and [final audit](HEARTMATH-AUDIT.md). Overall HeartMath remains partial/access-gated for current export/live/processing contracts. This historical source/provenance record remains [heartmath-source-audit.json](../../evidence/audits/heartmath-source-audit.json). Current vendor export and physical/live sensor support are not inferred from the selected database route.

## Current manufacturer routes are different formats

- The [developer-access page](https://kb.heartmath.com/en/is-there-a-heartmath-sdk-or-api-for-developers), checked2026-10-31, states that no public hardware SDK/API/open-source driver is offered. Inner Balance/emWave2/Coherence Plus live access is not established by generic BLE heart-rate support.
- [Session export instructions](https://help.heartmath.com/emwave-pro/exporting-emwave-pro-session-data/) describe V2 XML and numeric RR.txt exports; [the library export guide](https://cdn.quantumintech.com/emwave-pro-library/export_sessions.html) also describes session JSON. These are separate containers, not aliases for one response shape.
- [The current IBI guide](https://kb.heartmath.com/en/emwave-pro/sampled-vs-live-ibi-data) distinguishes per-detected-beat LiveIBI from uniformly sampled IBI every 500milliseconds. Both are described as4-byte integers. This does not establish byte order, signedness, full container layout or units for every current export.
- [The JSON conversion guide](https://help.heartmath.com/emwave-pro/how-to-convert-an-emwave-pro-data-file-export-in-json-format-to-an-excel-readable-format/) discusses Unix timestamps, but publishes no complete JSON schema. Do not infer every field's epoch/unit or accept a third-party export script's JSON as native manufacturer JSON.
- Assessment CSV, session JSON, V2 XML, raw RR text and session databases need independent exact layout checks. A cached historical `faTrendIBI`/`faTrendTRG` description was found, but its old vendor URL currently returns “item no longer available”; that search-cache description alone is not the selected implementation contract.

## Usable historical database evidence found

Two original implementations are now pinned:

1. [Matthew Trentacoste's exporter](https://github.com/matttrent/emwave2-export/blob/23faeb28eaec074d9553d76d636ad6a5c45640cf/emwave2-export.py) explicitly accepts database version 9, reads `VersionTable`, `Client` and `PrimaryData`, and can produce its own JSON. It is a2011implementation, not a current vendor JSON schema. Only source was inspected; it was not run or copied into health-codec.
2. [The independent R reader/schema notes](https://github.com/quentinsence/hrv/tree/8e579c815af6bf11854670f4baa504687dabb953) identify the stored session fields and a row-level `Endian` declaration. Some comments explicitly mark units/meaning unknown. Their assumptions must not be silently promoted to current vendor guarantees.

| Native storage field group | Evidence / implementation requirement |
| --- | --- |
| `VersionTable.Version` | Exact version 9 is the Python exporter's supported boundary; other/current versions require a separate checked contract |
| `TestRecID`, `ClientRecID` | Native session/owner selectors. Host must map a permitted native client to the authenticated target user; never infer ownership from a requested row ID |
| `DateCreated`, `LastModified`, `IBIStartTime`, `IBIEndTime`, `ZoneEPStartTime`, `ZoneEPEndTime` | Retain original integers and timezone/epoch provenance; do not generate pulse-level UTC solely from a session timestamp |
| `Title`, `Comment`, `CoreModuleVersion`, `SensorVersion`, `ChallengeLevel`, `PctMedium`, `PctHigh` | Native session metadata and reported summaries, not newly calculated coherence/HRV |
| `LiveIBI`, `SampledIBI` | Python/R use32-bit integer arrays; per-beat versus uniform sampled provenance must stay explicit. Never synthesize beat events from SampledIBI |
| `ArtifactFlag`, `AccumZoneScore`, `ZoneScore`, `EntrainmentParameter` | Original stored arrays/bytes and native meaning remain separate. Do not drop zeroes/flags or assume arrays align one-to-one with beats |
| `Pulse` | Python exporter treats nonempty Pulse as16-bit unsigned; R notes often see null. Do not promise current raw PPG availability, sample rate or calibrated amplitude |
| `PulseIntervalTime`, `IBIIntervalTime`, `EntrainmentIntervalTime` | Preserve values; source assumptions differ/are incomplete. Establish selected field units and rate/interval meaning before resampling or timing projections |
| `Endian` | R maps0to big endian and 1to little endian. Python uses native `struct` defaults instead of consulting it; a new decoder must explicitly check the selected byte-order contract rather than copy that behavior |
| `Free2`, `Free3`, `Tags`, `e2Starttime`, `e2DevID`, `e2FWVer`, `PowerSpectrum` | Retain opaque/nullable native values; no guessed packed schema or interpretation of unknown placeholders |
| `Client` table | Contains account/contact/password/settings fields. The selected sensor/session route should not query or export that table's account fields; use explicit host-pinned owner/session selection on `PrimaryData` |

The Python script divides `EntrainmentParameter` by 100 and the R script filters nonpositive IBI values before some derived calculations. The new API must retain original native bytes/values, keep any documented projection alongside them, and avoid copying these transformations as silent ingestion defaults. The script also performs broad full-table `.all()` loads; a new adapter should use bounded session/array ranges and consumer backpressure instead.

## Implementation order from here

1. Reconcile the complete version 9 column/schema/array/endian contract and selected session/owner pins. Start with a checked native-record decoder usable by browser hosts; do not advertise a physical live handle.
2. Add a read-only, opt-in local database route only with the version/schema/owner checks and bounded native data pipeline. Isolate blocking database work in a worker/child, reuse existing common getters and authenticated gateway, and avoid a mandatory SQLite/backend download.
3. Audit current JSON/XML/RR/assessment CSV schemas with actual documented layouts/authorized deidentified vectors before adding them. Preserve per-beat versus sampled provenance and raw values; proprietary live sensor and coherence-processing access remain separate.

All routes will use the existing canonical health wire v1, typed common vocabulary and `.api` native tools. There is no second health-codec data format or compatibility alias. Actual export-version/runtime/device acceptance remains priority 1, last. This source audit does not establish device support or complete the HeartMath target.
