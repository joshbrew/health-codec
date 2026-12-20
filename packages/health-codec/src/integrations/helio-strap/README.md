# Amazfit Helio Strap

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../HELIO-STRAP.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Amazfit Helio Strap standard HR broadcast**

Standard HRS workflow implemented. Actual broadcast/firmware acceptance pending. Private history/raw PPG unresolved.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { helioStrapDevice } from "health-codec/local/helio-strap"
~~~

<!-- end overview -->

Integration ID:`helio-strap`. [Setup and data guide](../../../HELIO-STRAP.md). [Machine-readable routes](integration.json).

`health-codec/local/helio-strap` exports `helioStrapDevice`:the familiar setup/getHeartRate/stream/disconnect workflow over the canonical standard Bluetooth decoder. The host confirms Heart Rate Push and selects the actual device. Browser and injected Capacitor transports share the same implementation.

Native bpm,optional RR/contact/energy and host receipt time survive. This is not raw PPG,private pairing/history,a Zepp watch app,Helio Ring support or a physical compatibility claim. [Primary source observations](source.json).

<!-- generated driver guide -->

## Amazfit Helio Strap:standard heart-rate broadcast

Zepp/Amazfit/Helio step1/3 adds a dedicated `helioStrapDevice` over the existing standard Heart Rate Measurement decoder and common callback lifecycle. The [official support page](https://support.amazfit.com/us/amazfit_helio_strap/docs/ZRrmdW46GoiwizxBLUacJ6XQn4d) documents standard Bluetooth broadcast;it also says actual receiver/model compatibility needs testing. No Helio capture or physical acceptance is claimed here.

## Minimal workflow

```js
import { createHealthApi } from 'health-codec/api';
import { helioStrapDevice } from 'health-codec/local/helio-strap';

const strap = createHealthApi({ strap: helioStrapDevice() }).device(
  'strap',
);
// Enable Zepp > Device > Amazfit Helio Strap > Health Monitoring > Heart Rate Push.
// Call start from the browser's device-selection user gesture.
await strap.start({
  targetUserId,
  connectionId,
  heartRatePushEnabled: true,
});

try {
  for await (const result of strap.stream('heartRate')) {
    if (result.status === 'ok') await save(result.raw);
  }
} finally {
  await strap.disconnect();
}
```

The host owns participant authorization,persistence and the connection ID. Without explicit broadcast confirmation,`setup()` returns an action-required Bluetooth instruction before any chooser/radio call;`start()` exposes that action through `HealthStartError`. Confirmation is a host assertion of the setting,not a firmware or model check. The user then selects the actual device. No brand-name prefix or package ID is guessed,and another device can advertise the same standard service.

For one reading,use `getHeartRate()`. For native lifecycle access,use `.api.connection()`;buffer/flow information is available through `.api.bufferStats()`. Setup accepts an already-authorized structural `device`,or a supplied `bluetooth` boundary. The canonical chooser requests the Heart Rate service;GATT service/measurement discovery fails explicitly when absent. There is no fallback private pairing or vendor command.

## Browser and optional native transport

For Capacitor,initialize the existing shared facade explicitly and supply it in the same setup:

```js
import { createCapacitorBluetooth } from 'health-codec/local/capacitor';

const bluetooth = createCapacitorBluetooth(hostBleClient);
await bluetooth.initialize();
await strap.start({
  targetUserId,
  connectionId,
  heartRatePushEnabled: true,
  bluetooth,
});
// Consume and disconnect the strap;close the facade when the host is finished with it.
```

The host installs/supplies its native BleClient. The core/profile imports no Capacitor runtime or vendor SDK and does not initialize permissions by itself. Browser pairing needs a supported secure-context main thread and user gesture. Workers can process forwarded data;the browser-worker proof uses an injected synthetic structural GATT seam,not browser radio access inside a worker. Native mobile radio/permission/model acceptance remains separate from those tests.

## Canonical data and limits

`getHeartRate()` returns the unchanged supported decoder object as both `data.heartRate` and `raw`. It is the canonical decoded `HeartRateReading`,not a retained raw Bluetooth packet or every field in Zepp's app.

| Field | Meaning |
| --- | --- |
| `hr:number` | Native8-bit or16-bit BPM,without physiological clipping |
| `rrIntervalsMs:Float64Array` | Ordered RR values only when present;converted from the standard1/1024-second units. Empty when absent |
| `sensorContact` | detected,not-detected or not-supported from the packet flags |
| `energyExpendedKj?:number` | Optional accumulated kilojoules,only when supplied |
| `timestamp:number` | Host Unix-ms receipt time;the standard packet carries no acquisition/beat timestamp |
| `source` | Explicit target user/connection plus selected device ID and actual transport label |

The broadcast documentation does not guarantee Helio supplies RR,energy or contact. Synthetic optional-field vectors verify the shared parser,not the strap's field availability. BPM is not raw PPG,RR is not automatically an HRV statistic,and no beat timeline or recovery/BioCharge score is synthesized. The [Bluetooth SIG service](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html) is the wire reference;the vendor support text is not a captured GATT dump.

The source reuses one decoder and one owned callback ring. It adds no per-sample transform,worker,cloud poller or history cache. The underlying ring has both count and byte limits;pass `maxBufferedReadings`/`maxBufferedBytes` to the factory. Passive notifications cannot be paused:overflow fails visibly and closes the owned link instead of accumulating history. Returning from a reader releases consumer ownership;disconnect releases the radio. Shutdown is bounded,stale events are detached,and an existing GATT owner is not taken over. Native facade deadlines/queue/notification limits remain in force.

Use an authenticated server registry to pin the host's device/source/setup/resource. Never accept a serialized radio object or arbitrary target user from remote callers. The focused worker-HTTP proof rejects unauthenticated access and preserves the host-pinned participant. Hardware access stays in its actual host;no server backend is imported by the profile.

## Exact coverage and next work

This is the original Helio Strap's standard broadcast workflow. It does not implement private history/pairing,raw PPG,full Zepp cloud/BioCharge,sleep,SpO₂,device controls,Helio Ring radio access or inferred Strap Pro equivalence. Standard HRS body-location/control-point and unrelated battery/device-information reads are not exposed by this measurement-only handle. Physical/firmware/receiver and mobile-platform acceptance stays priority1,last.

The existing optional Zepp watch/App Service and Google Drive archive remain separate. The strap/ring are not assumed to run that watch app or emit its snapshots. Zepp's [partner onboarding](https://devopen.zepp.com/docs/getting-started/partner-onboarding) requires enterprise/application/data permission approval;health-summary push and FIT ping-pull are different delivery models. This increment does not invent cloud polling or replace the requested Google bypass.

Eight new checks plus47 affected checks pass,covering the common handle,all shared decoder flags,cleanup,cancellation,overflow,typed setup/output and injected Capacitor use. Real browser-worker,authenticated worker-HTTP and offline core-only proofs exercise synthetic standard-service data. The selected17,660-byte graph contains only the profile,common API and canonical local heart-rate modules;no other profile or SDK/backend is forced. See [the step1 audit](../../../zepp-depth-step1-audit.json) for recorded evidence. Step2 reviews the existing watch/Google path and its common workflow;step3 closes model/modularity/access gaps. No simulator is reopened for this increment.
