# LEM1

Protocol: local BLE SDK27, FFB0 service / FFB1 write / FFB2 notify. `55AA/reserved3/command/u8-length/body/trailer2`; read-only status and battery queries, passive observed settings and opaque reports. This source is a heating/massage product, not a waveform monitor.

Public entry: `health-codec/local/viatom/lem`.

- `codec.ts`: bounded iterative framing, complete source fields and only two finite readonly query packets. Canonical `../codec.ts` CRC8/07 includes the source's zero checksum-slot quirk; incoming trailers are unvalidated.
- `native.ts`: explicit SDK27/host-link pin, passive setup, typed info/battery queries and one bounded unsolicited FIFO with batch reads.
- `device.ts`: familiar selected profile/events and canonical `.api.connection()`; profile explicitly queries current status.
- `types.ts`: complete native/raw fields, nullable unknown enums, SDK boolean projection, receipt clocks and resource/lifecycle shapes.

Shared engines: `../command-session.ts`, `../bounded-queue.ts`, common pull/RPC and opt-in acquisition-worker server. No new backend/runtime dependency or actuation setter.

See [complete field/query/clock/bounds/evidence guide](../../../../docs/home-health/viatom/VIATOM-LEM.md) and [current support audit](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).
