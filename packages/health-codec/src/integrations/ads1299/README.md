# TI ADS1299 raw conversion frames

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/ADS1299.md) · [API reference and types](#api-reference-and-types)

**Turn board measurements into signed EEG channel values.** Your hardware must collect complete ADS1299 transactions and pass the bytes to the decoder.

**External resources** · [TI ADS1299](https://www.ti.com/product/ADS1299) · [Datasheet](https://www.ti.com/lit/ds/symlink/ads1299.pdf)

<details>
<summary>Supported formats and testing limits</summary>

Host SPI/GPIO frames → signed ADC decoder/common handle

Frame/bulk decoding implemented. Host supplies acquisition and transport.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read brain activity (EEG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Brain activity (EEG) · App-supplied data · `ads1299Device`

#### Setup

[Find the connection settings and examples](../../../docs/sensors/ADS1299.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `channels`. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ads1299Device } from 'health-codec/local/ads1299';

export async function runSensor({ options, setup }) {
  const sensor = ads1299Device('eeg', options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEeg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `sampleCount`, `capture`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleCount`, `capture`, `layout`, `counts` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.sampleCount);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('eeg')) {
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
const live = device.subscribe('eeg', {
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `ads1299Device`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) records the independent conversion decoder and common host-source adapter. [Exact format,types,timing and access boundary](../../../docs/sensors/ADS1299.md).

`decoder.ts` owns signed/status/optional nominal-voltage and allocation-efficient bulk parsing;`device.ts` owns the typed raw capture input and common getter binding. Native SPI/GPIO access must be supplied by an owned host bridge;no device transport is fabricated.

<!-- generated driver guide -->

## ADS1299: exact raw ADC transactions

`health-codec/local/ads1299` independently decodes already-aligned SPI
conversion transactions for one ADS1299-4,-6 or-8 chip. It preserves signed
counts, status bits and original bytes, with optional host-declared nominal
voltage scaling. It does not reuse a vendor SDK's converted waveform.

```js
import { createAds1299Decoder } from 'health-codec/local/ads1299';

const adc = createAds1299Decoder({ channels: 8 });
const frame = adc.decode(rawSpiTransaction);
frame.counts; // Int32Array: exact signed24-bit words
frame.status; // raw word, positive/negative lead-off masks, GPIO data
frame.raw; // owned unchanged27-byte conversion transaction
```

Channel count is explicit; transaction sizes are 15, 21 and 27 bytes. The status
prefix must match the chip's native conversion format. Truncated, oversized,
shared-buffer and misframed input fails; there is no guessed resynchronization.
No sample counter or clock exists in this frame, so `nativeClock` is null.
Lead-off masks are raw register bits: their interpretation depends on enabled
lead-off sensing. A zero mask alone does not establish electrode contact.

## Optional nominal volts

```js
const adc = createAds1299Decoder({
  channels: 8,
  scale: {
    referenceVolts: verifiedDifferentialReference,
    gain: actualPgaGain,
  },
});
const frame = adc.decode(rawSpiTransaction);
frame.nominalVolts; // optional Float64Array; counts/raw remain unchanged
```

Gain can be one supported value or a per-channel list. The decoder snapshots
it once. Nominal volts use TI's conversion LSB `Vref / (gain * 2**23)` and retain
the signed negative rail and negative one-LSB code. No reference/gain default,
offset removal, rectification, filtering or measured calibration is invented.
Absent scaling leaves `nominalVolts` undefined and `scale` null. Actual analog
gain/reference, mux modes, powered-down channels, calibration error and electrode
configuration must come from the host/device; they cannot be recovered from
this data frame. Recreate the decoder when those settings change.

## Batches and the common workflow

`adc.decodeBatch(transactions)` accepts up to 256 whole conversions from the
same configured ADC. It allocates typed arrays per batch instead of per sample:

```js
batch.counts[sample * batch.channels + channel]; // sample-major Int32
batch.nominalVolts; // optional matching Float64 matrix
batch.status.words; // Uint32Array, one unchanged status word per sample
batch.status.leadOffPositive; // Uint8Array
batch.status.leadOffNegative; // Uint8Array
batch.status.gpio; // Uint8Array
batch.raw; // joined original transactions; frameBytes locates each boundary
```

Raw buffers are copied only over the supplied view range, so a reused SPI
buffer or unrelated large backing allocation cannot alter/leak into a delivered
batch. Counts, status, nominal volts and raw bytes survive the existing binary
HTTP/socket encoder. Hardware loss remains unknown, not inferred from batch size.

For the same common device workflow as other sources, plug in a host-owned
raw transaction bridge:

```js
import { createHealthApi } from 'health-codec/api';
import { ads1299Device } from 'health-codec/local/ads1299';

const sensor = createHealthApi({
  sensor: ads1299Device('eeg', {
    channels: 8,
    connect: openOwnedSpiBridge,
  }),
}).device('sensor');

try {
  await sensor.start(hostBridgeSetup);
  const result = await sensor.getEeg();
  if (result.status === 'ok') consume(result.data.eeg.counts, result.raw);
} finally {
  await sensor.disconnect();
}
```

`openOwnedSpiBridge(input,callbacks,signal)` is the **host integration point**,
not a shipped Linux driver. It returns a connection with `closed` and `close()`
and can provide native `start()`/`stop()` controls. Feed a bounded capture object
to `callbacks.push({ transactions: [rawFrame, ...], timing })`.
Await its promise where the source can honor producer credit, and forward
source errors to `callbacks.fail`. Batch64 is the default maximum per push,
configurable up to 256; common buffers independently default to four batches/
1 MiB. Overflow or malformed data closes the owner without returning a partial
batch. No timer or idle polling is introduced.

Optional `timing` contains `clockId`, `basis`, `unit` and one `timestamps` value
per transaction. Float64 and exact BigInt64 timestamp arrays are supported.
The captured batch stores an owned copy under `capture`; ADC `nativeClock`
still remains null. Host Unix/monotonic, external-device and sample-counter
clocks stay distinct. Units/clock identity/value type must remain consistent
within one source session. No clock conversion, sorting, resampling, verified
UTC synchronization or hardware continuity is invented. Omit timing when it
is unavailable; it cannot appear/disappear partway through a session.

The chosen `eeg`, `emg`, `ecg` or `eog` getter follows the host's physical
sensor/electrode arrangement, not an automatic ADC classification.
`.api.connection()` preserves the supplied bridge's exact native methods/types,
including register operations if that bridge implements them. Setup types stay
specific to the host. Existing source lifecycle, cancellation, server controls
and DSP workers remain shared.

The package does **not** open SPI/GPIO, send register commands, provide a
browser SPI API, capture DRDY timestamps, infer daisy-chain layouts or merge
two chips into a synchronized16-channel record. Dual-chip boards need explicit
host chip/clock identity and acquisition coordination. A worker/Node/Pi service
must provide raw transactions before any lossy SDK conversion. This route cannot
repair the transformed values from the [PiEEG native SDK](../../../docs/eeg/PIEEG.md) or rounded
server JSON. The separately audited PiEEG-server protocol is not implemented by
this decoder or silently treated as raw ADC access.

Thirteen focused checks pass against24 independent Python-generated byte/voltage
fixtures: signed rails/one-LSB values, all chip sizes, status masks, per-channel
gain, bulk order, buffer ownership, wire round trips and common source cleanup.
Strict consumer types pass. No physical SPI/ADC, Linux transport, register,
reference/gain or calibration acceptance is claimed.

Reference: [TI ADS1299 SBAS499C](https://www.ti.com/lit/ds/symlink/ads1299.pdf),
conversion data/status format and nominal-voltage equation. The
[machine inventory](../../../evidence/coverage/ads1299-coverage.json) distinguishes the complete independent
decoder/common host adapter from remaining physical transport work.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · App-supplied data · Core · ads1299Device

`health-codec/local/ads1299` · [Type declarations](../../../dist/local/ads1299.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `ads1299Device('eeg', options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `start`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof ads1299Device>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof ads1299Device>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof ads1299Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
