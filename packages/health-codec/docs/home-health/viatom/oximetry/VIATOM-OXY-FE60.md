# Wellue/Viatom classic FE60 transport

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Model and radio selection](#model-and-radio-selection)
- [Few-line common setup](#few-line-common-setup)
- [Typed outputs and native access](#typed-outputs-and-native-access)
- [Files, lifecycle and worker composition](#files-lifecycle-and-worker-composition)
- [Evidence and validation](#evidence-and-validation)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxy-fe60` provides `viatomFe60Device` and `createViatomFe60` for an **explicitly selected classic AA/55 session** on FE60. It shares the canonical Oxy client, identity checks, decoder, native file engine and common projections. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/oxy-fe60/README.md), [classic payloads and files](../VIATOM.md), [model table and raw PPG](VIATOM-OXY-MODELS.md), [vendor queue](../VIATOM-SUPPORT.md).

Group 12 remains in progress. This is a source-selected protocol baseline, not physical acceptance of every shipping firmware bearing these names or exposing this service. Four newer labels on a different A5 dispatcher are excluded below.

## Model and radio selection

Choose profile **`oxy-classic-fe60-sdk139`** and one exact `ViatomOxyModel` from the shared frozen `viatomOxyModelProfiles` table. The table now contains35 selections. Seven added SDK labels are O2RingF203, O2Ring-RE217, OxyU SE225, SHQFlex232, O2 Intg233, MT PO2242 and MT PO4243. Their standard14839 route uses the separate `oxy-classic-models-sdk139` profile. SDK IDs describe the caller's selection; they are not inferred device-reported identity values.

| Purpose | Exact UUID |
| --- | --- |
| Service | `0000fe60-0000-1000-8000-00805f9b34fb` |
| Command/write | `0000fe61-0000-1000-8000-00805f9b34fb` |
| Response/notify | `0000fe62-0000-1000-8000-00805f9b34fb` |

The manufacturer SDK's common Oxy dispatcher independently chooses the FE60 manager for transport type1 in both manager-construction paths. Its protocol switch defaults false in a fresh session, choosing classic requests. The ordinary14839 manager has a separate UUID2-to-protocol assignment; the FE60 manager does not take that branch. Radio selection and wire-family selection are therefore separate decisions. This entry explicitly binds the fresh classic contract; it does not reproduce stale mutable SDK state or guess a device's protocol from a name/UUID. Missing services and identity mismatches fail closed. There is no fallback to 14839, E8FB, NUS or A5.

The public SDK registry maps the 35 selected classic labels to common dispatcher `doah.doab`. **O2Ring SF219, O2MP220, O2Ring SP221 and O2Ring SC226** instead use `doab.dof`; they are not accepted classic aliases. Their selected [OxyII demand/file contracts](VIATOM-OXY2-MODELS.md) are now implemented separately. Their selected plaintext automatic feeds are also implemented separately; the declared key-reply encrypted automatic workflow is also implemented separately. Other independently established FE60/A5/stored-body contracts remain audit work.

## Few-line common setup

```js
import { createHealthApi } from 'health-codec/api';
import { viatomFe60Device } from 'health-codec/local/viatom/oxy-fe60';

const ring = createHealthApi({
  ring: viatomFe60Device(
    { ppg: 'raw-optical', heartRate: true, profile: true },
    {
      profile: 'oxy-classic-fe60-sdk139',
      model: 'OxyU SE',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfo: knownStableIdentity,
      source: {
        targetUserId: 'owner',
        connectionId: 'optical-session',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const result = await ring.getPpg();
  if (result.status === 'ok' && result.data.ppg.kind === 'samples')
    await consume(
      result.data.ppg.infrared,
      result.data.ppg.red,
      result.raw,
    );
  const native = ring.api.connection();
  await inspect(await native.listFiles(), native.metadata());
} finally {
  await ring.disconnect();
}
```

Definitions are inert. `start({})` opens one granted browser/Capacitor-compatible structural device and sends only INFO14 hex before any data/file operation. Supply exactly one `device` or host-owned `openLink(signal,fail)`; a host provider must select and own the complete FE60 classic session itself. Host metadata's radio/GATT values describe this selected contract, not independently verified radio negotiation. Browser/plugin objects are not assumed transferable to workers. Imports never open a chooser, scan, authenticate, change clocks, enable feeds or install a backend.

`knownStableIdentity` requires own `SN`, `SoftwareVer`, `HardwareVer`, with optional `BranchCode` and native `Model`. Values are nonempty strings up to 256 characters or finite numbers. Exact native scalar types must match on setup, `getInfo()` and the INFO refresh in `listFiles()`. Dynamic battery, time and file-list fields are excluded from pins. Unknown pin keys reject before I/O. Full INFO JSON additions and raw payload remain available. Pins establish session consistency, not cryptographic attestation or proof of a marketing label. The definition snapshots pins, source, options and mapping. Family is fixed `oxy`; serial comes from this one identity object. `family`, `expectedSerial`, `hid` and `fileAccess` are not facade options.

## Typed outputs and native access

Only selected common getters appear in hints. `model:'OxyU SE'` retains native/common metadata `model:'OxyU SE'`, `sdkModelId:225`, `radio:'fe60'`, `sdkTransportType:1` and `profile:'oxy-classic-fe60-sdk139'`. For O2RingF the ID is 203. Native `.api.connection()` is `ViatomFe60Connection<M>`, extending the canonical classic connection without another decoding pipeline.

| Selection / method | Expected output and native contract |
| --- | --- |
| `oxygenSaturation:true` / `getOxygenSaturation()` | Common `%` `Uint8Array` and independent invalid mask; complete correlated native parameter reading/frames in `raw` |
| `heartRate:true` / `getHeartRate()` | Common `bpm` `Uint16Array` with invalid mask and original pulse words; separate17 hex parameter demand |
| `ppg:'raw-optical'` / `getPpg()` | `data.ppg:ViatomRawPpg`, discriminated samples or opaque acknowledgement; full `ViatomRawPpgReading` in `raw`; one1C/payload00 demand |
| `ppg:true` / `getPpg()` | Classic1B display-waveform chunks, requiring `waveform:true`; native 17/1B snapshots remain distinct |
| `activity:true`, `events:true` | Canonical native activity/status and sensor events; full native reading retained |
| `profile:true` / `getProfile()` | Cached typed selected model/radio/INFO metadata without advancing acquisition |
| `.api.connection()` | `ready`, `closed`, `read`, `getRawPpg`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `metadata`, `stats`, `close`; expected I/O inherited from canonical classic types/JSDoc |

Raw samples retain LE32 infrared/red words in `Uint32Array`, zero-copy `Int32Array` SDK interpretations and unsigned motion bytes in `Uint8Array`, with exact native payload/frame. A sample body requires exact `2+9*count` bytes. Successful0..10-byte bodies remain `kind:'acknowledgement'` with raw bytes and no invented samples or enable-state interpretation. Nominal 150 Hz comes from manufacturer documentation; cadence, acquisition time and continuity are not established. Motion is not calibrated XYZ. No wavelength/calibration, filtering, HRV/SpO2 derivation or clinical interpretation is inferred. See the [complete optical field/clock/bound contract](VIATOM-OXY-MODELS.md#raw-optical-ppg-demand-path).

`ViatomRawPpgReading` contains `source`, `data`, `frame`, `receivedTimeMs`, `index`, `startIndex`, `clock`, `clockBasis:'host-receipt'`. `index` counts delivered acquisitions; `startIndex` counts delivered optical rows only. Short replies advance acquisition count but no rows. Successive common/native getters acquire successive observations through **one exclusive cursor**; concurrent operations report `busy`. Use one full raw reading when channels must be correlated. No background drain, replay, polling timer or sensor auto-enable is added; generic streams remain demand-driven.

## Files, lifecycle and worker composition

`listFiles()` rechecks INFO pins and preserves native file names/order. `readFile(name,{signal,onChunk,...bounds})` reuses classic03 START /04 increasing blocks /05 END, awaited observers, original complete bytes, bounded allocation/callbacks and acknowledged cleanup. `openViatomRecording(bytes,{family:'oxy'})` from the aggregate entry reads the existing selected40-byte-header/five-byte-record finalized format. Its source words, invalid flags, original header/trailer/reserved bytes and sample-index clocks remain visible. Other stored bodies are not inferred from model selection. CRC/END success is not a whole-record checksum or loss-continuity guarantee.

The shared selected-GATT helper writes at most 20 bytes per chunk and caps notifications at 65536 bytes. Canonical defaults are 5s per operation, 2s close, 8192-byte payload capacity and 20 ms inter-write pause. Maxima are 300s/30s/65535 bytes/1000 ms; pause0 is caller-selectable. File defaults are 4 MiB/8192 chunks/120s; maxima64 MiB/65536 chunks/3600s. Exact input/body validation precedes channel allocation; raw optical defaults allow910 rows, with 7281 at the maximum payload bound.

One shared lease protects both granted devices and injected host links across classic/other Viatom entries. Existing cancellation, deadlines, late-open fencing, fault closure and bounded cleanup remain authoritative. No speculative reconnect/auth/clock/config/measurement/reset/control writes are added. Applications can return this same device definition from their existing lazy worker/demo HTTP host factory; acquisition/decoding runs in the chosen worker with canonical typed wire transport. No optional BLE plugin/native SDK is bundled or downloaded by this entry. Host authorization controls target-user and device access.

## Evidence and validation

Source facts are pinned in `viatom-coverage.json#sourcePins.oxyFe60`: manufacturer LepuDemo commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`, bundled SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Static inspection traced registry/constants, both common manager paths, FE60 UUID definitions and the fresh classic protocol switch. SDK classes were never executed, installed or redistributed; no key/signing material was read.

Nine new focused tests cover35 exact model/GATT selections, no service fallback, full raw words/common/native metadata, canonical native files/END, stable pins, invalid choices, shared ownership, deadlines and abort.89 affected classic/model/raw/file/auth/HID regressions and one new authenticated separate-worker HTTP test plus three worker regressions pass. Strict consumers check literal model/ID/radio metadata, expected native data and absent unselected/family-specific methods. These are synthetic protocol/lifecycle checks. Physical/current-firmware/mobile-driver and sustained recovery acceptance stays priority 1, last.

The shared model table now contains all 35 pinned common-dispatcher selections. The [final12-label expansion](VIATOM-OXY-MODEL-COVERAGE.md) verifies each added label through this explicit classic FE60 facade as a selected synthetic contract; it does not infer that every named shipping firmware exposes FE60.
