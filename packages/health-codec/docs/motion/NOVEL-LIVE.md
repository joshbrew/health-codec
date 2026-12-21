# Novel live access: audited routes and embd analog recipe

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Source and model decisions](#source-and-model-decisions)
- [Ready server recipe](#ready-server-recipe)
- [Data,types and processing provenance](#datatypes-and-processing-provenance)
- [Resource/lifecycle and validation](#resourcelifecycle-and-validation)

</details>
<!-- end guide navigation -->

The selected source/composition review is complete, 3/3. Overall Novel live
access remains **partial / contract-gated**: **zero direct Novel digital
protocols** are implemented. The existing [recorded ASCII adapters](NOVEL.md)
remain separate. [Machine-readable audit](../../evidence/audits/novel-live-audit.json).

A tested application recipe connects one loadsol embd analog zone to an
explicitly selected Phidget VoltageInput, using the existing canonical
`phidgetDevice`. This adds no new library factory, wire format, SDK dependency,
packet decoder or driver. The full native ADC API remains on `.api`.

## Source and model decisions

| Route | Established context | Implementation / gate |
| --- | --- | --- |
| pedar/plidar Wi-Fi | Current manufacturer Studio workflow distinguishes preview from stored raw/configuration data | Complete discovery, authentication, control/stream framing, clock/configuration binding still required |
| pedar-x Bluetooth/COM and fibre-optic/USB | Manufacturer support/driver pages describe transport setup | No inference of BLE from Bluetooth/COM; need exact framing, commands, status, ownership and cleanup |
| loadsol standard / Pro Bluetooth and onboard memory | Manufacturer separates electronics and acquisition/storage workflows | Need per-model services/characteristics or SDK definitions, sequence, clocks, loss, download and completion |
| Pro IMU | Manufacturer support documents an unlock/configuration change, including frames-per-packet11 | Not a byte-layout specification; no IMU packet decoder inferred |
| loadapp network / real-time output | Product mentions remote/network collection; support labels a paid output option | The output link resolves to embd analog, not a documented TCP/UDP/WebSocket API; digital network contract remains unestablished |
| loadsol embd analog | Manufacturer publishes0..2.5V output, up to 3zones and 200 Hz capability | Existing ADC adapter plus explicit host calibration; hardware/wiring/calibration/timing acceptance pending |
| Current files, geometry and logs | Studio exports/raw/configuration workflows differ from older ASCII | Existing recorded profiles do not establish PLIDAR/PDO/SOL/COL/new ASCII compatibility |

The reviewed [manufacturer output page](https://novel.de/software/loadapp/signaloutput/)
describes analog output, not an SDK ABI. Its resolution/range statements do not
provide a complete device calibration/control contract. The recipe therefore
requires a host-confirmed voltage-to-force calibration; it supplies no automatic
physical defaults. Wiring, power, zero/start/stop and any digital control lines
remain hardware/application-owned.

[Loadsol support](https://novel.de/support/loadsol-loadpad-support/),
[pedar support](https://novel.de/support/pedar-support/) and
[current products](https://novel.de/products/loadsol/) establish workflow/model
boundaries. Public workflow pages do not establish complete digital interfaces.
The original [UASensorLab repository](https://github.com/UASensorLab/LoadSol/tree/e55ba5af4616f7504df14c63ea4a4f58544321a8)
contains a text-to-CSV converter, not a live acquisition SDK. It was inspected,
not executed/copied; no vendor/research code, manual or recording is packaged.

## Ready server recipe

The packaged Node example `examples/loadsol-embd-devices.mjs` exports the normal
`createDevices(context)` factory for the canonical server. It registers one
handle, `embd`, with `getForce/getActivity/getProfile` and full native ADC access.
For multiple feet/zones, use separate explicitly addressed registrations; no
automatic discovery, side/zone assignment or cross-device clock alignment occurs.

Configure these host variables before loading that example:

| Variable | Meaning |
| --- | --- |
| HEALTH_CODEC_EMBD_DAQ_URI | Host-authorized Phidget Network Server URI |
| HEALTH_CODEC_EMBD_DAQ_SERIAL | Exact ADC serial |
| HEALTH_CODEC_EMBD_DAQ_HUB_PORT | Exact hub port |
| HEALTH_CODEC_EMBD_DAQ_CHANNEL | Exact input channel |
| HEALTH_CODEC_EMBD_DAQ_INTERVAL_MS | Explicit ADC interval, supported/read back by the selected hardware |
| HEALTH_CODEC_EMBD_ZERO_VOLTS | Confirmed voltage zero for the installed measurement chain |
| HEALTH_CODEC_EMBD_NEWTONS_PER_VOLT | Confirmed positive force-per-volt scale |

The environment recipe addresses a non-hub-port-device VoltageInput. Use an
explicit host address object for other supported addressing. It forces native voltage
events (`sensorType:0`) and zero change threshold, then checks readback through
the existing adapter. ADC callback interval is not asserted to be Novel's
hardware sample clock or a guaranteed200 Hz end-to-end throughput.

Install the audited network-only SDK in the host application only when using
this recipe: `npm install --save-exact phidget22-net@3.26.1`.
Health-codec does not install it. The loader runs only on explicit device setup;
import/registration remains inert. USB users need their own deliberately
selected host stack; this recipe does not import the full USB SDK.

For direct embedding, the same example accepts a second, host-only argument:

```js
const { createDevices } = await import('./loadsol-embd-devices.mjs');
const devices = createDevices(context, {
  address: authorizedAdcAddress,
  connection: { kind: 'network', uri: authorizedPhidgetUri },
  dataIntervalMs: confirmedAdcInterval,
  calibration: confirmedVoltageCalibration, // {zero:volts,scale:newtonsPerVolt}
  sdk: () => import('phidget22-net'),
});
```

Application values above are explicit host inputs. No Novel sensor identity,
geometry, calibration or clinical interpretation is inferred from the ADC address.
The SDK's real metadata remains visible, including the ADC manufacturer/model.

Client code uses the existing server interface:

```js
const client = await connectHealthServer(serverUrl, { token });

const embd = await client.start('embd', {});

try {
  for await (const r of embd.stream('force')) {
    if (r.status === 'ok') await consume(r.data.force, r.raw);
  }
} finally {
  await embd.disconnect();
  await client.close();
}
```

Server code remains the normal [server API](../../../health-codec-node/README.md).
No alternate HTTP/socket protocol is introduced. Path, ADC address, source,
calibration and interval stay host-owned; client setup cannot replace them.
Native tools are not automatically granted remote commands. The proof denies
an ungranted `zero` command; the recipe does not zero or control the Novel sensor.

## Data,types and processing provenance

The canonical public API remains
`health-codec/local/phidgets` → `phidgetDevice('VoltageInput',mapping,options)`.
Its typed `PhidgetOptions`, `PhidgetScalarSignal`, `PhidgetBatch` and concrete
native SDK channel types document expected I/O and full available methods.
The example merely chooses existing bindings; there is no parallel native alias.

`getForce()` returns `data.force` plus original `raw:PhidgetBatch`:

- `values:Float64Array` is explicitly `(nativeVolts-zero)*scale`, unitN.
- `nativeValues` retains volts; `sourceIndexes` links each value to its native event.
- `raw.events` keeps native event names, arguments, sequence and receipt times.
- `finite` marks numerical finiteness only. Negative/out-of-range volts and force
  excursions remain unclipped; this is not a physiological or calibration-validity flag.
- `receivedTimeMs` retains host receipt times. `clock.kind:'unspecified'` does
  not invent Novel device timestamps or synchronize multiple zones/feet.
- Signed zero, NaN and infinities remain available. There is no ADC-resolution
  rounding, force thresholding, body-weight adjustment or net-force/COP synthesis.

The tests use an illustrative0V/2000N-per-V calibration supplied explicitly by
the synthetic host. That is test input, not a validated default for hardware.
Native configuration changes during managed acquisition remain fenced by the
existing Phidget adapter; do not replace its callbacks or selection while using
common readers. Separate getter calls consume successive native batches.

## Resource/lifecycle and validation

The recipe reuses the existing constant-time event ring. Defaults 64 events and
32 events per batch; host overrides remain subject to the adapter's hard bounds
(4096queued, 256per batch). Overflow closes visibly instead of silently dropping
data. Native SDK/network buffering outside that ring remains backend-owned.
No per-sample worker, new sample history, background cloud polling or implicit
download is added. The canonical server can host the entire SDK path in its
acquisition worker; browser clients need no Phidget SDK.

The owned channel/transport cleanup is awaited and reported. Existing lifecycle
logic closes immediately and again after pending opens settle; tests assert
acknowledged final state rather than a single SDK close invocation. Host-owned
Network Server processes are not terminated by the adapter. Hardware/platform,
rate/clock/calibration and sustained acceptance remain priority 1, last.

Validation:5 new recipe tests plus 53related existing tests (52core Phidget/Novel,
1recorded worker HTTP). Actual browser/module-worker HTTP proof checks host
choices, raw volts, nonfinites, range excursions, receipt times, command denial and
cleanup using a **synthetic SDK**. Isolated offline core+Node installation
contains no optional SDK/backends or workspace links. Strict public type
consumers pass. No physical sensor/ADC or vendor radio protocol was exercised.

Direct Bluetooth/Wi-Fi/USB SDKs, loadapp digital network acquisition, current
binary/export formats, IMU schemas and digital sensor controls remain named
contract gates. Priority 8 next:Moticon direct-device source audit.
