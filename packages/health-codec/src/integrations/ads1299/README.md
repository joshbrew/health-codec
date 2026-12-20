# TI ADS1299 raw conversion frames

<!-- generated overview -->

[Driver directory](../README.md#bluetooth-and-sensor-boards) · [Guide](../../../docs/sensors/ADS1299.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Host SPI/GPIO frames → signed ADC decoder/common handle**

Frame/bulk decoding implemented. Host supplies acquisition and transport.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### App-supplied data · `ads1299Device`

#### Setup

Supply `'eeg'`, `options` when creating the driver. See the [driver guide](../../../docs/sensors/ADS1299.md) for the accepted values. Pass the [connection or input settings](../../../docs/sensors/ADS1299.md) as `setup`.

`options` uses `Ads1299DeviceOptions { channels }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ads1299Device } from 'health-codec/local/ads1299';

const sensor = ads1299Device('eeg', options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data.eeg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `ads1299Device` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `sampleCount`, `capture`, `layout`, `counts` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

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

Channel count is explicit; transaction sizes are15,21 and27 bytes. The status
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

`adc.decodeBatch(transactions)` accepts up to256 whole conversions from the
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
configurable up to256; common buffers independently default to four batches/
1MiB. Overflow or malformed data closes the owner without returning a partial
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
