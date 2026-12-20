# AirBP source ownership

Selected independent SDK1.3.9 plaintext AirBP sensor route. Public entry: `health-codec/local/viatom/airbp`; aggregate re-export: `health-codec/local/viatom`.

See [complete API,layouts and workflow](../../../../docs/home-health/viatom/blood-pressure/VIATOM-AIRBP.md), parent [integration.json](../integration.json) and [remaining vendor queue](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md). The shared UUID does not make AirBP a BP2 payload/framing alias.

- `types.ts`: complete native outputs, explicit identity pins, pressure/state/result discriminants, units/clocks and bounded options.
- `codec.ts`: strict A5/00/31-bit-length decoder, canonical shared CRC8, read-only00/E1/E4 encoder and native INFO/config/battery/live fields.
- `native.ts`: E1-only setup, selected browser/Capacitor-compatible/host link, bounded push FIFO and explicit config/battery reads.
- `device.ts`: typed selected pressure/BP/pulse/events/profile getters, one live cursor, canonical `.api.connection()`.

Shared transport/ownership: parent `command-session.ts` and `ownership.ts`, existing `transports/bluetooth/command-gatt.ts`;shared Gregorian calendar and CRC primitives. BP2/ER retain strict A5 request semantics through `request-session.ts` on the same command engine. No duplicated lifecycle,automatic clock/measurement writes,polling or mandatory SDK/backend. Native controls/history/other firmware and physical acceptance remain outside the selected baseline;see the guide for precise evidence and limitations.
