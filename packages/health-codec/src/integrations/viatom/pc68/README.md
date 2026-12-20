# PC68 source ownership

Selected SDK1.3.9 plaintext PC-68B model54 live/query/directory/recording route. Entry:`health-codec/local/viatom/pc68`;aggregate:`health-codec/local/viatom`.

See [complete API,data and transfer guide](../../../../docs/home-health/viatom/oximetry/VIATOM-PC68.md),parent [integration.json](../integration.json),[shared framing](../pc-oximetry/README.md) and [model queue](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).

- `types.ts`: complete PC68 expected I/O,probe/voltage/config/heartbeat/native calendars,typed directory/download receipts and explicit clocks/integrity.
- `codec.ts`: PC68 finite request vocabulary,hex-nibble INFO,BE16-year calendar and complete distinct live/query payloads. Uses the canonical AA55 decoder/encoder and reviewed shared scalar/wave primitives.
- `native.ts`: duplex FFB2 service,pinned serial+INFO,owned live ring/commands and bounded complete directory/file transactions. No clock/config/delete writes.
- `device.ts`: selected familiar live SpO2/pulse/PPG/events/profile getters with correlated PC68-specific raw parameters and `.api` native methods.
- `recording.ts`: one explicit stored unsigned byte-pair reader,bounded finite cursor and source-owned clocks.
- `recording-device.ts`: pure-file or complete-native-download/clean-close composition into the same stored reader.

Parent `bounded-queue.ts` and `owned-heartbeat.ts` are canonical ring/timer primitives shared with PC60/PC66. Existing command/GATT ownership handles physical lifecycle. Directory/file completion is declared-count/byte-count only,not invented END/whole-file integrity or echoed patient/index identity. Other firmware/current hardware/mobile-driver acceptance remains explicit. No backend or timer starts on import;representative Wellue icon reused.
