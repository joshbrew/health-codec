# FHR-666(BLE)

Protocol:SDK28 local BLE AE30 service/AE01 command/AE02 notification,A55A/12-bit-length packets with source length15 extra-byte rule. Passive status and raw source audio;query/control methods are source stubs.

- [Full public I/O,frame quirks,status/audio schema,bounds,source and acceptance guide](../../../../docs/home-health/viatom/VIATOM-FHR666.md).
- `types.ts`:complete status/audio/opaque unions,unparsed bytes,native model/source/clock and resource metadata.
- `codec.ts`:bounded split/coalesced framer,source length15 policy and complete native decoding;no guessed audio codec/checksum.
- `native.ts`:selected link/name pin,passive zero-write subscription,one byte/count FIFO and shared lifetime/cleanup.
- `device.ts`:selected familiar HR/audio/events/profile and canonical `.api.connection()` over one cursor.
- Public entry:`health-codec/local/viatom/fhr666`;also aggregate `health-codec/local/viatom`.

Shared `sdk-text.ts`,`command-session.ts`,`bounded-queue.ts`,structural GATT/Capacitor,pull/RPC/worker server primitives are reused. No runtime/backend download. Audio bytes are unedited with encoding/rate/channels unestablished;name is not a serial. Source pins and validation:`viatom-coverage.json#sourcePins.fhr666` and `#fhr666`. Physical/mobile acceptance remains priority1,last.
