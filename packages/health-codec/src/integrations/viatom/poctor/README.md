# PoctorM3102

Protocol:local passive BLE,SDK model79,service`00010203-0405-0607-0809-0a0b0c0d1910`,command`...2b11`,notification`...2b10`;strict UTF8/comma/CRLF,no source checksum/counter/native identity.

- [Complete public I/O,source schema,units,SDK quirks,bounds and acceptance guide](../../../../docs/home-health/viatom/VIATOM-POCTOR.md).
- `types.ts`:glucose/ketone/uric-acid unions,nullable values/minute-civil dates,Lo/Hi,SDK fallback/overflow and opaque records.
- `codec.ts`:bounded split/coalesced framer and exact source parsing;canonical framing removal stays separate from SDK fallback diagnostics.
- `native.ts`:passive zero-write owned session,selected-link/source pin,one byte/count-bounded queue and cleanup/quarantine.
- `device.ts`:selected familiar glucose/events/profile,one cursor and canonical `.api.connection()`.
- Public entry:`health-codec/local/viatom/poctor`;also aggregate `health-codec/local/viatom`.

Shared command-session/GATT/ownership/calendar/queue/pull/RPC/worker server primitives are reused. No SDK/backend dependency or automatic download. Source pins and focused validation:`viatom-coverage.json#sourcePins.poctor` and `#poctor`. Native queries/clock/history/start are absent in the reviewed SDK;physical/mobile acceptance remains priority1,last.
