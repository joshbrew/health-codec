# Additional PC300-family BLE model selections

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)
<!-- end guide navigation -->

<img src="../../../../assets/icons/viatom.svg" width="24" height="24" alt="Connected multiparameter monitor"> Group15 increment: **PC-200-BLE,CMI_PC303,PC-200,QC-200 and DUAL-SPP** join the four existing PC300/GM300 selections. These are explicit SDK1.3.9 BLE branches,not inferred marketing aliases or proof of actual sensor availability. They reuse the complete [PC300 native data/control API](VIATOM-PC300.md),without a second decoder/backend or new package dependency.

| Exact selection | SDK constant | ID | Source registry/manager |
| --- | --- | --- | --- |
| `PC-200-BLE` | `MODEL_PC200_BLE` | 104 | `doab.dofc` / `doab.dofb` BLE |
| `CMI_PC303` | `MODEL_CMI_PC303` | 122 | Same |
| `PC-200` | `MODEL_PC200` | 186 | Same |
| `QC-200` | `MODEL_QC200` | 187 | Same |
| `DUAL-SPP` | `MODEL_DUAL_SPP` | 191 | Same; **BLE route only** |

The source registry and all 11 public `pc300*` helper admission tables agree on exactly nine IDs:55, 94,104,111,122,128,186,187,191. The manager selects FFF0 service/FFF2 command/FFF1 notification with suffix`-0000-1000-8000-00805f9b34fb`. The handler uses the same sensor/control payload parsers and finite request formats for those selections. `DUAL-SPP` is a source Bluetooth name; this implementation does not add Classic SPP, RFCOMM, serial-port emulation or another transport based on that name.

## Compact use and specific hints

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPc300Device } from 'health-codec/local/viatom/pc300';

const monitor = createHealthApi({
  monitor: viatomPc300Device(
    { ecg: true, oxygenSaturation: true, profile: true },
    {
      profile: 'pc300-sdk139',
      model: 'QC-200',
      infoEdition: 'ff04',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      expectedIdentityPayload: knownNativeNameBody,
      expectedNativeIdPayload: knownNativeIdBody,
      expectedInfoPayload: knownInfoBody,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
    },
  ),
}).device('monitor');
await monitor.start({}); // Three pinned identity/INFO reads;no acquisition/settings.
const profile = await monitor.getProfile();
if (profile.status === 'ok') {
  const model: 'QC-200' = profile.data.profile.model;
  const sdkId: 187 = profile.data.profile.sdkModelId;
}
await monitor.api.connection().startEcg(); // Deliberate supported native control.
const next = await monitor.getEcg();
if (next.status === 'ok') save(next.data.ecg.values, next.raw);
await monitor.api.connection().stopEcg();
await monitor.disconnect();
```

The one canonical `pc300/profiles.ts` table supplies selection names, IDs and GATT profiles. Types derive `ViatomPc300Model` and `ViatomPc300SdkModelId<Model>` from that table; the literal selected model/ID survives `createViatomPc300(...).metadata()`, native `getInfo()`, common `getProfile()` and `.api.connection()`. Existing selected common/native sensor methods and complete I/O remain available, while unselected getters/unsupported native writers stay absent. Broad dynamically selected model unions remain unions. No spelling/compatibility aliases such as `PC200` or `CMI-PC303` are accepted.

## Native data,workflow and limits

The [main family guide](VIATOM-PC300.md) is authoritative for exact request/payload layouts, SDK projections, typed variants, raw bytes, unknown units/clocks and lifecycle bounds. In particular:

- Setup pins complete FF01 native name, FF10 native ID and explicitly chosen FF02/FF04 INFO bodies. No probe/fallback, advertised-name substitution or claim that native FF10 equals the SDK model number. Caller must supply the selected device's known bodies.
- All 25 ECG source words, 8/12-bit/centered counts and SDK float32 mV; BP result/error/progress; oxygen/pulse/PI/variable PPG; binary/BCD glucose; temperature; native analytes/status/config/opaque reports retain the same complete source data.
- Native read-only mode/type/status queries and deliberate ECG/BP/mode/digit controls share the existing finite request engine. Existence of a helper entry does not prove that a given physical product has every sensor or accepts every operation. Unsupported hardware responses remain source reports/errors.
- Invalid BCD stays raw/null; unknown BP/analyte units, absent INFO fields, source status quirks and separate ECG/PPG indices remain explicit. No invented clock, time alignment, history, file/destructive writer or clinical validity.
- Common getters and native reads use one count/backing-byte-bounded FIFO. Same fixed framing/CRC, input/frame bounds, ownership, busy/deadline/abort handling and cleanup quarantine. Settings do not happen on setup. Disconnect sends no automatic measurement control and reports no verified physical shutdown.
- Browser/Capacitor structural GATT and host `openLink` reuse the same exact BLE route. The existing [worker/server](../../../api/SERVER.md) can own any selected device and expose the common handles over authenticated HTTP/socket routes; native controls stay with the owner unless a host explicitly exposes a business operation. No new backend, driver, SDK download or per-sample worker is introduced.

## Evidence and validation

Pinned [manufacturer repository](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c) and [public SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256`a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. These five selections are additional public SDK labels outside the original127 README-heading inventory; that original count is not silently changed. `viatom-coverage.json#sourcePins.pc300ModelExpansion` records registry/constants/handler/manager/helper hashes and all source admissions. Existing `#sourcePins.pc300` retains the full payload/control audit. Static javap only; no vendor SDK installation, execution, linking, private resources or redistribution.

5 new focused+50 affected main checks=55 pass; one new five-device acquisition-worker HTTP+two related worker regressions=3. Strict hints explicitly assert all five model/ID literals across native/common paths, unselected getters and unsupported methods. All nine policies/both INFO editions exercise actual granted structural GATT; new selections exercise every primary common sensor, native settings/control requests, source ownership and pin-change fault cleanup. Independent source-table parity checks9 registry IDs, 11 helper gates and five exact names/IDs; existing independent458752 sensor/25-request reference parity is rechecked for the shared payload engine.

Remaining:physical/current-firmware/mobile/driver/sustained recovery acceptance; actual per-model sensor presence/control behavior; unknown unit/calibration/clock/continuity semantics and alternative firmware/Classic SPP routes. The additional PC300-handler group 15 branch is implemented; see the [support audit](../VIATOM-SUPPORT.md) for the current queue. Physical/account acceptance stays priority 1, last.
