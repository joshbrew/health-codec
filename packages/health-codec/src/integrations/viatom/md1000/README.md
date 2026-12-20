# MD1000AF4

Protocol:local BLE SDK12,5500 service/5501 duplex write+notify,canonical shared AD5 fixed17-byte FF FC report/control contract. Its own factory/literal profile is separate from SDK50's GATT route.

- [Complete public I/O,duplex transport,types,source,controls,bounds and acceptance guide](../../../../docs/home-health/viatom/VIATOM-MD1000.md).
- `types.ts`:own options/metadata/literal SDK12 native connection;raw payload types remain canonical `ViatomAd5Data/Frame/Reading`.
- `native.ts`:frozen MD1000 transport/profile policy,passive default/explicit startup over the shared owned engine.
- `device.ts`:typed HR/events/profile with MD1000 metadata and canonical `.api.connection()`.
- Shared `../ad5/codec.ts`,`session.ts`,`device-core.ts`:one bounded decoder/control/queue/lifetime/common implementation for both explicitly selected source models.
- Public entry:`health-codec/local/viatom/md1000`;unique factories/types also aggregate through `health-codec/local/viatom`.

No SDK/backend dependency/download or transport probing. Raw HR channel roles/units/tail/native clock remain unestablished. Source pins/validation:`viatom-coverage.json#sourcePins.md1000` and `#md1000`. Physical/current-firmware/mobile acceptance remains priority1,last.

`../fixed-frame.ts` is shared with the separate VCOMIN5-byte55AA policy;that does not merge device profiles or payload mappings.
