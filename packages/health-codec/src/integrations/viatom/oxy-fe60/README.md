# Classic Oxy over FE60

Public entry: `health-codec/local/viatom/oxy-fe60`; aggregate exports the identical factories. Protocol: explicitly selected classic AA/55 CRC8 over FE60/FE61/FE62 Bluetooth GATT, or an injected whole-session host link. [Full I/O, setup and source guide](../../../../docs/home-health/viatom/oximetry/VIATOM-OXY-FE60.md).

`types.ts` owns literal profile/radio/model metadata and native/common setup hints. `native.ts` owns frozen UUIDs and binds the canonical parent `client.ts` through shared `transports/bluetooth/command-gatt.ts`. `device.ts` composes the canonical parent common projection. `../classic-binding.ts` owns shared option/source/stable-identity snapshots, and `../oxy-models/profiles.ts` owns the single35-model table. Parent identity/framing/file/ownership/decoder engines remain authoritative; no second transport lifecycle or file parser is copied here.

The model registry and both SDK transport-manager paths were statically traced. Fresh classic FE60 selection does not establish A5/encrypted/other firmware compatibility. Nine A5-dispatcher labels remain excluded. Definitions are inert, optional backends stay injected, and physical acceptance remains priority1. Group12 is still in progress; see [queue](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).

The pinned model-policy expansion is complete:35 shared classic/FE60 selections and9 OxyII demand/plaintext automatic selections. Exact source labels have one canonical spelling. Encrypted automatic access and the bounded alternate radio/file audit remain in group12;physical acceptance stays priority1.
