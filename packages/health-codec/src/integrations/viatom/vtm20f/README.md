# VTM 20F

Protocol: local BLE SDK15, FFE0 service / FFF2 command / FFE4 notification. Passive `FE/u8-total-length/command/payload/trailer` reports; no validated checksum or working query/control command.

Public entry: `health-codec/local/viatom/vtm20f`.

- `codec.ts`: bounded iterative frame parser, complete parameters/PI/raw PPG/status and typed opaque records.
- `native.ts`: explicit model/link selection, shared owned session and byte/count ring, nonblocking single/batch reads, metadata/stats/close.
- `device.ts`: selected SpO₂/heart-rate/PPG/events/profile getters and canonical `.api.connection()`.
- `types.ts`: complete native/raw/common I/O, literal SDK15 profile, source clocks and limits.

Shared code: `../pc-oximetry/gatt.ts` owns exact frozen FFE UUID constants also used by AD5; wire policies remain separate. `../command-session.ts` and `../bounded-queue.ts` own lifetime and FIFO behavior. Existing pull/RPC/optional worker-server infrastructure supplies common and remote routes.

See [VIATOM-VTM20F.md](../../../../docs/home-health/viatom/VIATOM-VTM20F.md) for every field, source pins, native/common examples, one-cursor semantics, bounded batches and acceptance limits. Current queue: [support audit](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).
