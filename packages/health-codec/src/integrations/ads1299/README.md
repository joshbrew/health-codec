# TI ADS1299 raw conversion frames

<!-- generated overview -->

[Driver directory](../README.md#bluetooth-and-sensor-boards) · [Guide](../../../ADS1299.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Host SPI/GPIO frames → signed ADC decoder/common handle**

Frame/bulk decoding implemented. Host supplies acquisition and transport.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { ads1299Device } from "health-codec/local/ads1299"
~~~

<!-- end overview -->

[integration.json](integration.json) records the independent conversion decoder and common host-source adapter. [Exact format,types,timing and access boundary](../../../ADS1299.md).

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
repair the transformed values from the [PiEEG native SDK](../../../PIEEG.md) or rounded
server JSON. The separately audited PiEEG-server protocol is not implemented by
this decoder or silently treated as raw ADC access.

Thirteen focused checks pass against24 independent Python-generated byte/voltage
fixtures: signed rails/one-LSB values, all chip sizes, status masks, per-channel
gain, bulk order, buffer ownership, wire round trips and common source cleanup.
Strict consumer types pass. No physical SPI/ADC, Linux transport, register,
reference/gain or calibration acceptance is claimed.

Reference: [TI ADS1299 SBAS499C](https://www.ti.com/lit/ds/symlink/ads1299.pdf),
conversion data/status format and nominal-voltage equation. The
[machine inventory](../../../ads1299-coverage.json) distinguishes the complete independent
decoder/common host adapter from remaining physical transport work.
