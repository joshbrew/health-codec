# Wearable Sensing DSI SDK: declarations and runtime probe

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The selected public C1.13.1 DSI baseline is **3/3 steps complete**. This guide covers the separate
version/export inventory, which opens no serial port or headset.
[Direct C acquisition](DSI-NATIVE.md) now supplies full native channel/source
data and familiar typed electrical getters. [LSL](DSI.md) remains separate.

```ts
import { inspectDsiSdkRuntime } from 'health-codec-node/dsi/sdk';

const runtime = await inspectDsiSdkRuntime({
  pythonExecutable: host.pythonExecutable,
  libraryPath: host.dsiLibrary,
  librarySha256: host.trustedDsiSha256,
  expectedApiVersion: host.expectedDsiApiVersion,
});
inspect(
  runtime.apiVersionBytes,
  runtime.availableExports,
  runtime.missingExports,
);
```

These are trusted host settings. HTTP request bodies must not select executable
paths, a library, helper code, or a different user/device. Importing this entry
starts no process or download. Only calling the function launches the selected
existing Python 3.11+ interpreter and loads the hash-pinned DLL/so in its owned
child process. There is no DSI Python package dependency, compiler, installer,
SDK binary, or automatic native-library search.

## Exact source and ABI limits

The audit pins the public manufacturer-authored `DSI.h` **1.13.1**, available
in the BciPy/dsi2lsl source mirror, by immutable Git blob
`f3a3dac00f4c106f4a3418f6df4eb2867b862a21` and normalized text SHA256.
It records **115 declarations** without redistributing the header, libraries,
or implementation bodies. The [machine audit](../../evidence/audits/dsi-sdk-source-audit.json)
contains only declaration facts, source provenance, and validation evidence.

The current official guide is a separate source rather than a replacement
binary header. A concrete conflict is `DSI_Headset_WaitForBatch`: the pinned
header returns `void`, while the current guide returns `double`. Hardware,
accelerometer and feature queries also differ across those source surfaces.
No unreviewed combination is bound. Later direct acquisition/controls need a
selected exact header/runtime contract; adding a guessed return type can corrupt
data or process state.

This probe binds and calls only the two matching no-argument C signatures:
`DSI_GetAPIVersion` and `DSI_Error`, both returning C string pointers. It checks
the native error surface before and after reading the version. Original version
bytes are read through a bounded pointer scan, without an unbounded C-string
copy; no encoding conversion occurs before matching the explicit expected
printable ASCII value. No default version is inferred from the declaration
header. Pointer faults or hanging calls stay inside the killable child.

All 115 reviewed export names are then tested for presence without calling or
binding their signatures. A missing optional symbol is reported, not treated as
proof that the whole SDK is unusable. A present symbol is not a callable-method
implementation, supported feature, or accepted binary ABI. The report always
states `installedBinaryAbiAccepted: false` and `deviceOpened: false`.

## Expected output and hints

| Field | Meaning |
| --- | --- |
| `apiVersion`, `apiVersionBytes: Uint8Array` | Exact checked version and owned original bytes, excluding the NUL terminator. |
| `declarationHeaderVersion` | Literal `1.13.1`, independent of the observed runtime version. |
| `availableExports`, `missingExports` | Disjoint complete partition of the 115 concrete `DsiSdkExport` names. No callable controls are fabricated. |
| `probeExports` | Exact two-signature subset actually bound and called. |
| `librarySha256` | Expected trusted file digest checked before loading; not firmware or ABI acceptance. |
| `platform`, `pointerBits`, `byteOrder`, `cIntBits`, `cLongBits`, `cSizeTBits` | Actual process layout facts. `long` is not assumed to have the same width on Windows and Linux. Opaque handles are not dereferenced. |
| `close.forced`, `close.processExited` | Separate cleanup/OS-exit evidence. A successful result requires acknowledged close and actual exit. |
| `DsiSdkNativeError.code`, optional `.close` | Typed failure and cleanup evidence when a helper was started. Preflight failures have no process receipt. No automatic retry or fallback. |

Version bytes are capped at 256 and the native error check at 4,096 bytes.
Canonical health wire v1 frames are bounded to 128 KiB/4,096 nodes. One owner
thread does the C work; the existing bounded native dispatcher accepts close
through a one-item mailbox. There is no acquisition callback, sample ring,
per-sample worker, background poller, or headset control in this increment.

Request deadlines default to 30 seconds, maximum 120. Cleanup defaults to two
seconds, maximum 30. Abort and timeout terminate only the owned helper after its
bounded grace. Failure receipts may show `processExited: false` while the OS
settles forced termination; a child acknowledgement cannot invent exit. The
existing native lifecycle tracker still owns cleanup. Direct C hosts currently
support Windows/Linux, little-endian 64-bit, Python 3.11+. Other platforms and
real installed binary/driver/headset acceptance remain unverified.

## Verification and next steps

Synthetic checks use original ctypes foreign-call trampolines, genuine pointer
returns, exact effective argument/return widths, malformed strings, missing
symbols, native failures, digest-before-loader ordering, cancellation and hung
native work. Strict TypeScript consumers cover concrete export names, version
bytes and cleanup hints. Shared validation lives in the protocol-neutral
`src/transports/process/native-validation.mjs`; DSI does not import a TMSi model or
runtime. Existing TMSi and DSI LSL regressions accompany that small extraction.

Run `node --test tests/dsi-sdk.test.mjs` and
`python -B tests/dsi_sdk_probe_test.py` in the Node package. Reconcile a local
copy of the pinned public header with
`python -B scripts/reference-dsi-sdk.py <DSI.h> <report.json>` in core. These
checks load no vendor library. The optional offline proof is
`node scripts/check-dsi-sdk.mjs <report.json>` in Node, with
`HEALTH_CODEC_DSI_PYTHON` set to an existing absolute Python 3.11+ executable.
It installs only core and Node tarballs, offline, without optional dependencies,
install scripts or workspace links.

The selected direct baseline steps are:

1. **Done:** exact source/declaration audit and explicit runtime/export probe.
2. **Done:** isolated direct acquisition, full native channel/source metadata,
   callback packet times and original doubles, bounded ownership, familiar
   selected electrical getters and concrete `.api.connection()` tools.
3. **Done:** [idle native controls/impedance/status/logs and final audit](DSI-MANAGEMENT.md),
   including recording/export boundaries and all 115 declaration dispositions.
   90effective bindings are selected; 25 explicit exclusions remain outside this baseline.

TCP framing, current runtime headers/optional features, optical/fNIRS schemas,
recording formats and any unspecified fields retain their own access or schema
gates. No sampling rate, filter, reference, battery conversion, trigger width,
timestamp origin or recording behavior is inferred from a model name. Physical
headset/driver/firmware/platform/timing acceptance remains priority 1, last.

Sources: [pinned original header blob](https://api.github.com/repos/BciPy/dsi2lsl/git/blobs/f3a3dac00f4c106f4a3418f6df4eb2867b862a21),
[current official API reference](https://support.wearablesensing.com/api/quick_reference.html),
[official C guide](https://support.wearablesensing.com/api/getting_started/start_c.html),
and [vendor downloads/access requirements](https://wearablesensing.com/support/).
