# TMSi SDK SampleData

`health-codec/local/tmsi/sdk` is an independent browser/Node data adapter for the
public TMSi Python Interface **5.3.0.0 SampleData** boundary. It adds typed complete
metadata,owned sample snapshots,impedance layouts and familiar electrical getters.
No vendor code,SDK,Python interpreter,driver,liblsl or binary is imported,installed
or downloaded. Registration is inert. The existing [LSL route](TMSI.md) remains a
separate publisher contract.

**Priority6 / TMSi direct step1/3 implemented.** This increment accepts an explicit
host-owned source;this source entry does not open SAGA/APEX hardware. Step2 is isolated direct
runtime/device discovery/acquisition and read-only diagnostics. Step3 is explicit
configuration/controls,SD/native-file contracts and final model/runtime/resource
audit. Real-device/current firmware/driver acceptance remains priority1,last.

The separate [SAGA](TMSI-SAGA.md) and [APEX](TMSI-APEX.md) raw C routes implement
both native branches of step2. They preserve original C words and diagnostics before
Python conversion. This guide remains the contract
for already-converted Python SampleData providers.

## Minimal common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { tmsiSdkSourceDevice } from 'health-codec/local/tmsi/sdk';

const board = createHealthApi({
  board: tmsiSdkSourceDevice(
    { eeg: [0, 1], emg: [8] }, // original channel indices,not sample row offsets
    {
      source: selectedSource,
      connect: (signal) => openOwnedSdkSource(selectedDevice, signal),
    },
  ),
}).device('board');

await board.start({});

try {
  const profile = await board.getProfile(); // consumes no signal block
  const result = await board.getEeg();
  if (result.status === 'ok') {
    consume(
      result.data.eeg.channels,
      result.raw.sampleData,
      result.raw.rows,
    );
  }
  await board.api.connection().getConfiguration(); // if supplied by your source
} finally {
  await board.disconnect();
}
```

`openOwnedSdkSource` is a host-provided bridge in this increment,not an installed
function. Its concrete return type is retained through `.api.connection()`,so a
source's actual native methods keep their hints. No SDK setters are fabricated by
the source adapter. Literal selections expose selected EEG/EMG/ECG/EOG methods in
the concrete TypeScript handle. The common runtime may return unsupported status
for an unselected operation. Empty selection `{}` supplies a profile-only handle.

Rows assigned to different physiological metrics cannot overlap. Selection uses
original `channelIndex`,while metadata-array position is the emitted sample row.
UNI/BIP/AUX/sensor assignments are explicit host decisions;electrode names and
channel type alone do not determine physiology. STATUS,COUNTER,cycling status,
impedance,unknown and disabled rows cannot be selected as voltage waveforms. They
remain in the complete raw result. Repeated labels remain positional.

## Host source and expected input

`TmsiSdkConnection` exposes `source`,a `ready:Promise<{metadata}>`,`closed`,
`read():Promise<TmsiSdkChunk|null>`,and `close():Promise<unknown>`. The host must
own the selected connection,copy borrowed native storage before reuse,bound its
own queue and honor the connection AbortSignal. Readiness returns only the
metadata wrapper;extra runtime information belongs on separately typed native
methods. A raw chunk has:

```ts
const example = {
  source: { targetUserId, connectionId, deviceId, transport },
  sequence: 0, // increasing host delivery sequence
  receivedTimeNs: 123456789n, // host monotonic receipt,not UTC
  sampleData: {
    num_sample_sets: 2,
    num_samples_per_sample_set: 3,
    samples: Float64Array.of(a0, b0, c0, a1, b1, c1),
  },
};
```

The three SampleData field names mirror the published Python object. `samples`
must be a dense native `Float64Array` with exactly sets×rows values. Shared buffers,
wrong widths,subclasses and malformed dimensions fail. Buffer/length access uses
typed-array intrinsics;caller properties/iterators are ignored without execution.
Oversized backing allocations fail even for a small view. Metadata/options use
strict plain data objects;unknown keys,accessors,symbol properties and sparse
channel arrays fail without invoking field getters.

Metadata is snapshotted and frozen at setup:

| Field                     | Expected contract                                                                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `profile`                 | `tmsi-python-5.3.0.0-sample-data`                                                                                                             |
| `source`                  | Exact trusted owner/connection/device/transport attribution                                                                                   |
| `serialNumber`            | Original exact uint32 number;not an LSL source string or authenticated wearer                                                                 |
| `model` / `mode`          | Explicit `saga`/`apex` and `signal`/`impedance`                                                                                               |
| `acquisition`             | Host-declared `live`,`stored`,or `unknown`;never inferred from signal values                                                                  |
| `sampleSetRateHz`         | Observed emitted sample-set cadence,or null when unestablished                                                                                |
| Signal/SAGA `channels`    | Complete emitted order:channelIndex,name,unit,channelType,format,exponent,channelDivider,impedanceDivider,sampleRateHz,bandwidth,reference0/1 |
| APEX impedance `channels` | Complete pair order:channelIndex,name,realUnit,imaginaryUnit                                                                                  |

Original metadata values,unknown numeric channel types,empty/native unit strings,
divider -1 and unestablished channel frequency0 remain available. Selected
physiological rows must be enabled and have a positive reported rate. Native
metadata row count cannot exceed256;APEX impedance counts two emitted rows per
channel,so at most128 complex channels fit this boundary. No row is dropped to fit.

## Conversion,precision and row ordering

This boundary is **after the vendor SDK's conversion pipeline**. Published signal
conversion can include exponent scaling,SAGA sensor gain/offset calibration,
host masks,format0x0020 float-bit reinterpretation and overflow-to-zero replacement.
The adapter preserves the resulting Python numbers. It does not scale again,
reverse masks,reconstruct overwritten overflow values or advertise original C
float words as recoverable. The direct C route will need to preserve those words
before any conversion;that work is step2.

Float64 avoids the LSL writer's additional float32 rounding. For example,the SDK
value16777217 remains16777217 here. It does not restore precision already lost
upstream. NaN,infinities,negative zero and subnormal values stay in the original
owned interleaved buffer;no signal repair or finite-value filtering occurs.

The pinned SAGA signal pipeline uses active channels;the APEX signal pipeline uses
all device channels. Therefore APEX disabled rows must remain in the sample map.
Each channel's own reported rate and divider are retained alongside sample-set
cadence. Repeated/upsampled rows are not deduplicated,resampled or assigned a
made-up individual sample timestamp. No default montage,rereferencing or filter
is applied.

## Output and impedance access

`snapshotTmsiSdkSampleData(chunk, metadata, limits?, previousSequence?)` returns
`TmsiSdkReading`:owned original `sampleData`,every deinterleaved Float64 `rows`
array,immutable `metadata`,source/sequence/receipt,and typed `impedance|null`.

- SAGA impedance returns one scalar row per emitted channel,with explicit
  `unit:'device-native'`. Normal channel-unit labels do not establish that the
  impedance scalar uses those units;no ohm conversion is guessed.
- APEX impedance returns ordered `{channel,real,imaginary}` pairs. Real and
  imaginary unit strings remain independent. No magnitude,phase or norm is
  calculated. The published Python converter discards each C record's `ChanIdx`
  and retains positional pairs;this adapter cannot reconstruct or verify discarded
  per-record tags. Direct raw-C access must retain them separately.

For a host-owned impedance source:

```ts
import { snapshotTmsiSdkSampleData } from 'health-codec/local/tmsi/sdk';

const { metadata } = await source.ready;
const chunk = await source.read();
if (chunk) {
  const reading = snapshotTmsiSdkSampleData(chunk, metadata);
  consume(reading.impedance, reading.sampleData); // exact typed model-specific form
}
```

There is no new generic impedance metric in this increment. Profile-only common
handles and a source's own typed methods remain available;signal getters reject
impedance mode at readiness. SDK-native tools use the canonical `.api.connection()`.

Common electrical results are `data.<metric>:TmsiSdkSignal<'metric'>`. They retain
source,host sequence/receipt,sample count,sample-set cadence and channels with their
original units/rates/metadata. `stateRows` keeps every status/counter/cycling row
without decoding bits or repairing counter wrap/repeats/regressions. Common
channel/state arrays share the owned `raw.rows`;no second projection copy occurs.
No status enum,event semantics,packet loss,UTC or physiological interpretation is
inferred from those rows.

## Ownership,bounds and efficiency

All common metrics share one exclusive demand-driven cursor. Consecutive getters
consume consecutive blocks. Use one raw result when several signals must describe
the same interval. The common layer adds no queue,prefetch,background polling,
native thread pool,retry,reconnect or automatic device start. The source provider
owns any acquisition threads and buffering. Empty reads use the existing bounded
backoff;no timer runs while the consumer holds a yielded frame.

Defaults:4096 sample sets,262144 values,8MiB array-storage budget. Hard ceilings:
65536 sets,1048576 values,64MiB,256 emitted rows. Input backing bytes and combined
owned interleaved+deinterleaved array bytes are checked separately before output
allocation. Array storage is16bytes per scalar across those two representations;
this is not a total JavaScript/native/driver/process heap bound. Row deinterleaving
is one bounded pass;typed-array checks do not enumerate every sample property.

Source identity,increasing host sequence,exact dimensions/widths and receipt type
are checked on every block. Connections are single-use. A second owner cannot
borrow or close another handle's active source. Existing common readiness,abort,
failed-read and disconnect cleanup remains authoritative;arbitrary host promises
still require the provider to honor cancellation. Native close reports are retained
at `.api.lastCloseResult` without claiming the amplifier stopped.

## Workers,servers and validation

Browser workers can consume explicit owned SDK data from a host gateway. This is
not browser-native access to SAGA/APEX drivers. The existing [authenticated
acquisition-worker HTTP/socket server](../api/SERVER.md) can expose common getters and
explicitly mapped native reads;remote clients cannot select runtime paths,change
owner/source attribution or gain unlisted commands. The existing canonical health
wire carries Float64 arrays,original SampleData fields and bigint receipt time;
no alternative wire version or compatibility format is introduced.

Focused tests cover signal/impedance layouts,precision,unknown rows,units/rates,
full raw ownership,source/sequence/size failures,exclusive reads,abort and concrete
native type hints. Authenticated worker HTTP exercises signal data and explicitly
mapped complex impedance. A real browser module worker runs from an offline
installation of only the core tarball,with no optional backend or workspace link.
No vendor runtime or physical amplifier is used for those checks.

See [source facts and21 file hashes](../../evidence/audits/tmsi-sdk-source-audit.json) and the
[browser/offline proof](../../evidence/reports/tmsi-sdk-browser-validation.json). Primary sources are the
[pinned vendor release](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627)
and [official5.3 documentation](https://artinis-medical-systems-b-v.github.io/TMSi-Documentation-Python-Interface/).
Only API facts/hashes and independent code are shipped;vendor source bodies and
binaries are not redistributed.

Reproduce core checks with `node --test tests/tmsi-sdk.test.mjs tests/tmsi.test.mjs`
after building. Node HTTP checks use `node --test tests/tmsi-sdk.test.mjs
tests/tmsi.test.mjs` in health-codec-node. Regenerate facts with
`python -B scripts/reference-tmsi-sdk.py <local-pinned-source-root>
tmsi-sdk-source-audit.json`;the pinned LSL writer is read from the same source root,
or an explicit optional fourth argument can point to a separately saved writer.
Browser/offline proof uses `node scripts/check-tmsi-sdk-browser.mjs
<report-path>` with `HEALTH_CODEC_TMSI_SDK_TOOLS` pointing at an existing Playwright
installation. No tool installs an SDK automatically.

## Current direct implementation progress

TMSi is complete,3/3 selected implementation steps. The SampleData source,
SAGA/APEX raw acquisition,explicit management/card access and
[final cross-model audit](TMSI-AUDIT.md) are implemented.

- [SAGA acquisition](TMSI-SAGA.md) and [APEX acquisition](TMSI-APEX.md) preserve raw C data separately from converted Python SampleData.
- [SAGA management](TMSI-SAGA-MANAGEMENT.md) exposes explicit idle controls and stored downloads requiring a trusted saved layout.
- [APEX management](TMSI-APEX-MANAGEMENT.md) exposes explicit pairing/idle controls,driver-global events and downloads using native stored metadata.

Native hosts require Python3.11+ and an explicitly supplied trusted library.
Browser/source codecs require no Python or native backend. Actual installed
binary/driver/firmware/device/transport acceptance stays priority1,last.
