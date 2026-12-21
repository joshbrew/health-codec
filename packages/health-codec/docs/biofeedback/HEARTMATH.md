# HeartMath access audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The [manufacturer's developer-access page](https://kb.heartmath.com/en/is-there-a-heartmath-sdk-or-api-for-developers), reviewed 2026-11-01, states that there is no public hardware SDK/API/open-source driver. It identifies post-session emWave Pro XML/CSV exports, including inter-beat intervals, as an analysis route. No supported live Inner Balance/emWave 2/Coherence Plus adapter or proprietary coherence implementation is claimed by health-codec.

Next feasible work is to verify actual public XML/CSV schemas and exported samples, then add an exact typed standard-file boundary with raw responses and source clocks. An advertised export capability alone does not establish column names, units, timestamp rules, session identity, artifact flags or firmware compatibility. Those details remain unimplemented rather than guessed. No device protocol is reverse-engineered or SDK downloaded by this access record.

This remains the access note for live hardware and current export schemas; the selected stored-session adapter is described separately below. Future approved partner documentation can be evaluated separately. Existing HRV processing tools and generic BLE heart-rate support do not establish compatibility with HeartMath hardware or its proprietary coherence scores.

Selected stored-session support is now implemented separately: [HeartMath emWave native records and read-only databases](HEARTMATH-EMDB.md), 3/3 selected baseline complete after [the final audit](HEARTMATH-AUDIT.md). The core decodes an exact host-supplied historical version 9 record; the optional Node route opens and verifies an actual selected read-only database snapshot. Both retain typed HRV/explicit stored Pulse and original raw data. Overall HeartMath remains partial/access-gated for live hardware, current exports and proprietary processing.

The historical [source audit](HEARTMATH-SOURCE-AUDIT.md) distinguishes current session JSON/XML/RR/assessment CSV from historical version 9 session databases. Pinned original Python/R implementations provide native field/array/endian evidence; they have not been executed, packaged or treated as a current vendor export schema. Priority 6 is resolved with six implemented targets and two partial/access-gated targets; priority 7 OBELAB NIRSIT is next.
