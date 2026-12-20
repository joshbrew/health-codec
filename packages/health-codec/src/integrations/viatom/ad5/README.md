# VTM AD5

Protocol:local BLE SDK50,FFE0 service/FFF2 command/FFE4 notify,strict fixed17-byte FF FC reports with no source checksum/counter;explicit finite source start/stop writes.

- [Complete public I/O,source fields,controls,clocks,bounds and acceptance guide](../../../../docs/home-health/viatom/VIATOM-AD5.md).
- `types.ts`:both native HR channels,raw serial/tail,nullable strict UTF8,transport-only controls and source/lifecycle metadata.
- `codec.ts`:AD5-specific17-byteFFFC mapping over shared `../fixed-frame.ts`,exact offset/trim policy and two source control vectors.
- `native.ts`:frozen SDK50 profile binding using canonical FFE constants in `../pc-oximetry/gatt.ts` over shared `session.ts`;no model/transport probing.
- `device.ts`:SDK50 literal familiar HR/events/profile binding over shared `device-core.ts`,one cursor and canonical `.api.connection()`.
- Public entry:`health-codec/local/viatom/ad5`;also aggregate `health-codec/local/viatom`.

Shared GATT/session/ownership/ring/pull/RPC/worker server primitives are reused. No SDK/backend dependency/download. Source pins and validation:`viatom-coverage.json#sourcePins.ad5` and `#ad5`. No guessed channel roles/wire unit/device clock/raw ultrasound/history/query or parser-sharing model aliases. Physical/mobile acceptance remains priority1,last.

`session.ts` and `device-core.ts` are the single bounded ownership/queue/controls/common engine shared with the separately bound [MD1000AF4](../md1000/README.md). SDK12 owns another duplex transport and literal metadata;the canonical wire codec/types remain here.
