# Muse S Athena native profile

[brainflow.mjs](brainflow.mjs) owns board67, the5.22 SDK floor and exact EEG,
motion and native optical row groups. The shared coordinator supplies typed
getters, native metadata binding, process ownership and same-batch grouping.

[Detailed data and startup guide](../../../../health-codec/docs/eeg/MUSE-ATHENA.md)
explains raw optical/NIR limits, fixed canonical rows, SDK conversions, native
timestamp reconstruction, cached battery, omitted wire/status fields, and
the separate physical/platform and future direct BLE acceptance work.
