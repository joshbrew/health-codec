# BBSM S2 / selected A5 Bluetooth

Public entry:`health-codec/local/viatom/oxy-s2`;[complete setup,types,fields,identity/controls,clocks,bounds and next-Si guide](../../../../docs/home-health/viatom/oximetry/VIATOM-OXY-S2.md).

- `types.ts`:own model65/profile/family/INFO/metadata/connection hints over the canonical automatic contract;actual shared SDK S3 sensor schemas stay authoritative.
- `native.ts`:independently audited S2 E8FB/A5 policy and canonical factory;no alias for model199 or transport autodetection.
- `device.ts`:selected familiar getters and exact native `.api` metadata via one automatic projection/FIFO.

`../oxy-auto/` owns native/common session composition,stable identity,controls,byte/frame budgets and cleanup. `../oxy-s3/codec.ts` owns actual common SDK payloads;parent INFO/framing/optical/command/GATT/lease/pull/wire/HTTP remain shared. No backend/SDK loads on import. Other/classic/encrypted firmware,other Si editions and stored files remain explicit work;physical acceptance is priority1,last.

[Native files and finite recordings](../../../../docs/home-health/viatom/oximetry/VIATOM-OXY-S2-SI-FILES.md) are now implemented. `file-client.ts` owns model65/classic-vs-A5/body policy with literal wire-specific native hints. `recordings.ts` owns classic Oxy40 and modern sleep factory bindings. Parent `oxy-file.ts`/`oxy-classic-device.ts`/`oxy-sleep-device.ts` and the one native Oxy/S3-format readers own the shared implementation. Supplied bytes or compact acknowledged native acquisition;no decoder/backend/format alias duplication. Group12 selected baseline complete.
