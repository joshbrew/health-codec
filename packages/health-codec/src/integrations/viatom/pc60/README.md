# PC60 source ownership

Selected SDK1.3.9 plaintext PC60 model/GATT/INFO policies and typed public bindings. Entry:`health-codec/local/viatom/pc60`;aggregate:`health-codec/local/viatom`.

See [complete API and data guide](../../../../docs/home-health/viatom/oximetry/VIATOM-PC60.md),parent [integration.json](../integration.json),[shared engine](../pc-oximetry/README.md) and [remaining model queue](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).

- `types.ts`: concrete PC60 names point to the single shared expected data contracts;model-specific INFO/serial requirements remain explicit.
- `codec.ts`: PC60 family bindings into canonical strict AA55 and complete data readers.
- `native.ts`: six exact model/GATT/INFO policies and native factory;no other-device aliases.
- `device.ts`: selected common factory delegates to the one shared projection,retaining PC60 profile/model/family hints and `.api` tools.

`../pc-oximetry` owns canonical codecs,types,GATT descriptors,bounded ring/heartbeat native composition and common getters shared with the independently selected PC66 policies. Existing command/GATT ownership handles physical link lifecycle. No backend or timer starts on import. No invented history,serial identity on0F profiles,clinical validity or calibrated NIR data. Physical/other firmware acceptance remains explicit.
