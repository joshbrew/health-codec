# Checkme Pod

Owned device modules exported through `health-codec/local/viatom`. [Full API/layout guide](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-POD.md);transport/source pointers in [parent manifest](../integration.json).

- `types.ts`: exact branch-pinned native options,live vitals/status/pulse words,finite oxi_T records and native tools.
- `codec.ts`: strict20-byte parameters/u16 count/i16 pulse waveform;raw values/statuses preserved.
- `logs.ts`: finite17-byte oxi_T list,duplicates/order/civil dates/reserved bytes preserved.
- `native.ts`: profile policy and Pod0x20/readLog methods over the shared classic session.
- `device.ts`: selected live getters and finite offline/explicit-native file handles,typed native APIs and canonical events.

Transports: selected Web Bluetooth/Capacitor-compatible GATT,explicit host byte-link and caller file bytes. Reuses `../checkme/` for session/acquisition/calendar;there is one wire/lifecycle implementation shared with LE,without conflating payloads. No SDK/backend or implicit scan/clock/measurement write. Other Pod/WPS firmware and Pro/Monitor layouts remain explicit follow-up work.
