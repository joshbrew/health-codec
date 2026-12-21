# Orbbec SDK-v1 / OpenNI compatibility route

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Host provisioning and binary identity](#host-provisioning-and-binary-identity)
- [Selected earlier model routes](#selected-earlier-model-routes)
- [Same handles,explicit binding differences](#same-handlesexplicit-binding-differences)
- [Ownership,threading and resource policy](#ownershipthreading-and-resource-policy)
- [Evidence and acceptance](#evidence-and-acceptance)

</details>
<!-- end guide navigation -->

![Orbbec SDK protocol](../../assets/integrations/orbbec.svg)

Priority 5 Orbbec step 3/4 adds an explicit `sdk:'v1'` route for the source contract
at pyorbbecsdk tag1.3.4/commit7c8328700110b17ede015ea84b464997a9968744 with native
SDK1.10.16. It uses the same `health-codec-node/orbbec` entry and common getters as
[SDK-v2](ORBBEC.md). There is no automatic family selection or firmware migration.

```js
import { createHealthApi } from 'health-codec/api';
import {
  orbbecDevice,
  findOrbbecDevices,
  inspectOrbbec,
} from 'health-codec-node/orbbec';

const runtime = {
  sdk: 'v1',
  pythonExecutable: '/absolute/host/python',
  binding: {
    path: '/absolute/host/pyorbbecsdk.cpython-311-x86_64-linux-gnu.so',
    sha256: 'YOUR_64_LOWERCASE_HEX_BINARY_SHA256',
  },
};
const found = await findOrbbecDevices(runtime); // no device opened
const page = await inspectOrbbec({
  ...runtime,
  serial: 'SELECTED_SERIAL',
  sensorIndex: 0,
});
// Select an actual supported page.profiles[n].selection,not a guessed resolution.
const camera = createHealthApi({
  camera: orbbecDevice({
    ...runtime,
    serial: 'SELECTED_SERIAL',
    source: {
      targetUserId: 'owner',
      deviceId: 'camera',
      connectionId: 'session',
      transport: 'native',
    },
    streams: [
      page.profiles.find((p) => p.selection?.stream === 'depth').selection,
    ],
  }),
}).device('camera');
await camera.start({});

try {
  const depth = await camera.getImaging();
} finally {
  await camera.disconnect();
}
```

The example assumes inspection offered a supported depth selection; check that it
exists before registration. On Windows select the absolute `.pyd` path instead.
Keep binary and dependent SDK libraries immutable and host-controlled throughout
the session. Remote `start` input cannot change family, binary/hash, interpreter,
serial, owner, profiles, network endpoint or property grants.

## Host provisioning and binary identity

The pinned source **has no runtime `__version__` marker**. Its setup.py declares
1.3.1 even at source tag1.3.4. Consequently `wrapperVersion:null` is the honest
runtime output; it is not inferred from a tag or distribution filename. PyPI's
pyorbbecsdk1.3.2 is a different release and is not an automatic substitute. The
v1.3.4 GitHub release exposes no wheel assets in the recorded release metadata.

Provision the pinned source/native SDK in a dedicated host environment following
the vendor build guide. The binding's CMake supports `Python3_EXECUTABLE` and a
host pybind11 CMake package; its install output is under the source `install/lib`.
Supply the resulting extension and its dependent vendor libraries for the matching
OS/architecture/Python ABI. This adapter accepts standard-GIL CPython3.11–3.14;
that gate is not a claim that every historical vendor build supports each ABI.
Native driver/SDK/source-build acceptance remains priority 1, last.

Compute the hash locally once after provisioning, for example in Node:

```js
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const path = '/absolute/host/pyorbbecsdk.pyd';
const binding = {
  path,
  sha256: createHash('sha256').update(readFileSync(path)).digest('hex'),
};
```

Only explicit startup launches Python. It checks the interpreter gate, hashes the
exact selected native-extension file in chunks, checks file identity/size/mtime
around hashing, and rejects a mismatch before extension initialization. It then
loads that extension as `pyorbbecsdk` and requires `get_version()==='1.10.16'` before
creating Context. The binary hash identifies the host-selected extension; it does
not prove its source/build lineage or fingerprint dynamically linked vendor
libraries. Hosts own dependent-library provisioning and integrity. No SDK, driver,
Python, NumPy, compiler, viewer or native library is downloaded, installed, bundled or
loaded on JavaScript import or inert device registration.

## Selected earlier model routes

| Model | Selected route | Source qualification |
| --- | --- | --- |
| Astra+ | SDK-v1/UVC | Pinned product table lists firmware1.0.22/1.0.21/1.0.20/1.0.19. |
| Astra Pro Plus | SDK-v1's built-in OpenNI compatibility | Named in SDK-v1 Windows driver list and official OpenNI model list; no exact firmware row in pinned wrapper product table. Enumerate/inspect actual device before admitting a profile. |
| Gemini2XL | SDK-v1; direct IPv4 or actual native transport | Pinned table lists Obox V1.2.5 and VL1.4.54. Network streams may expose compressed profiles outside this fixed-format route. |

These are documented SDK routes, not physical-camera acceptance. Other models
advertised by SDK-v1 can be inspected through the same explicit adapter; model name
alone does not establish transport, format, sensor or firmware compatibility. The
source model/firmware table is a historical contract, not a recommendation to
install firmware. SDK-v1 supports some original OpenNI protocol devices internally;
this is **not a standalone OpenNI2 or Astra SDK adapter**. Original Astra/other
OpenNI-only models absent from this SDK's documented support remain unclaimed.
There is no protocol sniffing, USB command decoder, upgrade, downgrade or fallback.

On Windows the vendor lists a separate private/OpenNI driver for Astra Pro Plus,
Dabai/DCW/DW, Astra Mini Pro, A1Pro, GeminiE/E Lite and Gemini. UVC transports differ.
Linux device permissions/udev rules and platform SDK libraries remain host-owned.
The pinned SDK's macOS support list is narrower than Windows/Linux and does not
list Astra+/Astra Pro Plus; no cross-platform coverage is inferred from a shared
Python API. See the pinned [SDK-v1 platform/model guide](https://github.com/orbbec/OrbbecSDK/blob/v1.10.16/README.md).

## Same handles,explicit binding differences

`getImaging`, selected `getVideo`/`getAccelerometer`/`getGyroscope`, `getEvents` and
`getProfile` work as for v2. Native `read`, `metadata`, `stats`, `lastFailure`, `closed`,
`close`, property/state tools remain on `.api.connection()`. One common mixed cursor
retains source ownership and unedited SDK buffers alongside projected data.

| Surface | SDK-v1 behavior |
| --- | --- |
| Runtime identity | `{sdk:'v1',wrapperVersion:null,sdkVersion:'1.10.16'}`; source contract/hash documented separately. |
| Unopened discovery | Native serial/UID/PID/VID; `name:null,connectionType:null`, because this binding lacks their list getters. Discovery never opens devices to fill these fields. |
| Opened inspection/profile | Actual device name, connection type, serial/UID, firmware/hardware/state. Exact selected opened serial and UID rechecked. |
| Device opening | Native one-index `get_device_by_index` or two-argument `create_net_device`; no exposed exclusive-access enum. |
| Frame/profile association | The exact selected sensor callback supplies profileIndex. Type/format/dimensions checked; no bound `get_stream_profile()` to independently verify a frame fingerprint. |
| IR data source | Original `dataSource:{id,name}` from IR get_data_source; null on other frames or v2. Not inferred from requested sensor. |
| Pixel type/row stride | `pixelType:null,strideBytes:null`; full bytes/padding preserved. Do not infer depth/disparity semantics or packed stride. |
| Distortion | All 8 native coefficients retained; `model:null` because no distortion-model field is bound. |
| Profile extrinsics | All requested pairs explicitly `value:null`; no profile-to-profile extrinsic getter in the binding. Never fabricate identity transforms. |
| Boolean property | Native value/readback, `range:null`; C++ bool-range return type is not registered in this binding. Int/float ranges stay native. |
| Context removal callback | Own Context's single callback installed/replaced on cleanup; there is no callback registration token API. |
| Recording/playback | SDK-v2 options rejected before launch. Historical Recorder/Playback bindings are different and have no bound constructor in this source; v2 RecordDevice/PlaybackDevice semantics are not reused. |

All other contracts remain explicit:exact fixed Y16/Z16 depth and fixed
Y8/Y16/Z16/RGB/BGR/RGBA/BGRA video profiles, available accel/gyro profiles with native
rate/range enum IDs, original three microsecond clocks and unsigned 64 frame index,
signed 64 scalar metadata, optional bounded opaque video metadata, depth scale in
mm/count, SDK-native IMU units/temperature and selected calibration. Missing sensor
kinds or compressed/packed/video-codec profiles stay visible with `selection:null`.
No full-frame NumPy getter, hidden pipeline, alignment, clock sync or filter writes.
SDK native values can already be unpacked, transformed or filtered by vendor defaults.

Properties use the same fresh finite list, actual native permission/type checks,
exact optional ID/kind grants and readback. V1 boolean setters need no invented
range; the actual SDK remains authoritative. Unsupported structs/write-only kinds
stay unsupported; native exceptions close uncertain state without retry/restore.

## Ownership,threading and resource policy

Both families use one shared original runtime, one named-capsule frame copy, one
locked O(1) fail-closed record/byte deque and the canonical process/HTTP wire.
Only backend API differences live in `sdk-v1/bridge.py` and `sdk-v2/bridge.py`.
No additional backend is imported merely to use the other family.

Inspection and acquisition share the same serial/file lease in their calling JS
runtime. V1 cannot request v2's exclusive-access mode. Separate workers/processes
and other apps are not covered by this in-memory lease:the host must prevent
competing native access to the same physical device. Stop/cleanup is scoped to
owned sensors and Context callbacks. Missing/duplicate/opened-mismatched identities,
removal, overflow, partial starts and failed stop remain explicit. Sensor stop
releases the GIL; the pinned sensor start binding holds it. Parent deadlines and
close grace bound a stuck helper; no invented native scheduling guarantee.

The [shared resource table](ORBBEC.md#metadata-and-bounded-memory) applies:default
128 records/16 MiB queued, 8 MiB per frame, 16 records/4 MiB demanded batch; hard maxima
8192/128 MiB, 32 MiB frame, 32 records/32 MiB batch. The SDK/driver can retain additional
queues; these are not total-process limits. Scalar metadata<=64 IDs, opaque metadata
<=64KiB. No silent latest-frame overwrite,prefetch or background property polling.
The SDK-v1 native implementation is not audited as open source here; public headers
and Python bindings establish this route, not internal decoder/queue behavior.

## Evidence and acceptance

[Wrapper source tag1.3.4](https://github.com/orbbec/pyorbbecsdk/tree/7c8328700110b17ede015ea84b464997a9968744),
[pinned SDK-v1 model/driver guide](https://github.com/orbbec/OrbbecSDK/blob/v1.10.16/README.md)
and [pinned OpenNI model reference](https://github.com/orbbec/OpenNI_SDK/blob/a640cb3724f323dc83d410d0550b5d504894db8a/README.md)
are statically recorded:19wrapper/header/build files plus 6document/release metadata
hashes and expected API facts. Reproduce with
`python scripts/audit-orbbec-v1-sdk.py <audited-source-folder> <output.json>`.
Additional downloaded documentation is only an audit input; no vendor source body
or executable SDK is redistributed. Coverage facts live in
[orbbec-coverage.json](../../evidence/coverage/orbbec-coverage.json).

Eight earlier process tests plus the v1 authenticated worker HTTP route verify the
missing-method contracts, raw/calibration/clock preservation, property permissions,
failed-start/stop/removal/bounds, shared lease and pre-import binary-hash rejection.
V2 regressions, core expected-shape checks and strict consumer hints also pass.
Actual source builds, vendor runtime/driver/model/firmware behavior, physical sensors
and sustained throughput remain priority 1, last. The selected baseline is now4/4
complete; the [final audit](ORBBEC.md#final-modelruntimeresource-audit) records
full-HD/resource/HTTP checks, model/ABI limits, performance and offline package proof.
Priority 5 proceeds to MediaPipe, then WebGazer.
