# O2Ring-S USB HID

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Selection and report contract](#selection-and-report-contract)
- [USB-specific native setup](#usb-specific-native-setup)
- [Ownership,events and bounded tracing](#ownershipevents-and-bounded-tracing)
- [Host/Node and worker use](#hostnode-and-worker-use)
- [Evidence](#evidence)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` supports the pinned O2Ring-S USB HID64/report0 contract through the **same** `viatomDevice`/`createViatom` API as Bluetooth. Native USB preparation is explicit and separate from BLE preparation. General measurement/file shapes, raw values, clocks, limits and common getters are documented in [VIATOM.md](VIATOM.md). No SDK, driver or native HID library is downloaded.

## Compact use

```js
import { createHealthApi } from 'health-codec/api';
import { viatomDevice, viatomHid } from 'health-codec/local/viatom';

// Run the chooser from a browser user gesture.
const granted = await navigator.hid.requestDevice({
  filters: [
    {
      vendorId: viatomHid.vendorId,
      productId: viatomHid.productId,
    },
  ],
});
if (granted.length !== 1) throw Error('Select one ring');
const device = granted[0];
const ring = createHealthApi({
  ring: viatomDevice(
    { heartRate: true, oxygenSaturation: true, ppg: true, profile: true },
    {
      family: 'oxy2',
      expectedDeviceId: 'ring-usb',
      // expectedSerial:'an independently known native INFO serial',
      hid: { id: 'ring-usb', device },
      source: {
        targetUserId: 'user-123',
        connectionId: 'usb-1',
        transport: 'web-hid',
      },
      fileAccess: {
        mode: 'o2rings-hid-no-reply',
        expectedBranch: '2D010001',
        autoRtSwitch: 0,
        clearFileReadState: true,
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const pulse = await ring.getHeartRate();
  const list = await ring.api.connection().listFiles();
  const file = list.files.length
    ? await ring.api.connection().readFile(list.files[0].name)
    : undefined;
} finally {
  await ring.disconnect();
}
```

Choose exactly one of Bluetooth `device`, USB `hid`, or host `openLink`. There is no parallel HID device factory. Common getters/native tools/file imports remain canonical. Ordinary USB setup with no `fileAccess` only reads INFO; live getters do not trigger AUTH, switch or reset commands.

## Selection and report contract

WebHID does not expose a stable device serial/id. `hid.id`/`expectedDeviceId` are matching **host-assigned routing labels**. Selection pins the exact granted object, known VID/PID and available report descriptors; an optional INFO serial is a separate native identity pin. No first-granted-device or name-based fallback is performed.

| Field | Declared contract |
| ----------------- | ---------------------------------------- |
| Vendor/product | 1915/F33C |
| Report identifier | 0, separate from report data |
| Report data | Exactly 64 bytes, both directions |
| Prefix | Byte 0, count 1..63 |
| Payload | Next count unmodified OxyII stream bytes |
| Remaining bytes | Zero padding only |

Wrong report ids, widths, counts and nonzero padding reject explicitly. There is no length clamp, leading-zero stripping or speculative repair. Unknown HID devices and classic Oxy over HID are unsupported.

When native descriptors are available, input and output report0 must each describe512 bits. Unknown report IDs, widths and missing directions reject before opening. Descriptor traversal is bounded to 64 collections, depth 8, 64 reports per direction and 128 items per report. Descriptor-less host providers must supply the same64-byte contract. No feature-report probing, firmware or calibration operation runs.

USB writes use all 63 stream bytes per report:the 24-byte AUTH frame is one report. Bluetooth keeps conservative20-byte writes. OxyII frames can span reports within the existing payload limit. The checks include512-byte file chunks and independent codec vectors through8192 payload bytes, with no truncation or extra zero bytes appended to protocol data.

## USB-specific native setup

The reviewed profile is INFO firmware1.0.5.0, branch2D010001. `fileAccess.mode:'o2rings-hid-no-reply'` checks **both** before transmitting AUTH. It uses desktop u32 little-endian token time from the pinned USB reference, not the BLE profile's bit-shift encoding. It accepts no BLE MTU or notification assertion.

The profile runs once during normal `start({})` / `.ready`:selected identity/serial/firmware checks, FF no-reply guard, explicit10/00 switch, configuration readback, and optional F4 reset. It shares the existing no-reply/partial/late-reply, deadline/cancellation and non-secret receipt logic. It does not silently accept encryption-key replies or guess plaintext on failure.

`autoRtSwitch:0` explicitly requests10/00. Its prior setting is unknown and is not restored. The receipt records `zero-acknowledged`, not that measurement stopped. `clearFileReadState:true` explicitly resets possible pre-existing remote read state; defaultfalse omits F4. File transfers require an acknowledged END before returning success. No clock, alarm, reset-to-factory, delete, calibration or firmware write is issued.

`metadata().preparation` is a discriminated output:

| Profile | Typed transport |
| ---------------------- | ------------------------------------------------------------------------ |
| `o2rings-hid-no-reply` | `kind:'hid'`, device route id, VID/PID, report id, width/capacity |
| `t8520-no-reply` | `kind:'ble'`, selected device id, host-confirmed MTU and notification mode |

Only BLE has `attMtu`. `metadata().hid` also exposes the selected report contract when no preparation was requested. `stats().hid` exposes received/written report and payload-byte counters. Complete configuration/raw native receipts retain their existing types. The setup receipt never includes a token, key or raw FF reply.

An explicit host-prepared plaintext contract remains usable for independently specified workflows. Encrypted-key firmware, other USB branches/versions, classic HID and new VID/PID/report layouts remain unsupported until separately specified. The no-reply observation describes a protocol condition, not a cryptographic identity proof.

## Ownership,events and bounded tracing

The adapter uses the canonical shared HID port lifecycle. An opened/owned object cannot be stolen. Late opening/in-flight native work remains fenced until acknowledgement; forced close reports retain uncertainty. Optional native manager disconnect events filter the exact selected object. Pass `hid.events` for a host manager; the default is `navigator.hid` when available. Failed commands/deadlines still close a disconnected session when the provider lacks a disconnect event.

One pending native event read waits until input, cancellation or close. There is **no idle read deadline** or timer polling the device. Native open/write and observer work retain operation deadlines. The input ring defaults 64 reports/4096 bytes; `hid.maxQueuedReports` can raise it to 4096 reports. Overflow closes with a capacity fault rather than dropping history. Shared port fault observers can reenter close without duplicating native closes or replacing the original error.

Optional `hid.onReport(report)` is awaited and receives:

```ts
{
  direction: 'received' | 'written';
  reportId: 0;
  raw: Uint8Array; // complete64-byte container
  bytes: Uint8Array; // exact count-selected payload
  hostTimeMs: number; // native input receipt or output write acknowledgement
}
```

Both arrays are observer-owned copies. Mutation cannot affect parsing; slow observers apply bounded backpressure and can fill the native ring. Observer errors/timeouts close the session without exposing arbitrary diagnostic text. The trace is **unredacted**, including outgoing handshake bytes if enabled. No report history is retained by default.

Frame clocks preserve the final input report's original host receipt even if tracing delays delivery. Those clocks and output write acknowledgements are not sensor acquisition timestamps. Container reports and native OxyII frames remain separate views of the exact source bytes.

## Host/Node and worker use

An explicitly installed native HID library can be wrapped as `ViatomHidDevice`:vendor/product IDs, optional descriptors, `opened`, `open/close`, `sendReport`, and EventTarget input events with separate `reportId` plus DataView data. Normalize any host-library report-id prefix there; do not pass a65-byte host buffer as64-byte report data. A host manager can provide disconnect events. No `node-hid`, libusb, driver or vendor runtime is imported implicitly.

For explicit lower-level bridges, `openViatomHidLink(selection,expectedDeviceId,options)` exposes the owned byte link, identity and counters. Pure `encodeViatomHidReport`/`decodeViatomHidReport` preserve exact containers. Existing acquisition-worker HTTP registration still uses ordinary live/recording factories; typed native setup, PPG, download and common-getter pipelines are exercised through that same server.

WebHID availability, permissions and physical report behavior remain platform acceptance work. A module worker can run the codec or structural host bridge; do not assume a device chooser exists inside every worker. Browser checks here use a synthetic structural HID peer, not a physical permission/device session.

## Evidence

Pinned protocol facts:[O2Ring-S report/setup description](https://github.com/khromov/wellue-o2ring-web-ui/blob/90f238f56239b2432ae2426417b922be0f657aa2/docs/PROTOCOL.md), [WebHID transport reference](https://github.com/khromov/wellue-o2ring-web-ui/blob/90f238f56239b2432ae2426417b922be0f657aa2/src/lib/transport/hid.ts). The audited tree has no license; only protocol facts informed this original implementation. No third-party source, SDK, capture, recording or driver is redistributed.

New checks:18 HID cases plus 2 shared-port cases. Current targeted run:71 Viatom core +18 shared-port +45 API regression +1 expanded worker HTTP test =135 tests, plus strict public types and an actual browser module worker. Independent Python struct reconstruction covers63 report widths, 10 fragmented frames through8192 payload bytes and 40 desktop auth vectors. This is specification reconstruction, not vendor SDK/capture or physical authentication execution. [viatom-coverage.json](../../../evidence/coverage/viatom-coverage.json) records the evidence and remaining scope.

Explicit [HID key-reply/cipher contracts](VIATOM-CIPHER.md) are available separately from the reviewed USB no-reply profile. They require caller-specified exact firmware/branch and token encoding; no encrypted product model is yet accepted. The shared report64/identity/trace rules continue to apply.
