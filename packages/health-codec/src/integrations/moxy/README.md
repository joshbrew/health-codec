# Moxy Rev A converter codec and owned serial/common route

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../docs/optical/MOXY-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected Rev A converter serial feed and host TCP composition**

Independent frame/common/browser/Node worker baseline checked. Broader ANT/BLE/runtime and physical acceptance remain.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Live serial · `moxyDevice`

#### Setup

Supply `channel`, `input` when creating the driver. See the [driver guide](../../../docs/optical/MOXY-AUDIT.md) for the accepted values.

`channel` uses `number`. `input` uses `MoxyDeviceOptions { source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { moxyDevice } from 'health-codec/local/moxy';

const sensor = moxyDevice(channel, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data.nirs);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `moxyDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `nirs` | `validity`, `channel`, `clock`, `thb`, `smo2` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data?.validity, data?.channel);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 10 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**nirs** · Record a single sensor’s displayed oxygen percentage using the host receipt clock. Preserve the complete reading for the raw values and display range flags.

~~~js
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 10,
  maxWaitMs: 1000,

  select(data, reading) {
    return {
      clockId: 'host-receipt',
      timeMs: reading.receivedTimeMs,
      key: 'smo2',
      unit: data.smo2.unit,
      value: data.smo2.value,
    };
  },

  onBatch(batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
  console.log(recording.latest(10));
} finally {
  clearTimeout(timer);
}
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('nirs')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('nirs', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

See [integration.json](integration.json) for owned files and routes, [../../../MOXY.md](../../../docs/optical/MOXY.md) for the public contract and [../../../MOXY-AUDIT.md](../../../docs/optical/MOXY-AUDIT.md) for final source/model/resource limits.

This folder owns the bounded Rev A codec, native connection, session types and canonical common factory. Shared byte-session/serial/pull tools supply ownership, deadlines and lifecycle; optional worker/HTTP/TCP composition does not force a backend install. Selected converter baseline3/3 complete;overall partial/contract-gated for direct radio/stored/cloud/native-export routes. No physical/current model acceptance,old device-decoder dependency or vendor backend is required.

<!-- generated driver guide -->

## Moxy: selected converter baseline 3/3

The independent Rev A converter codec, owned native/common route and final source/model/resource audit are complete. **Overall Moxy remains partial/contract-gated**, not a claim that every generation, radio mode, stored export or cloud API is implemented. [MOXY.md](../../../docs/optical/MOXY.md) is the canonical developer workflow; [moxy-final-audit.json](../../../evidence/audits/moxy-final-audit.json) records the checked scope and outstanding contracts. Physical/current firmware acceptance stays priority1,last.

| Route or model boundary | Implemented scope / remaining evidence |
| --- | --- |
| ANT Analog Manual Rev A converter | Independent20-byte envelope,channels1..15,raw8-byte pages;explicit profile1/page1 tHb/SmO2 projection. |
| Native/common converter acquisition | `connectMoxy`, `moxyDevice`, `getNirs`, stream and raw `.api.connection().read()`;host-pinned source/channel and exclusive shared ownership. |
| Browser/worker serial | Existing explicit Web Serial facade;actual module-worker structural peer verified. Authorized physical port/electrical settings and current hardware remain priority1. |
| Optional Node TCP/worker HTTP | Host-approved byte tunnel,authenticated request/response and exact typed arrays verified. No assertion of native Moxy Wi-Fi;no backend dependency in core. |
| Other converter profiles/pages | Every native byte retained. No extra ANT+ sports profile decoder,rate,identity or loss-counter inference. |
| Moxy5 direct BLE | Current owner's manual confirms BLE/app workflows,but does not supply complete service/characteristic/page/control contracts. Not implemented;need exact model/firmware,bytes,acknowledgments and lifecycle vectors. |
| Current stored measurements / Settings / Portal | No stored-record/cloud endpoint/auth/share schema inferred from an app workflow. Versioned records,ownership,clocks,missing/status and export samples required. |
| Historical direct USB / CSV | Pinned original GoldenCheetah source inspected only. No engineering/download/erase commands,CSV parser,current-year insertion,timezone guess,row sorting or segment deletion adopted. Exact old model/protocol/time/column/sentinel contract required. |
| Raw ANT / full ANT+ acquisition | Existing generic ANT framing is separate. No network key,licensed profile/channel negotiation or inferred Moxy model support bundled. |
| Analog output / raw optical signals | No analog DAQ/calibration integration or raw detector/PPG access inferred from processed tHb/SmO2. Separate documented acquisition contracts required. |
| FIT / third-party receivers | Existing generic file/receiver routes are separate capabilities,not a new Moxy firmware/developer-field export acceptance claim. |

The manufacturer's [Moxy5 owner's manual Rev3](https://my.moxymonitor.com/hubfs/Software/Moxy5%20Owners%20Manual-Rev%203.pdf), PDF pages3,7and8, separately describes relative tHb and configurable update modes. It does not attest the Rev A converter's current firmware compatibility or fill in its wire sentinels. `thb.unit:null` therefore remains;no fixed cadence or clinical concentration conversion is added. Marketing pages and historical generations have different hardware descriptions,so a vendor name is not a universal model selector.

The Rev A framing source remains pinned by digest in the step1 audit. The current owner's manual,manufacturer Settings/device pages and pinned historical USB implementation are context-specific sources,not interchangeable wire specifications. No vendor code,PDF,firmware,license key,account credentials or downloaded backend is distributed by this increment.

The resource sweep confirms one20-byte decoder buffer,at most15assignments,one bounded copied input chunk (64KiB default,1MiB maximum),one reader,no retained output history and no background reads/per-frame worker creation. This describes owned buffers and control flow,not a whole-process heap or physical-throughput guarantee. Common unrelated-frame skipping is bounded;native reads preserve all frames in arrival order. Host receipt clocks and local accepted-frame indices stay distinct from sensor clocks and radio-loss detection.

Three new regressions supplement the33codec/session checks: a full1MiB chunk yields52428complete frames plus one completed suffix frame with the next chunk's clock;oversized input fails before decoding;unsettled readiness/read operations force bounded cleanup and late completion neither emits data nor releases quarantine. Existing100000-frame codec,4096-frame browser/common and actual TCP/threaded HTTP proofs remain synthetic. Strict public hints,registry,archive and isolated install checks cover the published entry boundaries. No physical signal,account,medical interpretation,total-RAM measurement or throughput guarantee is claimed.

Remaining routes are tracked as explicit contract follow-ups;they do not block completion of the selected converter baseline. Priority7 advances to Artinis,then NIRx.
