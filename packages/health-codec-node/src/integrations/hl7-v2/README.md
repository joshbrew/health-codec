# HL7 v2 ordered TCP / TLS link

Protocol: **MLLP over explicitly selected TCP or verified TLS**. [link.mjs](link.mjs) owns bounded paused-mode socket reads, framing/parsing, native ownership, active deadlines, explicit write outcomes and cleanup. [Public entry](../../hl7-v2.mjs), [typed contract](../../hl7-v2.d.ts), [guide](../../../../health-codec/docs/clinical/HL7-V2.md), [route manifest](../../../../health-codec/src/integrations/hl7-v2/integration.json).

The core owns [ER7/MLLP/ACK helpers](../../../../health-codec/src/integrations/hl7-v2/README.md). No optional package, SDK or backend is installed or loaded by this route. Node's selected net/TLS module is imported only on connection. Host listeners, TLS peer authorization, interface profiles, patient/device association, actual durable storage and replay rules remain external. No automatic ACK or reconnect is performed.

The finite [worker demo](../../../examples/hl7-demo.mjs) uses an exact synthetic loopback fixture only. Actual socket/TLS/mutual-TLS/worker tests and strict declaration hints pass; no hospital/device/site acceptance is claimed.
