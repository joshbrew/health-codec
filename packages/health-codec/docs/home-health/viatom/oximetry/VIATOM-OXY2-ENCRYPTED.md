# OxyII encrypted automatic acquisition

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact setup with an optional backend](#compact-setup-with-an-optional-backend)
- [Exact startup and authentication inputs](#exact-startup-and-authentication-inputs)
- [Cipher policy and preserved data](#cipher-policy-and-preserved-data)
- [Types,receipts and minimal native access](#typesreceipts-and-minimal-native-access)
- [Bounded asynchronous stage and threading](#bounded-asynchronous-stage-and-threading)
- [Evidence and validation boundary](#evidence-and-validation-boundary)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxy2-models` exports **`createViatomOxy2EncryptedAutomatic`** and **`viatomOxy2EncryptedAutomaticDevice`** for the explicit **`oxy2-automatic-sdk139-key-reply`** contract. The same canonical native/common automatic engine supplies INFO, mask control, typed parameter/sleep/wave/optical/XYZ data and one bounded decoded FIFO. Original ciphertext and decoded payloads are retained together. [Owned sources](../../../../src/integrations/viatom/oxy2-models/encrypted/README.md), [plaintext automatic contract](VIATOM-OXY2-AUTOMATIC.md), [existing key-reply/cipher contract](../VIATOM-CIPHER.md), [model tables](VIATOM-OXY-MODEL-COVERAGE.md).

**This is a caller-declared, independently established XOR key-reply/AES128-ECB-PKCS7 session contract.** The nine exact model selectors preserve registry/type hints; they do not establish that every shipping firmware uses this handshake or key derivation. The manufacturer SDK confirms encrypted feed branches and shared data layouts; the already pinned public independent key-reply specification supplies the selected handshake contract. Private/app-key derivations and unknown firmware authentication are not implemented or guessed. No SDK keys are extracted. Physical/current-firmware/account acceptance stays priority 1, last.

## Compact setup with an optional backend

```js
import { createHealthApi } from 'health-codec/api';
import { viatomOxy2EncryptedAutomaticDevice } from 'health-codec/local/viatom/oxy2-models';
import { createViatomNodeCipher } from 'health-codec-node/viatom'; // Optional Node builtin provider.

const ring = createHealthApi({
  ring: viatomOxy2EncryptedAutomaticDevice(
    {
      ppg: 'raw-optical',
      accelerometer: true,
      sleep: true,
      profile: true,
    },
    {
      profile: 'oxy2-automatic-sdk139-key-reply',
      model: 'O2Ring S',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: knownNativeInfoBytes,
      responseCounter: 'echo-request',
      authentication: {
        authEncoding: 'sdk-bit-shifts',
        transport: confirmedTransport,
        createCipher: createViatomNodeCipher,
      },
      streams: {
        parameters: true,
        wave: false,
        ppg: true,
        accelerometer: true,
      },
      source: {
        targetUserId: 'owner',
        connectionId: 'session',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const result = await ring.getPpg();
  if (result.status === 'ok')
    await consume(result.data.ppg, result.raw.frame);
} finally {
  await ring.disconnect();
}
```

The definition is inert. `start({})` opens exactly one granted structural browser/Capacitor device or host-owned `openLink(signal,fail)` and runs the selected setup. Direct `createViatomOxy2EncryptedAutomatic(options)` starts immediately; await `ready`, then close in `finally`. `fileAccess`, HID, classic identity fields, demand options and a top-level cipher factory reject before I/O. Authentication has one canonical nested object. There is no chooser, scan, backend installation, clock/config/file/measurement/reset write or automatic polling timer.

The main package has no crypto/runtime dependency. Node's provider dynamically loads its builtin crypto module only when selected. Browser or threaded hosts can inject the same `ViatomCipherFactory` using a separately supplied implementation; this entry does not bundle a browser AES backend or claim native WebCrypto supports ECB. Acquisition/decoding/HTTP can run in the existing worker host; DOM/plugin objects are not assumed transferable. Providers may expose synchronous or asynchronous methods. The host controls device/target-user authorization and backend selection.

## Exact startup and authentication inputs

1. Read plaintext E1 INFO and validate the independently known stable `expectedInfoPayload` fields through the canonical automatic INFO parser. Its one snapshot supplies firmware, branch and serial pins; no duplicate expected-branch/firmware inputs are needed.
2. Validate the host's BLE receipt `{deviceId,attMtu,notificationMode:'notification'}`. ATT MTU must be247..517 and device ID must match. A static receipt or awaited `(context)=>receipt` is accepted. This observes a host-established transport; it does not negotiate browser MTU.
3. Send FF with the existing16-byte XOR-wrapped token, using explicit `authEncoding:'sdk-bit-shifts'|'desktop-u32le'`. `serialPrefix` defaults to four printable ASCII `'0000'`; `unixSeconds` defaults to current Unix seconds and does not write the RTC. `authTimeoutMs` defaults 1000 ms and accepts1..10000 ms. A missing reply, status/counter failure or malformed declared key reply fails the session; there is no no-reply/plaintext fallback.
4. Open one exclusively owned `createCipher(key,{signal,maxPayloadBytes})`. The temporary16-byte key is erased after the factory settles. Backend exceptions are normalized. Already-owned/closed/malformed providers cannot be borrowed. A result that arrives after cancellation is closed rather than installed into a live session.
5. Read E1 again through the selected encrypted-reply policy, decode it and recheck every stable native INFO field before admitting requested feed enable. The frame retains its original ciphertext and the decoded INFO snapshot.
6. Only if `streams` was supplied, send the explicit complete10 mask. Otherwise remain passive. Each boolean is required; getter mappings never choose feeds. No intermediate zero-mask/config/file-reset workflow is borrowed from demand/file preparation.

The selected handshake expects the device to remain quiescent through key setup. An unexpected push before the cipher is active fails closed instead of guessing its encoding or accumulating pre-auth observations. After activation, pushes can interleave with INFO/mask operations. `responseCounter` remains an explicit echo/preserve contract, not inferred from a model name. AUTH reply bytes, sensitive write fragments and reusable parser scratch are erased after consumption; late AUTH frames fail closed. Application-controlled transport tracing may retain its own copies, which the codec cannot erase.

The required INFO snapshot follows the same SDK UTF-8 automatic identity policy as plaintext streaming. Stable hardware, firmware, bootloader, branch, file/device/protocol and exact serial fields are checked; calendar, packet length, reserved/extension bytes may change. The eight branch bytes must be printable ASCII for this selected authentication profile. The snapshot is copied before I/O and capped at 8192 bytes/the frame bound. If E1 is declared encrypted, its expected padded body must fit the configured frame limit. Pins establish selected-session consistency, not cryptographic product attestation.

## Cipher policy and preserved data

`authentication.encryptedReplyCommands` is a unique declared subset of **16, 17, 18, 19, 20,225**. It defaults to **E1 and 17..20**. Mask ACK16 is opaque/plaintext by default because the reviewed dispatcher uses its status rather than a decoded body. A separately established encrypted ACK contract can explicitly include16. Empty replies remain empty; the native command/data parser enforces its own required body. Block alignment never chooses whether a command is encrypted.

After activation, nonempty outgoing command bodies, including the stream mask, are encrypted using the selected provider and exact PKCS7 length rules. Nonempty replies/pushes for declared encrypted commands must be block aligned and decode within the exact padding bounds. A bad provider result, padding, source count/body length or CRC closes the session; ciphertext is never returned as invented sensor samples. Explicitly declared plaintext commands remain plaintext even when their bodies happen to be16-byte aligned.

| Data location | Expected shape |
| --- | --- |
| `frame.raw` | Complete original native envelope and wire ciphertext |
| `frame.payload` | Complete original native wire body |
| `frame.decodedPayload` | Owned plaintext copy for an actually decrypted nonempty reply |
| `frame.cipher` | `'aes-128-ecb-pkcs7'` only when that frame was decrypted |
| `reading.data` | Same discriminated canonical parameter/wave/PPG/XYZ object as plaintext automatic acquisition, with complete plaintext `raw` |
| `reading.clock` / `receivedTimeMs` | Host notification-completion receipt time captured before asynchronous decoding; never fabricated acquisition time |

All payload types and getter behavior remain the [canonical automatic contract](VIATOM-OXY2-AUTOMATIC.md):17 parameters with optional80-byte raw sleep summary, 18 unaltered display wave with separate SDK display/inversion views, 19 unsigned 32 IR/red plus zero-copy signed SDK views/u8 motion, and 20 signed 16 XYZ. Source units, rates, calibration and native continuity remain unestablished. Zero optical/XYZ rows remain valid data; short classic acknowledgement semantics do not apply. No filtering, HRV/SpO2 derivation or clinical interpretation is added.

Common getters and native `read()` consume the same decoded FIFO. Separate getters acquire separate observations and may skip unrelated feed packets; use native `read()` or `getEvents()` to preserve each complete correlated packet. Native `read()` returns one packet or `null` when decoding/FIFO delivery has not completed. It does not busy-wait, enable feeds or replay data. Per-feed `startIndex` counts retained rows, while `index` counts delivered-to-queue acquisitions; neither establishes native loss continuity.

## Types,receipts and minimal native access

`ViatomOxy2EncryptedAutomaticOptions<M>` retains the exact selected model. For `'O2Ring S'`, native/common metadata exposes SDK ID124, family `'oxy2'` and profile `'oxy2-automatic-sdk139-key-reply'`. Only selected common getters appear. `getProfile()` carries required typed `security`, not an untyped dictionary. Native `.api.connection()` exposes `ready`, `closed`, `read()`, `getInfo()`, `setStreaming()`, `metadata()`, `stats()` and `close()`; demand `getRawPpg()` and file methods remain absent.

`security` contains `mode:'key-reply'`, `auth:'key-reply-observed'`, `cipher:'aes-128-ecb-pkcs7'`, the chosen token encoding, declared encrypted-command array, validated BLE receipt and host `completedTimeMs`. It contains no key or AUTH frame. INFO and mask methods return complete checked native frames; metadata's `infoResponse` is the post-auth INFO frame. Metadata/getter options are snapshotted so caller mutation does not change the running policy.

`close()` retains the standard native cleanup fields and adds `cipherClosed`:**null** means no provider factory was attempted, **false** means factory/provider cleanup was not fully acknowledged, **true** means the accepted provider closed and its tracked operations drained. A close deadline or disposal failure reports `forced:true`; a late provider result is still cleaned up when it arrives, without rewriting the earlier receipt. Failed provider cleanup remains quarantined across independently bundled demand/automatic imports. `nativeAcquisitionStopped:false` remains explicit; link/cipher cleanup does not attest the physical sensor stopped or restore an unknown prior mask.

## Bounded asynchronous stage and threading

Plaintext consumers retain synchronous notification admission and their existing FIFO. Encrypted sessions add one bounded O(1) input queue and **one ordered drain**, rather than one unbounded promise chain per notification. Admission counts the in-flight frame as well as queued frames. `maxPendingCipherFrames` defaults 32/max 4096; `maxPendingCipherBytes` defaults 1 MiB/max 64 MiB and charges complete wire frame plus payload bytes. Control replies and AUTH frames use this same bounded stage. Overflow fails without evicting packets.

The decoded FIFO keeps its existing independent128/max 4096 frame and 1 MiB/max 64 MiB allocation bounds. Its accounting includes ciphertext frame/payload, decoded plaintext and decoded arrays; zero-copy signed optical views count once. Input and output budgets are separate, conservative limits; their sum bounds both stages. Exact source lengths precede channel allocation. `stats().pendingTransformFrames` and `pendingTransformBytes` include in-flight cipher work; `queuedFrames` and `retainedBytes` report the decoded FIFO. They are distinct stages, not aliases for the same queue.

One shared cipher owner serves both demand and streaming sessions. It serializes outgoing encryption and incoming decryption, so the provider never receives concurrent method calls. There are two bounded producers:one exclusive command operation and one input drain. Hosts can implement the provider in a worker without requiring a thread-safe native cipher context or bundling a worker backend here. Closing stops admission, closes the provider and drains tracked operations before releasing its lease. Uncooperative work stays bounded and produces a forced receipt rather than late data delivery.

Wire payload capacity defaults 8192/max 65535 bytes. PKCS7 padding must fit that bound:encrypted optical data permits909 rows at 8192, or 7279 at 65535; the plaintext pure parser's larger limits do not override wire capacity. Command/frame-transform deadlines default 5s/max 300s, close2s/max 30s and inter-write pause0/max 1000 ms. Key-reply timeout is separately bounded as above. GATT writes remain20-byte chunks and notifications65536 bytes. No background heartbeat, polling, reconnect or speculative retries are added.

## Evidence and validation boundary

`viatom-coverage.json#sourcePins.oxy2EncryptedAutomatic` separates the already pinned independent key-reply/ECB-PKCS7 contract from SDK1.3.9 encrypted-feed dispatch/layout evidence. The manufacturer artifact remains LepuDemo commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`, AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. No manufacturer SDK execution, installation, redistribution, private app-key extraction or alternate key-derivation inference occurred. Public cipher test vectors are test-only, excluded from the package.

Focused validation covers18 new main tests plus 175 affected command/automatic/native-file/auth/HID regressions. Tests exercise nine structural model/GATT selections, all 32 encrypted fragmentation widths, known ciphertext/plaintext separation, sleep/optical/XYZ fields, INFO re-pin, explicit plaintext/encrypted ACK policies, asynchronous ordering/concurrency, slow-provider frame/byte overflow, padding capacity, timeout/abort/late factories, temporary-key erasure, shared cross-import leases and quarantine. One new authenticated separate-worker HTTP check interoperates with the real lazy Node provider and an independent test peer, alongside11 cipher-provider and two worker regressions. Strict public type consumers verify security/model/getter/frame/cleanup shapes. Physical firmware/MTU/mobile/sustained-throughput acceptance remains deferred.

The selected key-reply encrypted automatic branch is implemented. Unknown/private-key firmware contracts remain unsupported unless independently established; the next group 12 work is the bounded alternate radio/stored-body audit. [Authoritative queue](../../../../../../docs/health-codec-priority-queue.md).
