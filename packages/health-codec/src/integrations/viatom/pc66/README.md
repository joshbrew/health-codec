# PC66 source ownership

Independent selected SDK1.3.9 plaintext PC-66B/PC66B-VE policy and public API. Entry:`health-codec/local/viatom/pc66`;aggregate:`health-codec/local/viatom`.

See [complete API/data/lifecycle guide](../../../../docs/home-health/viatom/oximetry/VIATOM-PC66.md),parent [integration.json](../integration.json),[shared engine](../pc-oximetry/README.md) and [model queue](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).

- `types.ts`: PC66 model/profile/frame/reading hints and required complete native INFO+serial pins;shared expected data contracts have one owner.
- `native.ts`: exact model42/162 FFF0/F0-serial policies and selected native factory;does not register a PC60 alias.
- `codec.ts`: explicit PC66 family binding for the reviewed AA55 payload engine and F0 INFO reader.
- `device.ts`: selected common SpO2/pulse/PPG/events/profile factory with PC66 metadata and canonical `.api` native tools.

`../pc-oximetry` owns frame/data codecs,contracts,ring/heartbeat/native lifecycle and common projection. `../command-session.ts`,native ownership and command-GATT machinery remain shared. Unknown editions/history/encryption/physical compatibility remain explicit;no backend or automatic timer starts on import. Reuses the representative Wellue icon.
