# Viatom OxyII key-reply sessions

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal Node registration](#minimal-node-registration)
- [Exact wire policy](#exact-wire-policy)
- [Cipher-provider boundary and cleanup](#cipher-provider-boundary-and-cleanup)
- [Evidence and remaining work](#evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

The existing `viatomDevice` and `createViatom` factories accept explicit `oxy2-ble-key-reply` and `oxy2-hid-key-reply` contracts. They perform the XOR-wrapped key exchange, then use an injected AES-128-ECB/PKCS7 session for the implemented OxyII reads and file transfers. Ordinary setup remains INFO-only. The no-reply profiles retain their own strict behavior; they never switch into this contract automatically.

This is a protocol implementation, **not a verified encrypted-firmware product list**. Supply an independently known eight-character branch, four firmware bytes, transport conditions, token encoding and reply policy. Initial and post-auth INFO must match the pins; optional serial pinning also applies. Synthetic test branch `SYNTH001` is not a real-device recommendation. ECG products, other key derivations, pairing workflows and unknown firmware profiles remain separate work.

## Minimal Node registration

```js
import { createHealthApi } from 'health-codec/api';
import { viatomDevice } from 'health-codec/local/viatom';
import { createViatomNodeCipher } from 'health-codec-node/viatom';

// selectedOptions already contains one granted device/openLink or HID selection,
// expectedDeviceId, source ownership, and optionally expectedSerial.
// pinnedBranch/pinnedFirmware come from the exact reviewed device contract.
const ring = createHealthApi({
  ring: viatomDevice(
    { heartRate: true, oxygenSaturation: true, ppg: true, profile: true },
    {
      ...selectedOptions,
      family: 'oxy2',
      fileAccess: {
        mode: 'oxy2-ble-key-reply',
        expectedBranch: pinnedBranch,
        expectedFirmware: pinnedFirmware, // [byte, byte, byte, byte]
        transport: confirmedTransport, // deviceId, attMtu247..517, notificationMode
        authEncoding: 'sdk-bit-shifts', // explicit; desktop-u32le is a different packing
        autoRtSwitch: 0,
        createCipher: createViatomNodeCipher,
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const ppg = await ring.getPpg();
  const native = ring.api.connection();
  const files = await native.listFiles();
  if (files.files.length) {
    const downloaded = await native.readFile(files.files[0].name);
    // downloaded.bytes is the complete original decrypted file, returned after END.
  }
} finally {
  await ring.disconnect();
  // ring.api.lastCloseResult.cipherClosed reports provider cleanup acknowledgement.
}
```

For USB, select `oxy2-hid-key-reply` with `selectedOptions.hid`, omit `transport`, and supply the correct explicit `authEncoding`. The existing [HID64/report0](VIATOM-HID.md) identity, descriptor, report, ownership and tracing rules still apply; this does not add support for other VID/PID/report formats. Receipt types discriminate BLE versus HID by `preparation.profile` and `transport.kind`; USB has no invented ATT MTU. Native Node HID/BLE providers remain host-supplied.

Use the existing trusted acquisition-worker/server registration to run this same factory off the application thread. The built-in Node provider processes at most one bounded native payload at a time; it does not spawn a thread per crypto operation or require another server. HTTP consumers keep the familiar getters and typed raw frames. Credentials, cipher callbacks, transport objects and firmware pins belong in trusted host configuration, not client-supplied setup fields.

## Exact wire policy

1. Read plaintext INFO and check branch, firmware and optional serial before AUTH. A BLE receipt is checked before sending AUTH; a callback is awaited under the owned deadline/signal. Receipt validation does not negotiate an MTU or prove platform permissions.
2. Send the existing sixteen-byte XOR token in command `FF`. `authTimeoutMs` defaults to 1000 ms and accepts1..10000 ms. A missing reply, device error, wrong key type/length or malformed frame fails the session. No plaintext fallback, alternate token retry or model probing occurs.
3. XOR-decode the declared key reply: type1, key length 16, two reserved bytes, sixteen key bytes. Input is bounded 20..256 bytes; reserved/trailing bytes are uninterpreted. The decoder returns a new key and leaves caller input unchanged. Session AUTH payload/raw copies are erased and never included in metadata or ordinary errors.
4. Invoke the selected cipher factory once. Encrypt every subsequent **nonempty request payload** in the implemented operations, except AUTH. Empty request payloads stay empty. Envelope lengths and CRC cover ciphertext.
5. Decrypt nonempty replies only for `encryptedReplyCommands`: default `[0x00,0x04,0x05,0xe1,0xe4,0xf1,0xf2,0xf3]` (configuration, realtime, raw optical PPG, INFO, battery, list, read-start, read-data). A unique subset can declare plaintext replies for exact known firmware. Block alignment, PKCS7 padding and plaintext-size bounds are checked; alignment never decides whether encryption is enabled. Empty replies remain empty and native payload parsers enforce their own required lengths.
6. Explicitly send encrypted `10/00`, read configuration, refresh and re-pin INFO, and optionally issue `F4` when `clearFileReadState:true`. `10`/`F4` acknowledgements are expected empty under this contract. No other settings, RTC, alarm or measurement controls are added. Prior streaming state is unknown and not restored.

The raw frame always retains untouched `.payload` ciphertext and `.raw` envelope. Successful decryption adds `.decodedPayload` and `.cipher:'aes-128-ecb-pkcs7'`; parsing uses the decoded copy. Metadata includes `infoResponse`, configuration receipts include `configurationRaw`, live common results retain `raw.frames`, and file callbacks retain `chunk.raw`. These arrays survive the existing typed worker/HTTP wire format. File bytes contain the original native file, not encrypted transport blocks. Stateless `decodeViatom*` helpers accept plaintext; explicitly choose `decodedPayload ?? payload` when passing a received frame.

## Cipher-provider boundary and cleanup

Core imports no crypto implementation. `ViatomCipherFactory(key,{signal,maxPayloadBytes})` returns a fresh exclusive `ViatomCipherSession` with algorithm, closed state, encrypt/decrypt and close methods. Sync or async operations are allowed. Take your own key copy before resolving: the temporary key is erased after factory settlement, including late settlement after cancellation. Never share a session between device handles. Async providers must honor the signal and cancel/drain their owned work before acknowledging close; command and session-close deadlines still apply.

The optional `health-codec-node/viatom` entry lazily imports [Node's built-in crypto](https://nodejs.org/api/crypto.html#class-cipheriv) only when the factory runs. It adds no dependency, SDK, binary, key file or implicit download. It erases its owned JavaScript key on close/abort and normalizes crypto errors. This does not guarantee erasure of internal native crypto schedules, host traces, retained copies or process memory. `cipherClosed:null` means no factory invoked, `false` means cleanup not acknowledged, and `true` means the provider acknowledged cleanup. Forced close remains explicit; late factory results are closed when they arrive.

Browsers must inject a compatible provider; Web Crypto offers no AES-ECB operation. This package adds no browser crypto dependency and does not emulate ECB with another mode. A reviewed host/WASM/worker provider can implement this boundary without changing device usage. Browser tests use a **synthetic known-answer lookup**, not real browser AES or hardware. No browser provider is bundled.

AES-ECB/PKCS7 implements this device protocol only. It supplies no message authentication; the native CRC is not a cryptographic integrity check. AUTH uses a fixed public protocol salt, not a cloud credential. Optional HID report tracing remains explicitly unredacted and can expose authentication/key bytes; application-controlled trace copies cannot be erased by the codec.

## Evidence and remaining work

Focused tests cover key parsing, known AES block output, padding/capacity, pin rejection before AUTH, timeout/malformed replies, ciphertext/raw preservation, downloads, actual HID report adaptation, cancellation, late factories and cleanup. Forty independent .NET AES/PKCS7 vectors cover encryption/decryption at 0..8191 plaintext bytes. Actual browser module-worker checks exercise the injected-provider pipeline for BLE and HID synthetic peers; authenticated acquisition-worker HTTP uses the real lazy Node provider. Strict public type consumers check provider signatures and BLE/HID receipt narrowing.

Protocol facts were reviewed in the pinned independent [OxyII messages](https://github.com/khromov/wellue-o2ring-web-ui/blob/90f238f56239b2432ae2426417b922be0f657aa2/src/lib/protocol/oxyiiMessages.ts) and [session](https://github.com/khromov/wellue-o2ring-web-ui/blob/90f238f56239b2432ae2426417b922be0f657aa2/src/lib/devices/oxyiiSession.ts) sources. Original implementation only; that unlicensed source tree is not redistributed. Exact source paths/hashes are recorded in [coverage](../../../evidence/coverage/viatom-coverage.json). Published algorithm: [NIST FIPS197](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197-upd1.pdf).

Still required: exact encrypted product/firmware acceptance, physical key exchange, transport negotiation/permissions, real mobile providers, sustained throughput and recovery, alternative key/auth/F4 policies and Viatom ECG routes. Vendor target and priority 2 remain in progress; physical/platform acceptance stays priority 1 at the end.

[Audited OxyII raw optical05/0701](oximetry/VIATOM-OXY2-MODELS.md) now participates in this same explicit cipher contract. Its reading preserves original ciphertext frame bytes and decoded optical payload; no separate crypto provider or automatic product/firmware selection is introduced.

[Declared key-reply automatic acquisition](oximetry/VIATOM-OXY2-ENCRYPTED.md) now composes the same established cipher contract with the bounded streaming engine. Demand and streaming share one provider lease/key erasure/serialized encrypt-decrypt/late-result cleanup primitive across public bundles. Failed disposal stays quarantined; the streaming path preserves ciphertext plus decoded sensor payloads and runs asynchronous providers through a bounded stage. No additional native SDK or crypto dependency is bundled.
