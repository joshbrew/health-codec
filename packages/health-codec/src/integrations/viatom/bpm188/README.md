# BPM-188 source ownership

Independent selected SDK1.3.9 BPM-188 live/history data route. Public entry:`health-codec/local/viatom/bpm188`;aggregate:`health-codec/local/viatom`. It has a distinct18F0/2AF1/2AF0 GATT service and0240DD/XOR framing,not an A5 cuff alias.

See [complete API,wire/data contracts and examples](../../../../docs/home-health/viatom/blood-pressure/VIATOM-BPM188.md),parent [integration.json](../integration.json) and [remaining queue](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).

- `types.ts`: complete native frame/INFO/record/state/error/history outputs,firmware-only identity,minute clocks,user-bank selection and bounded options.
- `codec.ts`: readonly INFO/state/history request vectors,strict incremental XOR decoder and complete detached payload fields.
- `native.ts`: INFO-only setup,explicit state/two-bank history queries,bounded passive FIFO and whole-transfer completion/cancellation/cleanup.
- `device.ts`: selected-user live pressure/BP/pulse/events/profile getters;native tools on `.api.connection()`.
- `history-device.ts`: download both banks,close cleanly,then finite selected-user BP/pulse/profile access. Full native two-user history remains explicit administrative access.

Shared lifecycle:`../command-session.ts`, `../ownership.ts`,existing `transports/bluetooth/command-gatt.ts`;shared Gregorian validation. The command engine pins a family GATT protocol and supports bounded send-only multi-frame transactions without duplicate ownership/writing/close machinery. No vendor SDK,hidden polling,automatic time/measurement writes or invented serial identity. Source hashes,synthetic validation and physical/alternate-dialect limits are explicit in the guide.
