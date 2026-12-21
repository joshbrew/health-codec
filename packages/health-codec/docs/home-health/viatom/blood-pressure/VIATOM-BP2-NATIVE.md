# BP2 native connection and common getters

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)
<!-- end guide navigation -->

The selected **`bp2-sdk139-rt`** profile now connects to an already granted BLE/Capacitor device or owned host byte-link. Startup subscribes and verifies INFO E1 only. Read requests happen when called; there is no background polling, automatic time sync, configuration write or measurement control.

```js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2Device } from 'health-codec/local/viatom';

const bp2 = createHealthApi({
  bp2: viatomBp2Device(
    { ecg: true, heartRate: true, bloodPressure: true, profile: true },
    {
      ...reviewedSetup,
      device: selectedDevice,
    },
  ),
}).device('bp2');
await bp2.start();
const { data, raw } = await bp2.getEcg();
const status = await bp2.api.connection().getStatus();
await bp2.disconnect();
```

`reviewedSetup` is host-owned configuration, not a universal firmware template:

```js
const reviewedSetup = {
  profile: 'bp2-sdk139-rt',
  source: {
    targetUserId,
    connectionId,
    deviceId: selectedDevice.id,
    transport: 'ble',
  },
  expectedDeviceId: selectedDevice.id,
  expectedInfo: { serial, branch, firmware, deviceType },
  responseStatus, // exact reviewed successful u8 reply status
  responseCounter: 'echo-request', // or explicit 'preserve' for a device-owned counter
};
```

Serial is 1..18 printable ASCII bytes; branch is exactly 8 printable source bytes; firmware is the four unsigned bytes in displayed order (offsets4, 3, 2, 1); deviceType is u16. Pins are checked at startup and every `getInfo()`. The older source uses a three-component firmware display; this selected modern profile uses four. Marketing names/shared UUIDs are insufficient for selection. Runtime `start()` arguments cannot replace these definition-time pins/source/response settings. Caller-owned arrays/objects are snapshotted.

`responseStatus` is required because the manufacturer SDK permissively dispatches several commands without establishing a universal successful status byte. It is compared exactly for every supported request. Nonmatching status rejects with `ViatomError('device',nativeStatus)`. Encrypted reply routes are not implemented. `responseCounter:'echo-request'` also requires the echoed request byte 4; `'preserve'` retains a device-owned response counter without claiming echo correlation. Both require matching command and one outstanding request. Request counters start0 and roll0..254, matching the audited BP2 encoder. There is no status/counter/layout fallback.

## Methods and results

| Handle | Native operation | Output and scope |
| --- | --- | --- |
| `getEcg()` / `stream('ecg')` | demand08 | Nonempty ECG-type2/3 signed wave only; original32767 marker preserved, optional explicit decimal scale, documented250 Hz |
| `getHeartRate()` | demand08 | Original u16 ECG HR or pulse rate according to parameter branch; `origin:'ecg'|'pulse'`, `validity:'not-specified'`; no fabricated HRV intervals/invalid mask |
| `getBloodPressure()` | demand08 | Type1 native BP result only; raw pressure/systolic/diastolic/mean/result/reserved fields and SDK projections; `pressureUnit:'native'` |
| `getEvents()` | demand08 | Canonical event carrying native parameter type/channel and host receipt clock, with original reading |
| `getProfile()` | cached INFO | Detached verified identity/INFO frame, response policy, calibration and demand mode; no extra device command |
| `.api.connection().read()` | demand08 | Full typed live reading, source identity, index, native frame and host receipt clock, including BP measuring/unknown parameter branches |
| `.api.connection().getStatus()` | demand06 | Exact nine-byte status/battery/native flags plus source/frame/receipt clock |
| `.api.connection().getInfo()` | E1 | Revalidated typed INFO and refreshed cached metadata |
| `.api.connection().getConfig()` | 00 | Exact native frame; configuration payload stays raw until a firmware-specific schema is audited |
| `.api.connection().metadata()` | cached INFO | Native snapshot available while another request is pending and after close once startup succeeded |
| `.api.connection().stats()` | local | Frames, successful live polls, status reads |
| `.api.connection().close()` | local/native close | Idempotent fenced close report |

Only selected common methods appear in type hints. Native methods have typed I/O/JSDoc under the canonical `.api.connection()`. All live common getters share one exclusive cursor; they do not duplicate or retain past data. A BP getter skips measuring/ECG packets; an ECG getter skips BP/empty/unknown packets. Canonical pull bounds unrelated batches and applies backoff only to empty pulls. Concurrent common consumers obey the existing pull lease; native methods additionally reject `busy` while a request is active. Cached native metadata can be inspected independently.

Each returned live/status reading preserves the full source and frame. `clock` is the final notification receipt time, not acquisition UTC. Native durations, calendar bytes, unknown status/flag bits and raw values remain unchanged. No continuity/loss estimate or physiological interpretation is added. [Packet/field guide](VIATOM-BP2.md) details every parameter and marker.

## Transport,limits and cleanup

`viatomBp2Gatt` points to service14839ac4-7d7e-415c-9a42-167340cf2339, write8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3 and notify0734594a-a8e7-4b1a-a6b1-cd5243059a57. Supply exactly one `device` (existing Web Bluetooth or Capacitor-compatible `DeviceHandle`) or `openLink(signal,fail)` returning the existing `CommandGattLink`. The host provider owns permission/selection/native delivery and must report loss through `fail`, honor cancellation and fence native pending work in `close()`. No first-device scan, SDK loading or platform installation runs implicitly.

One shared internal `request-session.ts` now owns A5 transport/lifecycle for BP2 and existing ER1/ER2/ER3/Lepod clients. Family modules retain their own payloads, INFO pins, commands and file policies. ER2's file sequence override remains separate. This replaces the former embedded ECG transport code rather than retaining a parallel implementation.

Requests are serialized and split into at most 20-byte/native-limit writes. Default per-stage timeout5000 ms (1..300000), close timeout2000 ms (1..30000), optional between-write pause0..1000 ms. Default native payload cap8192 (1..65535); BP2 INFO's selected shared binary parser is additionally capped at 8192. Waveform allocation has its own default 4096/hard 32751 sample cap. There is no unbounded notification queue, prefetch worker or periodic timer while idle.

Bad CRC, unexpected commands/counters/status, unsolicited frames, duplicate replies, partial extra data after a completed reply, malformed payloads, identity changes and command timeouts fail closed. A reply cannot be reported successful if a duplicate/extra frame faults the session in the same notification. `close()` cancels pending reads and waits for native work to settle. Normal cleanup releases ownership only after confirmed close/fencing. Timed-out/forced cleanup retains the ownership reservation even if late work later settles; it cannot silently reopen the same uncertain transport. A second borrower never closes the first owner's link. Late providers are closed when they arrive after cancellation. Reentrant close returns the same promise.

Close reports include `forced`, `linkClosed`, `nativeAcquisitionStopped:false`:disconnecting this reader does not stop a watch/cuff measurement. Common cleanup is visible in `.api.lastCloseResult`. Existing browser workers, Node acquisition workers and authenticated HTTP/socket hosting can run the same definition; no new server/backend protocol or dependency is required.

## Coverage and remaining work

Implemented:the selected unencrypted INFO38/demand08/status 06/config00 workflow and common/native handles. INFO retains full raw bytes, hardware, firmware/bootloader tuples, branch, device type, protocol bytes, unmodified device calendar, declared protocol max length, serial and reserved17..19. Reserved bytes are not assigned Oxy project/file meanings. Extra INFO bytes remain in `raw`.

[Selected BP2 stored BP/ECG file listing/transfer/body readers](VIATOM-BP2-RECORDINGS.md) are now implemented. Next:Pro recording-name derivation and remaining Viatom audit. BP2W/LeBP2W, encrypted/TLV INFO branches, unreviewed firmware, payloads and write/measurement/reset/stimulation controls remain outside this profile. Physical model/firmware/mobile acceptance remains priority 1, last.

Validation covers strict public types, focused BP2/ECG/monitor/shared pull checks, selected GATT simulation in a browser module worker, and typed raw/common data through authenticated Node acquisition-worker HTTP and isolated installed archives. Tests are synthetic; they do not establish physical device acceptance. See `viatom-coverage.json` for exact current counts/evidence.

Primary facts:the [manufacturer SDK1.3.9/example](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c) and [older public BP2 implementation](https://github.com/viatomEcho/LepuBle/tree/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a). Modern `doae.doba` INFO fields and BP2 dispatch were inspected as bytecode only; SDK code was not loaded, executed or redistributed. Original implementation, canonical shared primitives, no runtime reuse of old packages.

Native `.listFiles()` now reads the selected F1 count/16-byte slots; `.readFile(name,options)` uses bounded canonical F2/F3/F4 transfer. `close().fileReadClosed` reports null/uncertain/acknowledged END. See [stored API](VIATOM-BP2-RECORDINGS.md) for exact layout/limits, finite factories and compact native acquisition.
