# SP20 / Bluetooth AA55

Public entry:`health-codec/local/viatom/sp20`;[complete model/setup/I/O/temperature/query/clock/bounds guide](../../../../docs/home-health/viatom/oximetry/VIATOM-SP20.md).

- `native.ts`:SDK51/93/99 explicit FFF0/FFF2/FFF1 selections,pinned full serial+hex INFO,read-only battery/config queries,explicit acknowledged feeds and bounded native ownership/cleanup.
- `codec.ts`:canonical AA55 framing with finite SP20 requests,complete INFO/serial/battery/parameters/wave/config/temperature/raw contracts. Temperature uses BE16/100;config echoes are checked natively.
- `types.ts`:concrete model/profile/family options,all expected sensor/query/result/code/flag/extension shapes and native methods. No generic heartbeat or file method is invented.
- `device.ts`:familiar selected SpO2/HR/PPG/temperature/events/profile getters and one native `.api.connection()` over one passive FIFO.

Parent PC oximetry helpers own AA55/hex INFO/scalar/wave primitives;parent command-session/queue/leases own native lifecycle. Model-specific SP20 payload semantics stay here. PC68 now shares the same pure hex-INFO formatter without changing its selected version/name contract.

This is a selected plaintext sensor/query baseline. Manufacturer SDK encryption/automatic clock setup is not silently reproduced;encrypted responses fail unsupported. Native history/files,write controls,other/encrypted firmware,clock/continuity/unknown flags and physical/mobile-driver acceptance remain explicit limits. No vendor SDK/backend is installed or loaded on import. Ring/overnight variants are next in the authoritative queue.
