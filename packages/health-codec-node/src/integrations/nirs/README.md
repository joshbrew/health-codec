# Native NIRS inlet

[device.mjs](device.mjs) binds the main typed NIRS projection to the existing
isolated native LSL host with exact UID and full XML selection. Public import:
`health-codec-node/nirs`. See [the NIRS guide](../../../../health-codec/docs/optical/NIRS.md)
and [the Node guide](../../../README.md) for library/source/gateway ownership.
Native vendor applications and liblsl are explicitly supplied by the host.
