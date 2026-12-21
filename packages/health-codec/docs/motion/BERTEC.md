# Bertec force plates

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal application](#minimal-application)
- [Routes and platform requirements](#routes-and-platform-requirements)
- [Exact native data](#exact-native-data)
- [Native tools](#native-tools)
- [Performance and lifecycle](#performance-and-lifecycle)
- [Browser and server](#browser-and-server)
- [Validation and remaining coverage](#validation-and-remaining-coverage)

</details>
<!-- end guide navigation -->

Selected control baseline 3/3 is complete: [final audit](BERTEC-AUDIT.md) and
[startup synchronization/gating, filter policies and native diagnostics](BERTEC-CONTROLS.md).
Overall vendor coverage remains partial/gated; physical acceptance stays priority 1, last.

Independent parsing of the public Bertec Device SDK2.57 C structures, plus an optional Windows-x64 Python/ctypes acquisition host. The browser-safe codec has no SDK dependency. Python, DLL, USB drivers and native dependencies are explicitly supplied by the host and are never installed or downloaded by this package.

## Minimal application

```js
import { createHealthApi } from 'health-codec/api';
import { bertecDevice } from 'health-codec-node/bertec';

const plate = createHealthApi({
  plate: bertecDevice(
    {
      force: [{ serial: 'YOUR-SERIAL', channel: 2, unit: 'N', axis: 'z' }],
      torque: [
        { serial: 'YOUR-SERIAL', channel: 3, unit: 'N*m', axis: 'x' },
      ],
      profile: true,
    },
    {
      profile: 'bertec-2.57-le-pack8',
      source: {
        targetUserId: 'owner',
        connectionId: 'force-session',
        deviceId: 'selected-plates',
        transport: 'native',
      },
      serialNumbers: ['YOUR-SERIAL'],
      pythonExecutable: 'C:/absolute/path/python.exe',
      libraryPath: 'C:/absolute/path/x64/BertecDevice.dll',
    },
  ),
}).device('plate');
await plate.start({});

try {
  const reading = await plate.getForce();
  if (reading.status === 'ok') consume(reading.data.force, reading.raw);
} finally {
  await plate.disconnect();
}
```

Replace the serial, paths, and channel/unit bindings using your verified device configuration. `consume` is your callback. Channel 2/3 above are examples, not a universal channel order. Generic `getForce()` and `getTorque()` now join the shared lexicon; unregistered getters remain unavailable in typed handles. Both return explicitly bound native channels and host-declared units/axes. No force is inferred from body mass, voltage or pressure, and no area/calibration/coordinate transform is applied.

`activity:true` exposes the entire SDK batch without inventing units. `events:true` exposes native AUX/SYNC status words for each device/frame; these are sampled rolling bit patterns, not deduplicated edges. `profile:true` returns a snapshot of the checked native metadata without consuming samples.

Getters/streams share one exclusive cursor. A force getter consumes an SDK batch; calling torque next pulls another batch. To process simultaneous force and torque from the same frames, use `getActivity()` or `plate.api.connection().read()` and fan out that one batch. No second sample queue or automatic replay is added.

## Routes and platform requirements

| Route | What works | What the host supplies |
| --- | --- | --- |
| `health-codec/local/bertec` | Pure worker-safe DeviceInfo/frame decoder, typed common source adapter | Exact selected2.57 native memory snapshots and metadata, or a compatible connection |
| `health-codec-node/bertec` | Dedicated Python/ctypes process, checked DLL version, buffered demand reads and native status/diagnostics | Absolute Python 3 executable, Windows-x64 SDK2.57 DLL, matching USB/native drivers and exact complete serial set |
| Existing acquisition-worker server | Familiar HTTP/socket operations, typed arrays/BigInt and owner grants | Server-side device registration with pinned backend/identity choices |

No browser WebUSB protocol is claimed. This SDK data-frame layout is not the device's USB packet format. The browser codec can consume authorized frames forwarded by a host, or run offline. Older SDKs, 32-bit hosts, other architectures/ABIs and arbitrary newer versions require a separately checked contract.

The startup route defaults to basic unsynchronized `NONE/NONE` with an all-device filter. Explicit host `streamControl` can select the checked native synchronization/gating modes in the control guide; optional `averaging`/`lowpassFiltering` are applied only at startup and read back. It acquires every device visible to that SDK handle and requires its **entire serial set** to equal `serialNumbers`. Extra, missing, duplicate or reordered identities/channel descriptors cause rejection or closure. There is no first-device matching. The SDK performs discovery before the set can be verified; this is not a claim of exclusive ownership against other applications or processes. Use one owner for the physical setup.

Default automatic zeroing is disabled and read back. Set `autoZero:true` explicitly to request the SDK's automatic zeroing behavior. No immediate tare, stored calibration write, timestamp reset, resampling or filter change is performed. SDK averaging, lowpass/computed-channel settings are read back and preserved in metadata; their existing state remains relevant to the values.

## Exact native data

The required profile is `bertec-2.57-le-pack8`. The downloaded July 2026 header declares `BERTEC_LIBRARY_VERSION=0x257`. Runtime rejects a different value before `Init`/discovery. Original ctypes declarations are checked for these sizes/offsets:

| Structure | Checked bytes / offsets |
| --- | --- |
| DeviceInfo | 616; channelCount76, flags80/81, geometry84–100, 32×16-byte channel names104 |
| ChannelData | 132; count followed by 32 Float32 slots |
| AdditionalData | 32; UInt64 timestamp, eventCounter, frameCounter, and AUX/SYNC bytes |
| DeviceData | 168; AdditionalData offset 136 |
| DataFrame | 8-byte aligned header, then168 bytes per device |
| DataStreamControl | 24 |

The header's `ReadBufferedDataStream` comment mentions `sizeof(int)` for the frame header. The accompanying C manual instead specifies `sizeof(DataFrame)`, and documents aligned allocation. This implementation uses the pack8 layout and requires the **SDK allocator** to report exactly `8+168*deviceCount`; it never substitutes4 or guesses. Runtime/physical acceptance must confirm that size for the installed library.

DeviceInfo retains firmware/protocol versions, status, hardware ID, serial/model, native sampling frequency, channel names, timestamp/pin capability flags, plate dimensions in mm and offsets in meters. Text is replacement-decoded UTF-8; original EEPROM bytes stay in `raw`. Channel count is 1–32, device count 1–32. Metadata validation re-decodes raw fields so a mutable display object cannot replace native identity/capability values.

Each sample batch contains `rows`, all devices, and every active native channel:

- `channels[index]`:native channel index/name, Float32 `values`, and per-value `finite` flags.
- `timestamps`, `eventCounters`, `frameCounters`:BigUint64Array with exact original UInt64 values, including values above JavaScript's safe-number range. Hardware capability flag distinguishes hardware timestamps from SDK-synthesized timestamps.
- `auxData`, `syncData`:Uint8Array rolling pin-status patterns; preserved even when hardware capabilities say the values are not meaningful.
- `raw`:owned native-memory snapshot for all rows. Float words, NaN payloads, negative zero, and source counters remain available.

These are SDK-delivered frames. The manual distinguishes hardware sampling timestamp from the counter assigned when data enters the outgoing SDK buffer. Its nominal 1 kHz behavior does not establish UTC, delivered sample rate, cross-device alignment, interpolation state or a loss count. Common event clocks use `native-tick` and identify hardware/SDK provenance; no conversion is applied. Wrap/reset/repeats remain visible. Native sampling frequency in DeviceInfo is explicitly not an asserted delivery frequency.

At the native boundary, only defined active fields leave the SDK process. Padding bytes, unused channel slots and bytes beyond native string terminators are zeroed to avoid exporting arbitrary process memory. This is explicitly marked `memorySnapshot:'defined-fields-zero-padding'`; it does not change defined samples/counters. The pure decoder preserves all supplied bytes. `raw` is not a USB capture or a pointer into native memory.

## Native tools

```js
const native = plate.api.connection();
const metadata = native.metadata();
const status = await native.command('status', {});
const rate = await native.command('deviceDataRate', { deviceIndex: 0 });
const effective = await native.command('effectiveDataRate', {});
const latest = await native.command('lastBufferedFrameCounter', {}); // bigint
```

All command inputs and expected output types have JSDoc/type hints. Device indexes are zero-based native enumeration indexes, shown in metadata. The baseline commands are:

| Command | Expected output |
| --- | --- |
| `status` | Exact native signed status code |
| `bufferedFrames` | Exact native signed count/status |
| `lastBufferedFrameCounter` | Exact UInt64 bigint |
| `autozeroState` | Exact native signed autozero state |
| `deviceDataRate({deviceIndex})` | `{hz,updatedWhen:bigint}` |
| `syncPulseRate({deviceIndex})` | `{hz,updatedWhen:bigint}` |
| `effectiveDataRate` | `{hz,updatedWhen:bigint}` |
| `zeroNow` | Explicit tare request, returns `{nativeStatus:0}` on SDK acceptance |

The [control expansion](BERTEC-CONTROLS.md) adds `currentControl`, `settings`,
`zeroLevelNoise({deviceIndex,channelIndex})` and
`frequencyGenerationLimits({deviceIndex})`, with complete native result hints.

`zeroNow` affects the owned setup's offsets; use the unloaded/calibrated procedure appropriate to your equipment. Acceptance is not a promise of completed zeroing; inspect native autozero state/status. No hidden retries. This route does not expose arbitrary native pin-output commands, internal frequency-generator modes, clock resets, aggregation/blending, computed-channel configuration, calibration writes or arbitrary FFI calls. Explicit CLASSIC stream startup can generate the native master reference output, as documented in the control guide. Other native data is preserved when provided by an independently configured compatible host, but configuration support is not inferred.

Native failures use `BertecError` codes and optional `nativeStatus`. Read-path overflow`-4` closes the source; it is never treated as a successful read or silently repaired. Unknown method/shape/index rejects before native dispatch. Vendor exception text, DLL output and device logs are not printed by the adapter. Native stderr is drained without retaining content; only byte counts are exposed. SDK status/metadata are available above; vendor file-log management remains separate.

## Performance and lifecycle

The SDK owns its native acquisition threads/buffer. JavaScript requests batches on demand; there are no callbacks crossing the FFI boundary, no timer draining the native queue, and no worker per sample. Defaults are 64 frames/read (1–256) and 1024 native buffered frames (128–8192). Maximum memory follows device count×168×capacity; configure capacity before collection. SDK overflow remains visible. Common empty reads back off through the shared pull mechanism.

Every native call runs in one killable Python child. The main app stays responsive if the DLL blocks. Parent request timeout defaults 90s (maximum 125s), discovery75s (maximum 120s, and below request timeout), close2s (maximum 30s). These allow the SDK's documented potentially long initialization. Native reads should return promptly; the same deadline bounds failures. One command/read is in flight at a time.

The host has an idle lease, default 10s (1–60s), so abandoned acquisition stops. Slow consumers must keep the lease/native buffer limits in mind; after a long pause, disconnect/reconnect rather than assuming continuous history. Native reads do not automatically clear old data or re-zero.

Close reports `{forced,processExited,streamStopped,acquisitionStopped,handleClosed,nativeStatus?}`. Stop/free/close calls are attempted on the native thread. A deadline can force process termination; it cannot prove the plate's physical state. The Bertec close promise and parent serial leases now wait for actual process exit, which can extend beyond the close acknowledgment/kill budget. The existing server's native cleanup registry also owns these children. Canonical health-wire v1 is used across Python and HTTP; the 4-byte LE pipe prefix is framing, not another application data format.

`bridgePath` can explicitly select a host-compatible Python backend using the documented request/response contract in the packaged source. It is a trusted local deployment/test extension, never a remote setup field. Default production code has no synthetic-device mode. Tests substitute original fake C-ABI functions through such a test launcher; they do not execute the vendor DLL.

## Browser and server

Use `decodeBertecDeviceInfo(bytes,{profile,index})` and `decodeBertecFrames(bytes,metadata)` in any browser module worker; `bertecSourceDevice(mapping,{source,serialNumbers,connect})` integrates a host feed with the same getters. `connect` returns `BertecConnection`, including `read`, metadata, native commands and close. The core does not open hardware or load Python.

For a server, return `{plates:{device:bertecDevice(mapping,options),setup:{}}}` from the existing `health-codec-node/server` factory. Keep serials, Python/DLL paths, bridge, units and source identity pinned there. The installed-package proof verifies authenticated HTTP and that client-supplied replacement settings cannot override those choices.

## Validation and remaining coverage

25 new focused tests, 45 shared API regressions, strict public core/Node consumers, 2 independent struct-packed DeviceInfo vectors and 3 multidevice frame vectors, an actual Edge module worker, and isolated Python/ctypes→acquisition worker→authenticated HTTP. Tests cover all 38 active fixture channels, exact counters/floats, native overflow, wrong versions/serials, automatic-zero policy, missing backend, cleanup and a hung native call. See [coverage evidence](../../evidence/coverage/bertec-coverage.json).

**Pending:**vendor DLL/USB-driver and real plate/firmware acceptance, sustained acquisition/hotplug/platform tests, broader clock/sync/pin controls, calibration workflows, computed-channel setup and vendor file-log tools. Force-plate brand/model coverage is conditional on this checked SDK ABI; pressure mats and other manufacturers remain separate candidates. No vendor SDK, binary, driver, header, manual or recordings are redistributed.

Primary source audit, 2026-10-27:

- [Bertec official SDK download page](https://www.bertec.com/downloads), [July 2026 SDK archive](https://downloads.bertec.com/SDK/Bertec_Device_SDK_July_2026.zip).
- Archive header`bertecif.h`v2.57, `80P-0165 Bertec Device Interface Library.pdf`(frame semantics/aligned buffer PDF pages16/38), and original vendor examples were inspected locally. Exact hashes are in the coverage file. The archive's vendor binaries were neither installed nor executed.
