# Open-LIFU read-only serial access

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Browser setup and common getters](#browser-setup-and-common-getters)
- [Native queries and callbacks](#native-queries-and-callbacks)
- [Selected read surface](#selected-read-surface)
- [Correlation, limits and lifetime](#correlation-limits-and-lifetime)
- [Workers and optional gateway](#workers-and-optional-gateway)
- [Evidence and next work](#evidence-and-next-work)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/serial.svg" width="28" height="28" alt="Serial protocol">

**Priority 9 / ultrasound / Open-LIFU: selected baseline 3/3 complete.** Native queries, common getters, awaited callbacks, browser-worker and optional authenticated HTTP composition are implemented. [Packet layouts](OPENLIFU.md) · [owned folder](../../src/integrations/openlifu/README.md) · [source pins](../../src/integrations/openlifu/source.json) · [receipt](../../evidence/audits/openlifu-step2-audit.json).

## Browser setup and common getters

Install only `health-codec`. Select a console from a user gesture on HTTPS/localhost:

```js
import { createHealthApi } from 'health-codec/api';
import {
  openLifuDevice,
  openLifuSerialConfig,
} from 'health-codec/local/openlifu';
import { openSerialBytePort } from 'health-codec/local/serial-port';

// In a click handler: explicit browser permission workflow.
const port = await navigator.serial.requestPort({
  filters: [
    {
      usbVendorId: openLifuSerialConfig.usbVendorId,
      usbProductId: openLifuSerialConfig.consoleProductId,
    },
  ],
});
const source = {
  targetUserId: 'operator',
  connectionId: 'console-session',
  deviceId: 'configured-console',
  transport: 'serial',
};
const api = createHealthApi({
  console: openLifuDevice(
    {
      component: 'console',
      source,
      openPort: (signal) =>
        openSerialBytePort(port, { baudRate: 921600, signal }),
    },
    { temperature: 'primary', profile: 'version' },
  ),
});

const device = await api.device('console').start({});
const reading = await device.getTemperature();
if (reading.status === 'ok') {
  console.log(
    reading.data.temperature.value,
    reading.data.temperature.unit,
  );
  console.log(reading.raw.request.raw, reading.raw.observation.packet.raw);
}
const native = await device.api.connection().query('voltageMonitor');
console.log(native.observation.channels); // Eight ADC/voltage channels and float bits.
await device.disconnect();
```

Setup opens the port but sends no bytes. Each getter or common stream pull sends one read request; consumer pauses add no polling, prefetch or heartbeat. `temperature` maps `primary`/`secondary` for consoles or `core`/`ambient` for transmitters. These are hardware temperatures, not body/patient measurements. `profile` selects `version` or `hardwareId`. Only mapped getters are advertised by the definition. Cross-component temperature mappings fail type/runtime checks.

The host pins component, source, opener and mapping at construction; setup accepts `{}` only. Getter arguments cannot retarget a port, module or query. All other reviewed reads remain on the native session. Imaging, acoustic waveforms, PPG and patient measurements are not inferred from device status.

## Native queries and callbacks

```js
import { connectOpenLifu } from 'health-codec/local/openlifu';

const tx = await connectOpenLifu({
  component: 'transmitter',
  source,
  openPort: (signal) =>
    openSerialBytePort(transmitterPort, { baudRate: 921600, signal }),
  onPacket: async (reading, { disposition, request }) => {
    await savePacket(reading, disposition, request);
  },
});
const trigger = await tx.query('trigger');
console.log(trigger.observation.native.TriggerFrequencyHz);
const module = await tx.query('ambientTemperature', { module: 2 });
const preset = await tx.query('preset', { index: 3 });
console.log(module.observation.sensor, preset.observation.settingsCrc);
await tx.close();
```

Here `transmitterPort` is already authorized and `savePacket` is your callback. Literal components retain specific query names, arguments and output hints. Successful replies contain `request`, `observation`, `source`, `component`, `receivedTimeMs` and `receivedPacketIndex`. The observation contains the full native response packet. Receipt time belongs to the host chunk completing a packet; the index is a host delivery count. Neither is an acquisition clock. Raw units, bit patterns, reserved fields and unknown extensions remain intact.

`read()` pulls a native packet without sending a request. `onPacket` runs for every packet pulled by read/query, with disposition `passive`, `response` or `unmatched`, and is awaited before consuming another. It adds no idle reader. Treat its readonly views as readonly or copy before transforming. Concurrent/reentrant operations reject `busy`; there is no pending-query queue. A callback must not wait for another operation on its own session. Observer failure throws code `observer`, preserving native response bytes and the original error as `cause`.

## Selected read surface

All requests have empty payloads and exactly 12 wire bytes. Module is a native address byte (0–255), not an inferred I2C identity, and defaults to 0; there is no automatic sweep. Preset index (0–255) is required. Fan defaults to 0 and permits only 0/1. Other calls accept no options.

| Component | Query | Type / command hex | Arguments | Output kind |
| --- | --- | --- | --- | --- |
| Both | `version` | E2 / 02 | `{module?}` | `version` |
| Both | `hardwareId` | E2 / 05 | `{module?}` | `hardware-id` |
| Transmitter | `coreTemperature` | EA / 06 | `{module?}` | `temperature`, core |
| Transmitter | `ambientTemperature` | EA / 07 | `{module?}` | `temperature`, ambient |
| Transmitter | `trigger` | EA / 14 | None | `trigger` |
| Transmitter | `moduleCount` | EA / 1A | None | `module-count` |
| Transmitter | Module count (2C) | E6 / 2C | None | `module-count` |
| Transmitter | `moduleMode` | EA / 1B | `{module?}` | `module-mode` |
| Transmitter | `delayProfile` | EA / 1E | `{module?}` | `delay-profile` |
| Transmitter | `patternProfile` | EA / 29 | `{module?}` | `pattern-profile` |
| Transmitter | `preset` | EA / 50 | `{index}` | `transmitter-preset` |
| Transmitter | `presetCapacity` | EA / 55 | None | `preset-capacity` |
| Console | `primaryTemperature` | EB / 37 | None | `temperature`, primary |
| Console | `secondaryTemperature` | EB / 38 | None | `temperature`, secondary |
| Console | `voltage` | EB / 32 | None | `voltage` |
| Console | `fanSpeed` | EB / 3A | `{fan?}` | `fan` |
| Console | `hvStatus` | EB / 3D | None | `rail-state`, HV |
| Console | `rail12VStatus` | EB / 3E | None | `rail-state`, 12V |
| Console | `rgb` | EB / 3C | None | `led-state` |
| Console | `voltageMonitor` | EB / 40 | None | `voltage-monitor` |
| Console | `preset` | EB / 44 | `{index}` | `console-preset` |

This is 23 component/query combinations and 21 distinct opcodes. Module count (2C) is a separate native command, not an alias or automatic fallback. Other configuration/register/control commands remain outside this reviewed surface. [Native output field layouts](OPENLIFU.md#observation-views) accompany the exported JSDoc/types.

## Correlation, limits and lifetime

Read IDs run 1–65534, wrapping to 1 as in the pinned SDK. Passive packets retain any uint16 ID. A data reply must be `OW_RESP` and match ID and command. The SDK correlates by ID; this implementation also rejects a wrong-command ID match. Response address/reserved fields remain native and are not asserted to echo selectors or authenticate hardware.

ACKs and other IDs reach the observer but do not complete a query. The default unmatched/ACK budget is 64 packets (configurable 0–4096) per query. ID-matched NAK/`OW_ERROR` throws `OpenLifuQueryError` containing the request and native reading; there is no retry or automatic session closure for a completed device rejection. Wrong-command (`correlation`) and malformed expected payload (`response`) errors close the session. CRC/framing faults fail closed without resynchronization.

Setup, each read and the whole query have a default 15-second budget (maximum 300 seconds), including writes, unmatched packets and observers. Abort/close interrupts the caller's wait. Late callbacks cannot resume I/O on a closed session. Synchronous callbacks cannot be preempted by JavaScript; run heavy processing in a worker. No timers remain while the session is idle.

The shared owner keeps one copied chunk and one fixed decoder scratch buffer, without packet history. Defaults are 64 KiB chunks and 4096-byte payloads; maxima are 1 MiB and 4096 bytes. Delivered packets own their byte snapshots. Close accounts for unread/partial bytes before releasing scratch. Native close must acknowledge and tracked I/O must settle before releasing the lease. A default 2-second close budget (maximum 30 seconds) reports `forced:true` for unresolved cleanup; the port stays quarantined. A rejected second owner cannot close the first owner's port. Late-acquired startup ports are closed too.

`close()` is idempotent and returns the shared native receipt, retained on `.api.lastCloseResult`. Its `nativeAcquisitionStopped:false` means host disconnect does not stop acoustic activity or power. No transmit/arm/power/preset selection/calibration/reset/DFU writes, automatic reconnect, acquisition start/stop or identity discovery are implemented. The only encoded commands are the reviewed reads above.

## Workers and optional gateway

The same code runs in a browser module worker. Grant Web Serial access from a main-thread user gesture, then use `navigator.serial.getPorts()` inside the worker to find the authorized port. Match explicit VID/PID and require exactly one matching port; identical VID/PID devices cannot be chosen by list order. Pass that port to `openSerialBytePort` and run queries/callbacks there. Suggested IDs and 921600/8N1 are source settings, not firmware detection. The actual browser-worker proof uses a synthetic structural port; physical Web Serial is pending priority 1.

Install `health-codec-node` only on a server host. The [trusted example](../../../health-codec-node/examples/openlifu-devices.mjs) registers a selected component against an authorized UART-over-TCP bridge; it does not assume firmware exposes TCP. Configure that external bridge for 921600/8N1. Set host environment variables `HEALTH_CODEC_OPENLIFU_COMPONENT`, `HEALTH_CODEC_OPENLIFU_HOST` and `HEALTH_CODEC_OPENLIFU_PORT`, then use the existing server:

```js
import { startHealthDemoWorker } from 'health-codec-node/server';

const host = await startHealthDemoWorker({
  moduleUrl: trustedDeviceModuleUrl,
  ownerId: authenticatedOwnerId,
  deviceIds: ['openlifu'],
  sockets: false,
});
// Deliver host.url/token through your authenticated application.
```

Clients use `connectHealthServer` and familiar start/getters/disconnect. The host example pins endpoint/owner/component/setup; remote callers cannot retarget it or register control commands. See [server composition](../api/SERVER.md) for custom HTTP/socket request/response transports. Core never imports Node, starts servers or installs backends. Direct Node serial adapters can supply `OpenLifuPort`: ready/closed/read/write/close with the documented cleanup receipt. Additional concrete tools remain typed on `.api.connection().api.port()`.

## Evidence and next work

Twenty new session tests cover every query combination, selectors, common/native getters, Web Serial stream composition, callbacks, ownership, fragmentation/coalescing, device errors, deadlines/abort, late setup and stalled cleanup. The original 17 codec tests remain. Strict hints check every query has a concrete output, component exclusions, preset indices and native port tools. The 230 request vectors use 23 call sites extracted from hash-checked upstream AST and its pure packet class; component/UART constructors and hardware/scientific dependencies never execute.

Browser-worker, authenticated worker HTTP/TCP and offline core-only install proofs pass. Another 120 focused shared-owner regressions cover Nonin, Masimo, Moxy, Moticon and Neuroelectrics. Physical USB/UART, firmware, routing and operator/site acceptance remain priority 1, last.

**Step 3/3 is complete:** see [native exports](OPENLIFU-EXPORTS.md) and [final scope/evidence](OPENLIFU-AUDIT.md). Planning/simulation runtimes, unparsed binary payloads and unreviewed actuation remain separate.
