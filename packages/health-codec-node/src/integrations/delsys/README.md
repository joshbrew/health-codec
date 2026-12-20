# Worker-owned Trigno TCP

`health-codec-node/trigno` exposes `createTrignoSession` and the common
`trignoDevice` factory. [client.mjs](client.mjs) owns worker deadlines and one
request lane per port plus control. [worker.mjs](worker.mjs) uses the shared TCP
byte port and independent main-package Trigno coordinator. Sample/wire buffers
transfer; metadata is reconstructed from the one ready descriptor.

See [the Trigno guide](../../../../health-codec/docs/biofeedback/TRIGNO.md) for sensor/port scope,
permissions, few-line examples, native queries and failed-stop diagnostics.
Actual vendor software/model/firmware and physical acceptance remain pending.
