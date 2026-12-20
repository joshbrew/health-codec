# Moticon OpenGo exports,desktop UDP and opaque Endpoint framing

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../MOTICON.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**OpenGo exports, selected desktop UDP and opaque Endpoint TCP**

Vendor-reader parity plus synthetic native/browser/HTTP proofs. Direct BLE, opaque payload semantics and actual models remain limited.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { moticonTextDevice } from "health-codec/local/moticon"
import { moticonUdpDevice } from "health-codec/local/moticon"
import { moticonUdpDeviceNode } from "health-codec-node/moticon"
import { moticonEndpointDevice } from "health-codec/local/moticon-endpoint"
import { moticonEndpointDeviceNode } from "health-codec-node/moticon/endpoint"
~~~

<!-- end overview -->

Owned implementation: typed native desktop-export columns, incremental file input, numeric UDP codec, common selected getters and lifecycle. Public core import: `health-codec/local/moticon`. Optional Node socket: `health-codec-node/moticon`, implemented in `packages/health-codec-node/src/integrations/moticon/`.

See [../../../MOTICON.md](../../../MOTICON.md) for exact input/output shapes, units/clocks, few-line usage, bounds, host file ownership, worker/server integration and remaining SDK/physical acceptance. [integration.json](integration.json) records protocol/runtime/source pointers. The new independent implementation does not reuse the vendor Python package. SDK protobuf/Bluetooth routes remain outside this implementation.

## Endpoint byte framing

[../../../MOTICON-ENDPOINT.md](../../../MOTICON-ENDPOINT.md) documents the independently implemented `endpoint/` route and `health-codec/local/moticon-endpoint`. It uses the shared byte-session owner and selected activity/profile handles;all protobuf bytes remain opaque. Optional incoming Node TCP is described below. This does not decode SDK sensors or implement direct BLE.

[Endpoint incoming TCP](../../../MOTICON-ENDPOINT-TCP.md) now adds the optional `health-codec-node/moticon/endpoint` route in the same owned Moticon folder,with shared `transports/network/tcp-listener.mjs`. Registration is inert;source/peer/binding stay host-owned. No sensor schema or direct BLE is inferred.

[Final selected baseline audit](../../../MOTICON-ENDPOINT-AUDIT.md) closes3/3 with92focused checks,synthetic backpressure/IPv6/abort/reopen and actual worker shutdown/port reuse. Overall direct-device coverage stays partial/gated;matching schemas,BLE and other model contracts are not supplied. Priority9/bedside monitors is next.

<!-- generated driver guide -->

## Moticon OpenGo: recorded exports and desktop UDP

`health-codec/local/moticon` provides independent, browser-safe file and live-feed adapters. `health-codec-node/moticon` adds a passive UDP socket. Neither imports a vendor SDK or downloads a backend. See [coverage](../../../moticon-coverage.json) and the [owned integration folder](../../../src/integrations/moticon/README.md).

## Recorded files

```ts
import { createHealthApi } from 'health-codec/api';
import { moticonTextDevice } from 'health-codec/local/moticon';

const insoles = createHealthApi({
  insoles: moticonTextDevice(
    {
      pressure: true,
      force: true,
      accelerometer: true,
      gyroscope: true,
      activity: true,
      events: true,
      profile: true,
    },
    {
      source: {
        targetUserId: 'owner',
        connectionId: 'recording',
        deviceId: 'insoles',
        transport: 'moticon-text',
      },
      open: () => selectedFile,
    }, // granted File/Blob, Uint8Array, or BinaryFileSource
  ),
}).device('insoles');

await insoles.start({});
const profile = await insoles.getProfile(); // does not move the data cursor
for await (const result of insoles.stream('pressure')) {
  if (result.status === 'ok') {
    consume(result.data.pressure); // per-column Float64Array, masks, native units
    saveNative(result.raw.batch); // all columns, original rows, events and header
  }
}
await insoles.disconnect();
```

Select only offerings present in the file: requesting an absent pressure/force/motion family fails setup. Getter names infer from the selected mapping. `getActivity()` contains every numeric column, including center-of-pressure, computed channels and external sensor inputs. `getEvents()` projects event names/groups to canonical events while native event values stay in `raw.batch.events`. Event pairs use the documented adjacent `Group label[]` / `Group[]` layout. Duplicate metadata keys remain ordered entries.

All sensor getters share **one exclusive demand cursor**. A second getter advances to the next batch; it does not reread the previous batch. For simultaneous processing of several metrics, consume activity or the raw batch once and fan it out. Profile reads are independent snapshots. Finished file streams end at EOF; each batch carries `done`. Empty numeric cells become NaN with `present=0`; supplied NaN has `present=1`. `finite` distinguishes finite values from NaN/infinities. Raw rows retain the distinction. Text event labels stay strings; event values stay native numeric values, including missing values.

Native desktop labels identify these typed families:

| Native field | Common view | Retained unit |
| --- | --- | --- |
| `left/right pressure 1..16[N/cm²]` | pressure | N/cm² |
| `left/right total force[N]` | force | N |
| `left/right acceleration X/Y/Z[g]` | accelerometer | g |
| `left/right angular X/Y/Z[dps]` | gyroscope | dps |
| `left/right center of pressure X/Y[-0.5...+0.5]` | activity | native dimensionless range |
| Other numeric columns | activity | original bracketed unit, possibly empty |

No left/right averaging, summation, unit conversion, axis transform, COP reconstruction, gait analysis, gap filling, trimming, sorting or duplicate removal occurs. The file time column is recording-relative seconds, including gaps/repeated or decreasing timestamps as supplied. Start timestamp, start local time, serial strings, duration, size and notes remain original metadata strings. No timezone, UTC alignment, sampling rate or authenticated device/user identity is inferred. These desktop units differ from some raw SDK protobuf units.

The parser accepts UTF-8 tab-separated OpenGo exports with English `time` and the required `Start time`, `Duration`, `Sensor insoles` header fields. It preserves other comments; an initial UTF-8 BOM and line terminators are removed from the text views. A nonnumeric cell outside a recognized event-label column, ragged row, repeated in-body header, invalid UTF-8 or nonfinite time fails with a code/position; source content is excluded from errors. Unknown numeric labels are retained without physiological classification. Translated headers and other file families need their own verified profile.

`openMoticonText(input, options)` offers direct `metadata()`, bounded `read()`, `closed` and `close()` methods. A Uint8Array is copied once before parsing; Blob/File and custom random-access `BinaryFileSource` read bounded ranges. Defaults are 256MiB maximum file size, 64KiB line/header/read chunk, 512 columns and 128 rows per batch. Configurable hard maxima are 8GiB, 1MiB line/header/chunk, 4096 columns and 1024 rows/batch. Memory follows one chunk, header, lookahead row and bounded batch; no whole-file row index is built. Per-range timeout defaults to 15s, maximum 300s. Cancellation/deadline stops waiting and passes an aborted signal to the host. A custom source must honor cancellation; its external file handle remains host-owned and is **not** closed by this adapter. No timer runs while idle.

## Live desktop UDP

Moticon's public software manual documents whitespace-separated numeric UDP output during Live Capture. Packets contain a timestamp followed by the configured channel selection; **labels, units, channel identities and a schema version are absent**. Copy the exact ordered preview from the installed sender. Check timestamp meaning/units there; if unavailable, declare `native-unspecified`. The following is an illustrative host configuration, not a claim that all installations use this layout:

```ts
import { createHealthApi } from 'health-codec/api';
import { moticonUdpDeviceNode } from 'health-codec-node/moticon';

const device = createHealthApi({
  insoles: moticonUdpDeviceNode(
    { force: true, accelerometer: true, activity: true, profile: true },
    {
      source: {
        targetUserId: 'owner',
        connectionId: 'live',
        deviceId: 'selected-insoles',
        transport: 'moticon-udp',
      },
      layout: {
        profile: 'opengo-desktop-udp-text',
        clock: {
          unit: 'native-unspecified',
          clockId: 'selected-desktop-timestamp',
        },
        columns: [
          { label: 'timestamp', kind: 'time', unit: 'native-unspecified' },
          {
            label: 'left total_force',
            kind: 'force',
            unit: 'N',
            side: 'left',
          },
          {
            label: 'left acc_x',
            kind: 'accelerometer',
            unit: 'g',
            side: 'left',
          },
        ],
      },
      udp: {
        localAddress: '127.0.0.1',
        localPort: 8888,
        remote: { address: '127.0.0.1' },
      },
    },
  ),
}).device('insoles');
await device.start({});

try {
  const reading = await device.getForce();
  consume(reading);
} finally {
  await device.disconnect();
}
```

In OpenGo, turn UDP Output off, choose destination address/port and channel filter, inspect the full preview order and then enable Output with Live Capture. Downloading recordings/replaying Analyze measurements does not produce live UDP output according to the manual. Licensing/features depend on the installed vendor software.

All configured columns, including timestamp index0, are required. The host explicitly assigns meaning, units and optional side. This is host configuration, not wire authentication. Equal-width channel reordering, changed units or a forged sender cannot be detected from numeric packets: disable/reconfigure the receiver whenever sender settings change. The socket filters literal selected peer IP and optional port before decoding. UDP delivery can lose/reorder/duplicate packets; the received datagram index is receiver-local and proves no acquisition continuity. Source timestamp remains native, separate from host `receivedTimeMs`. No UTC conversion or sample-rate assertion is made.

Node uses only built-in datagram networking. A fixed ring defaults to 256 datagrams/1MiB and fails closed on overflow rather than silently evicting samples. One checked packet is one native row; count/ASCII/number validation happens before projection. Explicit NaN/infinities in sensor values and signed zero are retained; overflowing decimal literals and nonfinite timestamps fail. Raw datagram bytes are copied. There is no active discovery, retransmission, keepalive, sender start/stop command or background polling.

Browsers can use `moticonUdpDevice(mapping, {source, layout, openDatagrams})` with a host-granted `DatagramPort`, or `decodeMoticonUdp(bytes, layout)` independently. Browsers do not acquire native UDP permissions through this API. The common feed shares the existing cross-integration port ownership registry. `.api.connection()` exposes native read/metadata/stats/close; Node `.api.udp()` exposes socket address and ring/peer counters. Disconnect closes the receiver, reporting `nativeAcquisitionStopped:false`; the vendor application remains host-controlled.

## Workers, servers and validation

Both routes fit the existing `createHealthApi` and acquisition-worker HTTP/socket server. Create the device map in the worker's host module and use fixed setup entries. Remote callers cannot replace the host's file, source identity, UDP binding or layout by passing setup data. Transfer batches with the existing canonical health wire format; do not invent JSON conversions that lose typed arrays, NaN or signed zero. Browser module workers can parse Blob/File or host feeds directly. No additional backend installation is required.

Focused checks cover UTF-8/chunk/CRLF boundaries, native masks/events, limits, malformed rows, range deadlines/abort, exclusive readers, schema snapshotting, peer selection and ring overflow. Real Edge module-worker and local acquisition-worker/HTTP proofs pass. Against vendor reader commit `086e04585f59caa4a12e1f7959a5a8a1a09c6f30` with `trim=False, fill_method='keep'`, every one of 26,447 numeric values and 16 events matched across 499 public sample rows/53 numeric columns. Windows Python needed UTF-8 mode to read the vendor's Unicode unit labels correctly. The vendor code/sample are research-only and are not redistributed.

Direct BLE, Endpoint SDK and their protobuf/calibration/control definitions require vendor-supplied SDK material. They are **not implemented** by this desktop route. Physical insole/current desktop acceptance, native pairing/recording controls, live timestamp-unit verification and sustained-rate/loss testing remain. No gait/clinical interpretation is provided.

Primary references: [public Python reader](https://github.com/moticon-rego/moticon-opengo/tree/086e04585f59caa4a12e1f7959a5a8a1a09c6f30), [software manual](https://moticon.com/wp-content/uploads/2025/06/OpenGo-Software-Documentation_A4_EN_03.06.pdf) (UDP output, pp25–27; footer says03.05 despite03.06 filename), [Programmer's Guide3.4](https://moticon.com/wp-content/uploads/2023/09/AN-002-OpenGo-Programmers-Guide-A4-EN-03.04.pdf), [software](https://moticon.com/opengo/software), [documentation index](https://moticon.com/opengo/docs).

The separate [Endpoint framing guide](../../../MOTICON-ENDPOINT.md) documents an independent bounded u16BE raw-envelope reader over an authorized byte source. It preserves all messages with typed activity/profile handles. Matching SDK protobuf sensor decoding,direct BLE and controls are still outside that reader.

The optional [incoming Endpoint TCP route](../../../MOTICON-ENDPOINT-TCP.md) is now implemented for opaque envelopes and typed activity/profile handles,including canonical worker/server/browser access. Sensor decoding still requires matching authorized protobuf definitions.
