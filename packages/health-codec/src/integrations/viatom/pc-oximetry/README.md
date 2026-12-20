# Shared PC oximetry engine

One implementation of the reviewed SDK1.3.9 AA55 oximetry protocol,used by the selected [PC60](../pc60/README.md) and [PC66](../pc66/README.md) policies. Parent [integration.json](../integration.json) records source ownership;[PC60 guide](../../../../docs/home-health/viatom/oximetry/VIATOM-PC60.md) and [PC66 guide](../../../../docs/home-health/viatom/oximetry/VIATOM-PC66.md) document selected behavior.

- `types.ts`: one expected native data/frame/options/lifecycle representation;generic profile/model/family parameters preserve concrete device hints.
- `codec.ts`: fixed259-byte strict fragmented/coalesced frame decoder,finite requests,F0/0F INFO and complete live/status/optical/opaque payloads.
- `gatt.ts`: frozen reviewed NUS/FFF service descriptors. Product folders explicitly choose a descriptor.
- `native.ts`: pinned setup,shared exclusive command session,bounded O(1) native ring,opt-in acknowledged feeds/heartbeat and owned cleanup.
- `device.ts`: common selected getters/correlated data/host clocks/events without duplicate per-product projection or queues.

This is an internal shared implementation,not a public wildcard device profile. Device-owned tables select actual reviewed models,GATT and INFO/serial dialects;unknown models/editions never fall back to a generic accepted device. Raw bytes/unknown semantics remain authoritative. PC80 shares only its reflectedCRC8 primitive. No backend/runtime is loaded on import.

PC68 uses the same AA55 frame encoder/decoder and reviewed scalar/wave primitives,with its distinct fields/query/history policy in [pc68](../pc68/README.md). Parent `bounded-queue.ts` and `owned-heartbeat.ts` now own the O(1) ring/optional timer primitives used by both compositions.94 affected core regressions and existing worker/HTTP checks passed after extraction.

[Classic PF/POD](../pf-pod/README.md) now binds17 explicit NUS/F0 serial+INFO model policies to this engine,with its own pf-pod family/profile/types and no duplicated acquisition code. Its distinct five-model A5 branch is now implemented in ../pf10aw1/README.md.

[PF10AW1 A5](../pf10aw1/README.md) shares canonical INFO38/five-byte-wave/finite byte-pair primitives while owning distinct live/config/file/stored policies.

[OxySmart model14](../oxysmart/README.md) now selects the canonical NUS/F0 serial+INFO policy with its own public model/profile/family bindings. No new acquisition engine/backend was introduced.

[SP20](../sp20/README.md) reuses canonical AA55/scalar/wave/GATT primitives with its distinct query/temperature/check/status policies. `decodePcOximetryHexInfo` now owns one hexadecimal-nibble INFO formatter shared by SP20 and PC68;ordinary PC60/OxySmart decimal-nibble policies remain distinct.
