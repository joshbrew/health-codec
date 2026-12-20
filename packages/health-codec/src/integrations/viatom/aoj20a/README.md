# AOJ-20A

Owned protocol: [integration.json](../integration.json). Full setup, expected I/O, bounds, source evidence and server pointers: [VIATOM-AOJ20A.md](../../../../docs/home-health/viatom/VIATOM-AOJ20A.md).

- `codec.ts`: independent AA01/XOR framing and typed info,temperature,error and extended history-record codecs.
- `native.ts`: selected BLE/Capacitor/host connection using canonical owned command/queue/calendar primitives;INFO-only setup,passive reads and explicit D1/D3 requests.
- `device.ts`: familiar selected temperature/events/profile and typed native `.api.connection()`.
- `types.ts`: full native/common/profile/options/history/result/error contracts and source semantics.

Public entry: `health-codec/local/viatom/aoj20a`. Model18 `AOJ-20A` only. No SDK/backend bundled,automatic clock/measurement request,history deletion,serial/UTC invention or physical acceptance claim.
