# TELEMED native-wrapper audit and setup inspection

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Inspect the selected DLL without loading it](#inspect-the-selected-dll-without-loading-it)
- [Public product and ABI boundaries](#public-product-and-abi-boundaries)
- [Observed startup and shutdown sequence](#observed-startup-and-shutdown-sequence)
- [Frame data and resource findings](#frame-data-and-resource-findings)
- [Requirements for a future live host](#requirements-for-a-future-live-host)
- [Checks and queue outcome](#checks-and-queue-outcome)

</details>
<!-- end guide navigation -->

**Selected recording/inspection baseline: 3/3 complete. Overall TELEMED coverage remains partial.** CH0001 channel and RF0001/2/3/4/explicit untagged RF playback are implemented. The public research wrapper1.0.1 is audited, and an optional Node file inspector is implemented. **No live DLL/COM/Android scanner backend is implemented.** [Channel guide](TELEMED.md) · [RF/IQ guide](TELEMED-RF.md) · [final audit](../../evidence/audits/telemed-final-audit.json) · [native source pins](../../src/integrations/telemed/native-source.json).

## Inspect the selected DLL without loading it

```js
import { inspectTelemedWrapper } from 'health-codec-node/telemed-inspect';

const report = await inspectTelemedWrapper({
  libraryPath: 'C:/research/usgfw2wrapper.dll',
  // Optional expectedSha256: your independently trusted 64-character hash.
});
console.log(report.architecture, report.missingExports, report.blockers);
```

Or run the packaged example with an absolute path:

```powershell
node node_modules/health-codec-node/examples/telemed-inspect.mjs C:/research/usgfw2wrapper.dll
```

The inspector only reads the explicit file. It does not load a library, resolve native function pointers, initialize COM, install/register a runtime, start a child process, contact a scanner or call any control. It uses Node 22+ built-ins and no optional backend. File inspection works on non-Windows hosts too; `platformMatches` and `architectureMatchesProcess` describe the current process independently. Browser recording imports do not import this tool.

The result is a frozen metadata descriptor containing SHA256, file bytes, COFF machine, PE32/PE32+ format, section count, sorted named exports, forwarded/unnamed exports, missing/unexpected names and matching published snapshots. All 63 named exports in the pinned public1.0.1 package match the two included DLL copies; both copies are the **same46,592-byte x64 snapshot**, not two independently tested builds. The source project also contains Win32 configurations; that does not prove a supplied32-bit binary exists.

`sourcePackageVersion:'1.0.1'` identifies the reference package, not the installed SDK or a runtime version getter. Unknown DLL hashes remain `matchedSnapshots:[]`; matching names or architecture never claims compatibility. Forwarded/zero-address functions do not satisfy the expected function set. Even for an exact snapshot, `libraryLoaded:false`, `nativeDeviceAccess:false` and `runtimeCompatibilityVerified:false` remain explicit.

`maxFileBytes` defaults 16 MiB and allows0..64 MiB, checked before allocation. The inspector reads at most 1 MiB per local-file request, retains one bounded file snapshot, and limits sections to 96, export functions/names to 4096 each and individual ASCII strings to 256 bytes. These are buffer/parser limits, not exact heap measurements or a full PE/security verifier. It validates metadata offsets and mapped ranges; it does not validate code, imports, signatures, scanner firmware or dependency compatibility. A file changed after inspection is a different artifact; no later loading is implied.

Host options are plain own data properties; unknown/accessor/symbol/explicit-undefined fields reject without evaluation. Optional hash pins are case-insensitive SHA256. Abort is checked before/around local reads and before parsing; it cannot interrupt an already pending kernel file request. The file handle always closes. `TelemedInspectionError.code` is `input`, `format`, `capacity`, `integrity`, `io` or `aborted`; messages retain no source path or file bytes.

## Public product and ABI boundaries

The [manufacturer research page](https://pcultrasound.com/research/research_tools/) lists ArtUs RF Data Control for Python/MATLAB/LabVIEW1.0.1 as a64-bit beamformed-RF wrapper for ArtUs EXT-1H/2H with the RF module. It is distinct from RF Data Control II2.2.6/channel recording access and from the separate Real-time Imaging research DLL1.0.2. No model capability is inferred merely from a shared SDK header or file name.

The [manufacturer SDK page](https://pcultrasound.com/support/sdk/) currently lists Windows Usgfw2 SDK4.4.0 and Android UsgfwA5.0.2. Public runtime downloads and the NDA/password-protected complete SDK have different access scopes. Android targets MicrUs/MicrUs Pro; the Windows C wrapper is not an Android or Capacitor implementation. Echo Wave II automation and B-to-Lines also have separate application/export contracts.

The public wrapper has C-linkage functions in `Exports.def`; its Python example uses `ctypes.cdll`. There is no exported per-session object, version getter, destination-capacity query, nonblocking frame dequeue or callback-drain acknowledgement. Global variables hold probe, data views, source selection, callback state and buffers, so concurrent sessions in one process are not established by this ABI.

| ABI item | Exact selected treatment |
| --- | --- |
| `int`, Windows `LONG`, `unsigned int`, `INT16` | 32, 32, 32, 16 bits respectively; do not substitute a non-Windows C `long` layout |
| `double*` timestamp | Host wall-clock nanoseconds converted to double at copy/read time; not an acquisition clock |
| pointer width | 8 bytes in the supplied x64 DLL; project configurations do not change that binary |
| C++ `bool` | Separate native boolean ABI, not a JS number/pointer convention guessed from `LONG` |
| structures | RF headers use packed declarations and dependent SDK types; do not infer FFI structure layout from JavaScript object property order |
| globals | One unverified process-wide native state; no safe multi-device ownership contract is exported |

The new tool exposes metadata only. It deliberately does not advertise typed native control functions as though they were usable device handles. The complete expected export-name set and exact primary file hashes are available in the source manifest for future binding work.

## Observed startup and shutdown sequence

This table documents source behavior; it is **not** a supported recipe for running the unmodified DLL.

| Native function | Observed behavior / return contract |
| --- | --- |
| `on_init()` | Resets shared state; must not be treated as allocating an independent session |
| `init_ultrasound_usgfw2()` | Calls `CoInitialize(NULL)` without checking that result, then creates Usgfw2; returns3 for SDK-object success, 2 for failure |
| `find_connected_probe()` | Selects collection item0, not a caller-selected stable ID; 101 success, 5 failure |
| `data_view_function()` | Creates B-mode data view and sets STOP; 100 success; -99/-150/-100 identify initialization failures |
| `mixer_control_function(...)` | Creates a native window, sets B mode/output rectangle/background, then **sets scan state RUN**; 89 success,-97 failure. This setup call is not observational. |
| `set_callback_scan_converter()` | Registers image callback; no explicit queue/drain contract is exported |
| `RF_data_controls()` / `set_callback_Sample_Grabber()` | Select/enable RF stream and sample callback; missing controls can return silently |
| `RF_Data_source_ID(1..4)` | Maps public selections1, 2, 3, 4 to SDK selections3, 2, 1, 0; 4 selects I/Q. Native void calls do not acknowledge configured state. |
| `Freeze_ultrasound_scanning()` / `Stop_ultrasound_scanning()` | Mutate shared scan state; not independent per-reader cancellation |
| `Close_and_release()` | Stops/relinquishes objects, unregisters callbacks, frees shared buffers, calls `CoUninitialize`; it provides no bounded in-flight callback completion receipt |

The wrapper creates its output window on the caller thread. `UsgfwWindow.cpp` also has a separate `RunWindow`/message-loop helper, but the mixer path calls `Create` directly; it does not establish that helper as the owner of all COM calls. Tk/MATLAB GUI examples do not establish a headless Node event-loop contract.

[Microsoft documents `CoInitialize` as STA initialization](https://learn.microsoft.com/en-us/windows/win32/api/objbase/nf-objbase-coinitialize), with each successful call balanced on the owning thread. [STA objects require an appropriate message loop and cross-thread marshaling](https://learn.microsoft.com/en-us/windows/win32/com/single-threaded-apartments). A JS worker thread alone does not supply that Windows ownership/message-pump contract. Calling blocking getters on the owner thread can also starve required dispatch.

## Frame data and resource findings

| Finding | Evidence and consequence |
| --- | --- |
| Implicit scan start | Mixer setup calls `put_ScanState(SCAN_STATE_RUN)`. A later stop/freeze call does not undo the fact that startup already ran scanning. |
| Unbounded native waits | `return_RF_data` spins until a newer counter and ready flag; `return_pixel_values2` similarly spins. No timeout, cancellation or sleep/event wait is exported. `Promise.race` around FFI would not cancel this work. |
| Shared mutable buffers | Callbacks allocate/reallocate/free global frame storage while getters inspect/copy shared dimensions, counters and ready flags. `volatile` fields do not establish synchronized buffer lifetime or an atomic coherent frame snapshot. |
| RF size mismatch | `elements_number` is an element count, not bytes. Payload copies occur only for an exact current size; the void function can still return dimensions/counter/time when the supplied count mismatches. A caller cannot treat those outputs as proof that samples were copied. |
| RF source layout | Single-plane signed 16, or planar I then Q for source4. Callback processing differs from the exact file writer; native media pitch/header/time handling cannot be inferred from the file parser. |
| Copy timestamp | Getter code calls `system_clock::now()` after sample copying and casts nanoseconds to double. The underlying callback `SampleTime` and native row times are not provided by this getter. Double precision does not preserve every integer nanosecond at current epoch magnitudes. |
| Image representation | The callback assumes width×height×4 source bytes, widens each byte to unsigned 32 and does not expose negotiated bit depth, pitch, orientation or buffer length in the image getter. This is not a verified generic RGB/RGBA image contract. |
| Counter/loss semantics | Signed process counters track delivery in shared state; no overflow, duplicate, gap/backpressure or stable frame-ID contract is exported. Counter differences cannot reconstruct lost native acquisition frames. |
| Shutdown | Control release precedes callback unregister in parts of teardown; explicit in-flight callback fencing/join and stable buffer ownership are not established. GUI success is not evidence of safe forced cleanup. |

These findings come from the hash-pinned source, not from executing a scanner or diagnosing a manufacturer's installed release. The inspector returns their six blocking categories for every file; a hash match does not resolve them. No unsupported native backend is silently tried when file playback fails.

## Requirements for a future live host

An original native host can use the public contract as a reference, with separately supplied authorized SDK headers/runtime. It still needs the following implementation work:

1. A single explicit Windows COM/window owner with STA initialization results checked, message dispatch, stable probe targeting and lifecycle calls kept on the owning thread. Multiple devices require a proven SDK contract or isolated per-device processes.
2. Configuration that remains stopped until an explicit acquisition command; separate observational inspection/status from RUN, power and transmit-related controls. Do not reuse the wrapper's implicit-RUN mixer call as a generic device start.
3. Native callbacks that validate media length, pitch, dimensions, source format and checked products before copying. Snapshot complete metadata and payload atomically, with a bounded reusable buffer pool and declared loss policy; use event-driven waits, not per-sample IPC or spin loops.
4. Nonblocking or bounded frame dequeue/status responses, explicit deadline/abort fencing and a process boundary that can terminate a wedged native call. Report forced cleanup honestly; do not free buffers still referenced by callbacks.
5. Exact native acquisition clocks/units preserved alongside separately labeled host receipt/copy clocks. Keep file recording timestamps and live wrapper copy timestamps as different contracts.
6. Stop acquisition, prevent new callbacks, drain/join in-flight work, detach callbacks, release native buffers/objects/window and balance COM on its owner. Only then acknowledge a clean close; prove the failure/late-open paths too.

Once that host exists, the current common imaging/profile and authenticated request/response acquisition-worker structure can wrap it. Raw metadata and supported native tools should remain on canonical `.api`; payload limits and serialization copies must stay separate from local native budgets. No empty `getImaging()` facade or guessed HTTP/COM method is shipped meanwhile.

## Checks and queue outcome

Nine focused inspector tests cover synthetic PE32/x64/ARM64, complete/missing/forwarded/ordinal-only exports, malformed headers/RVAs/strings, duplicate names, bounds, hash pins, abort and sanitized input/I/O errors. An independent Python standard-library PE reader agrees on all 63 exports and architecture in both hash-pinned DLL copies; 15 primary source/manual/project files are hash-checked. No ctypes/vendor DLL execution is used.

Strict type hints and an isolated offline core+Node install pass without optional backends. Existing recording proofs remain separately scoped:14 channel checks, 15 RF checks, independent manufacturer recordings, actual browser-worker/authenticated HTTP and core-only package evidence. No full-suite rerun or physical acceptance is claimed by this audit.

The three selected increments are complete: **channel/source audit**, **RF/IQ playback**, **native workflow/inspection/final audit**. Live wrapper/COM/Android access remains an explicit partial/gated follow-up, with the concrete work above. Priority 9 proceeds to **Interson USB ultrasound**. Physical/model/firmware/platform/account acceptance stays priority 1, last.
