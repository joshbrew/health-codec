# EmotiBit

Direct native Wi-Fi: [wifi.mjs](wifi.mjs),[typed options/session/common factory](wifi.d.ts). Public import: `health-codec-node/emotibit`;`emotiBitWifiDevice` pairs one selected tracker and composes the existing common getters and worker/HTTP host. Full native session is `.api.wifi()`. Native commands report local writes,not device acknowledgement.

Passive selected datagrams: [udp.mjs](udp.mjs),[UDP options](udp.d.ts). No control/pairing is performed by this receiver. Both routes use the independent `health-codec/local/emotibit` codec and Node built-ins only. [Direct/passive setup,clocks,commands,limits and source pins](../../../../health-codec/docs/biofeedback/EMOTIBIT.md),[trusted Wi-Fi registration](../../../examples/emotibit-wifi-devices.mjs).

Passive OSC: [osc.mjs](osc.mjs),[types](osc.d.ts),`emotiBitOscUdpDevice`. It selects the same built-in UDP receiver and independent core OSC codec,with `.api.udp()` diagnostics. [Trusted relay registration](../../../examples/emotibit-osc-devices.mjs). Explicit firmware sidecars can supply typed metadata without inferred unit conversion or sample clocks.

Separate BrainFlow metadata: [brainflow.mjs](brainflow.mjs),profile `emotibit`,[shared descriptor/lifecycle coordinator](../brainflow/profiles.mjs). [Preset/rate/clock guide](../../../../health-codec/docs/eeg/BRAINFLOW-PROFILES.md). Public import: `health-codec-node/profiles`;its native runtime remains explicitly host-supplied. Physical/custom-firmware acquisition and durable recording remain unverified.
