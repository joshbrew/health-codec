# Mentalab BLE, USB and explicit controls

The native functions in `health-codec/local/mentalab/wire` open one selected BLE,
USB serial or host-provided duplex connection. They use the same independent
[29-ID decoder and common packet projections](MENTALAB-WIRE.md) as recordings
and passive byte feeds. No ExplorePy, Python, NumPy, BrainFlow, liblsl, serial
package or vendor SDK is installed or downloaded. Registration/imports perform no
device I/O. The **selected Mentalab direct baseline is complete, 3/3**, including
the [source/model/runtime/resource/control audit](../../evidence/audits/mentalab-native-audit.json).
Physical acceptance remains priority
1, last. This selected public-source contract is not certification of every
Explore model, active-channel layout, firmware, driver or platform.

## Common workflow

Obtain the Bluetooth permission in your application's user-gesture handler. The
request helper returns a fresh object; it does not open a chooser itself.

```js
import { createHealthApi } from 'health-codec/api';
import {
  mentalabBluetoothRequest,
  mentalabNativeDevice,
} from 'health-codec/local/mentalab/wire';

const device = await navigator.bluetooth.requestDevice(
  mentalabBluetoothRequest(),
);
const board = createHealthApi({
  board: mentalabNativeDevice(
    { exgPacketId: 151, eeg: [0, 1], motion: true },
    {
      profile: 'explorepy-e0263d7',
      timestampBytes: 8,
      source: {
        targetUserId: 'signed-in-owner',
        connectionId: 'this-session',
        deviceId: device.id,
        transport: 'web-bluetooth',
      },
      transport: { kind: 'bluetooth', device, expectedDeviceId: device.id },
      controls: ['samplingRate'], // optional;omit for a read-only handle
    },
  ),
}).device('board');

await board.start({}); // one selected connection, notifications, first checked INFO
try {
  const profile = await board.getProfile(); // metadata snapshot, no packet consumed
  const receipt = await board.api.connection().setSamplingRate(500);
  inspect(receipt.ack, receipt.status); // raw replies;applied remains not-established
  for await (const reading of board.stream('eeg')) {
    if (reading.status !== 'ok') break;
    consume(reading.data.eeg.channels); // Float64Array uV, raw ADC/status alongside
    if (sessionFinished()) break;
  }
} finally {
  await board.disconnect();
}
```

Choose the actual `timestampBytes` and `exgPacketId` for the source, as described
in [the packet guide](MENTALAB-WIRE.md). The example selects one known grammar;
it does not auto-identify a marketing model or try alternate framing after failure.
Four/eight-byte **incoming device ticks** and the four-byte **outgoing command
stamp** have different contracts. Source identity is the host's attribution, not
authenticated patient identity. Optional `expectedInfo:{id, firmwareWord, boardId}`
pins exact comparisons against every INFO, including later updates. Board text
preserves NULs; invalid UTF8 cannot match a text pin. A mismatch closes the source
before that observation is published. Omitted pins remain unverified source
claims. Startup still waits for one valid INFO rather than inventing identity or
assuming a default rate. Decode/ownership/deadline failures are explicit; there
is no automatic reconnect or alternate firmware/transport fallback.

Native-only code can `await connectMentalabNative(options)` and use `.read()`,
`.metadata()`, `.stats()` and `.close()`. Use an `AbortController` in options to
cancel setup or the entire session. Common handles expose the same typed native
connection at `.api.connection()`. The generic waveform/motion/environment/event
getters and raw representation reuse the recording/passive implementation. No
`.specific`, renamed compatibility alias, second application format or server is
introduced. Literal selections determine getters; literal `controls` determine
which native setter methods exist in both TypeScript and runtime.

## Transports and setup

| Transport                                           | Required host capability                                       | Behavior                                                                                                                                         |
| --------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `kind:'bluetooth'`                                  | Already-authorized `DeviceHandle`, exact `expectedDeviceId`    | Existing selected-device GATT owner;fixed source service/notify/write characteristics. No setting writes on startup.                             |
| `kind:'usb'`                                        | Already-authorized Web Serial compatible port with `getInfo()` | Verify0483:5740, open115200/8N1/no flow control, explicit source stream stop/drain/start.                                                        |
| `kind:'host'`, `protocol:'ble'` or `protocol:'usb'` | Factory returning a newly owned `MentalabNativePort`           | Same parser/lifecycle/controls;host chooses its separately installed platform/Node transport. USB protocol includes the same stream preparation. |

The public BLE service is `fffe0001-b5a3-f393-e0a9-e50e24dcca9e`, command RX is
`fffe0002-...`, notification TX is `fffe0003-...`, with the same full suffix. The
existing GATT owner prefers write-without-response when supported by the selected
characteristic. Fourteen-byte controls fit its 20-byte write cap and are sent as
one write. No MTU negotiation, throughput, BLE firmware or mobile permission claim
is inferred. Existing native/Capacitor `DeviceHandle` adapters can supply this
structural interface; Android plugin installation remains separate.

```js
import {
  mentalabUsbRequest,
  mentalabNativeDevice,
} from 'health-codec/local/mentalab/wire';

const port = await navigator.serial.requestPort(mentalabUsbRequest());
const usb = mentalabNativeDevice(selection, {
  profile: 'explorepy-e0263d7',
  timestampBytes: observedTimestampWidth,
  source,
  transport: { kind: 'usb', port },
});
```

0483:5740 is the public source's USB filter, not unique hardware attestation. The
caller selects the intended port; optional INFO pins can further check observations.
USB preparation writes ten E5 bytes plus AFBEADDE, drains bytes without parsing for
at least 1000ms after that write completes, and waits for 100ms of observed quiet.
It then switches the same parser to capture and writes ten E4 bytes plus AFBEADDE.
The background read already owns the port while draining; no competing reader,
flush race, port reopen or arbitrary device-name query is introduced. The normal
operation deadline bounds a source that never becomes quiet. `usbPreparation`
records write completion, discarded startup bytes, settle/quiet requirements and
start completion. `deviceStoppedConfirmed:false` is deliberate:these writes have
no acknowledged stop/start contract. Delayed driver bytes after the quiet window
can still fail strict framing; physical/driver acceptance remains separate.

A host port implements the existing duplex structure:
`ready:Promise<void>`, `closed:boolean`,
`read():Promise<{bytes:Uint8Array, receivedTimeMs:number}>`,
`write(Uint8Array):Promise<void>`, and `close():Promise<{forced:boolean}>`.
The factory receives the owner signal. Host callbacks must own/cancel/close their
real resources and settle I/O; they cannot be forcibly preempted by JavaScript.
The canonical byte-session lease owns that exact host object, so native and passive
Mentalab sources cannot borrow it concurrently. GATT and selected Web Serial
reuse their existing physical owners. No source path, device, callback, grants,
clock dialect or interpretation can be replaced through nonempty common setup.

Web Serial/host acquisition and decoding can run in an application module worker;
the real browser proof exercises live host acquisition, control receipts and
cleanup there. Web Bluetooth permission/DOM-facing adapters stay on their allowed
platform surface. Forwarding an existing adapter through a host bridge is an
explicit application choice; no extra worker, native DLL or backend is silently
started by registration.

## Explicit native methods and expected I/O

Default `controls` is empty. Grant only the methods your application intends to
expose. No configuration, test signal, memory format, reset or time-setting command
runs during startup. USB stream preparation is the transport workflow above.

| Grant           | Native method                   | Source opcode and parameter                                       |
| --------------- | ------------------------------- | ----------------------------------------------------------------- |
| `samplingRate`  | `setSamplingRate(sampleRateHz)` | A1, rate code 1–7; values 250, 500, 1000, 2000, 4000, 8000, 16000 |
| `impedance`     | `setImpedanceMode(boolean)`     | A7 enable / A6 disable, parameter 0                               |
| `testSignal`    | `setTestSignal(channelMask)`    | AA, unsigned byte 0–255                                           |
| `formatMemory`  | `formatMemory()`                | A3, parameter 0;erases device memory                              |
| `resetSettings` | `resetSettings()`               | A8, parameter 0;restores settings and may disconnect the device   |

These are the selected source's commands, not promises that each model accepts
every value. The test-signal mask is one native byte; it is not expanded into a
guessed 32-channel command. Impedance mode exposes the source tone-bearing ExG and
calibration packets, not computed electrode ohms. No implicit DSP/filter or EEG
interpretation changes when a setter runs. `raw.native.impedanceMode` describes
the last observed INFO state; it is not established merely because a command was
requested. INFO96/97 cannot establish actual impedance state and report unknown.

Each method returns `MentalabCommandReceipt`:

```ts
const commandResult = {
  command,
  opcode,
  bytes, // Original 14-byte outgoing frame
  operationIndex, // Local admission count
  transportWriteCompleted: true,
  ack: acknowledgementPacket, // Packet 192
  status: statusPacket, // Packet 193, including reserved fields
  applied: 'not-established',
};
```

One serialized command waits for matching opcode ACK192 then status193 **and**
native write completion. Matching status before ACK fails closed. Unrelated
replies remain in the raw FIFO. Missing replies, malformed data, transport failure
and deadlines close the owned session; there is no retry or resending after an
uncertain outcome. Busy/local input errors occur before write admission and leave
a healthy source usable. A packet reader and one command can run concurrently;
neither steals signal packets from the other. ACK/status are copied for the
receipt so an application mutating a queued raw packet cannot alter the transaction.
Every decoded control reply remains in the acquisition cursor as well.
Returned receipts and metadata snapshots are independently owned: mutating either
cannot rewrite the session's retained last-command record.

The public source checks opcode matching without defining success semantics for
the status byte. Therefore no status value is silently treated as success. The
wire also lacks an authenticated transaction identifier:late buffered/stale replies
can be indistinguishable from a later command with the same opcode. Receipt order,
the local `operationIndex` and an optional INFO pin are not exactly-once execution,
authentication or proof a setting took effect. Inspect native status and any
documented device readback before application logic relies on an outcome.

`encodeMentalabCommand(command, stamp)` is the same strict pure encoder used by the
client. `mentalabCommandStamp(unixNanoseconds)` reproduces the pinned source's
first eight hexadecimal digits, padded to four big-endian bytes. This unusual
truncation is **not** low 32 bits, monotonic sequence or UTC synchronization. The
default obtains nanoseconds from `BigInt(Date.now())*1000000n`; `commandTimeNs`
can inject a trusted host clock. Source capture ticks remain untouched. Unsupported
commands/fields, bad stamps/rates/masks and accessors fail before writing.

Two source APIs need separate treatment:

- `Explore.set_channels` updates a software `SettingsManager` mask. It does not
  establish an A2 wire command grammar. Use explicit common channel selections;
  no misleading native channel-mask setter is invented.
- Published `SetBinaryTime` declares payload 40, constructs 51 parameter bytes and
  emits 64 total bytes where the declared frame length implies 44. The source audit
  records this mismatch. A binary-time setter, automatic clock write and timestamp
  synchronization remain excluded pending a verified firmware grammar. The separate
  USB trigger-out/marker-port workflow is not guessed onto the acquisition port.

## Queues, timing and cleanup

Native acquisition begins continuously after opening; a bounded O(1) FIFO retains
all decoded observations. Use a common stream or native reader to consume live
data continuously. A getter consumes the oldest matching queued observation,
not a hidden latest-value cache. It can skip unrelated records through the common
reader's existing bounded policy. No packet overwrite, silent drop, hidden filter,
cross-source fusion or unbounded backlog is added.

Source reads/writes retain their operation deadlines as well as the command
deadline; extending the command deadline alone does not keep an idle port open.

| Limit                                                |           Default |                Hard bound |
| ---------------------------------------------------- | ----------------: | ------------------------: |
| Decoded queued packets                               |               512 |                     65536 |
| Queued retained storage accounting                   |              8MiB |                     64MiB |
| Command deadline                                     |            5000ms |                  120000ms |
| Source operation/startup deadline                    |           15000ms |                  300000ms |
| Cleanup grace                                        |            2000ms |                   30000ms |
| Input chunk                                          |        65536bytes |              1048576bytes |
| GATT notification staging                            | 64 chunks /256KiB |                     fixed |
| Parser scratch                                       |          554bytes | fixed by selected grammar |
| Simultaneous physical parser / command / data cursor |           1 /1 /1 |                     fixed |

Retained accounting charges backing allocations once per decoded observation,
conservative scalar/object/UTF16 storage and a 512-byte native provenance allowance.
It does not bound total JavaScript/driver/SDK/OS memory or results the application
keeps. Command history retains one bounded last transaction. Overflow fails closed,
with peaks, delivered count, queued bytes and decoded discard counts available in
`.stats()`/close receipts. Driver/hardware losses are not inferred from those counts.

All I/O, including control writes, is fenced by the shared byte owner. A port cannot
be released while its write promise remains unresolved merely because a host
`close()` claims success. Abandoned cleanup stays quarantined. Idle acquisition
does no busy polling; reads await transport data, and only actual source reads
decode packets. A bounded startup drain yields periodically for pathological tiny
chunks so abort/deadline timers can run.
The continuous native pump also yields after every 128 decoded packets, including
packets already present in a single input chunk. A fast host and continuously
consuming application cannot monopolize microtasks indefinitely. This introduces
one platform timer turn per slice; it is not real-time scheduling or a guaranteed
wall-clock latency.

`.close()` is idempotent. It rejects waiting readers/commands, clears queued
allocations, attempts USB E5 after an E4 attempt when the link is still writable,
and closes the owned transport within its grace. The receipt reports `forced`,
`portClosed`, `partialBytes`, `usbStopWriteCompleted`, discarded decoded packets/
retained bytes and a sanitized failure code. `nativeAcquisitionStopped:false`
always remains explicit because transport writes/disconnect do not acknowledge
that the headset stopped acquiring or recording. A reboot/disconnect before a
command's replies is an uncertain outcome; no automatic restore/reconnect follows.
If a host write is still unresolved, cleanup skips E5 rather than overlap writes,
reports the stop as incomplete/forced, and disconnects through the owner fence.
An unfinished native write cannot silently return its port to the available pool.

## Selected coverage and remaining contracts

Packet IDs select a wire grammar, not a certified product name. The decoder covers
all 29 registered packet IDs at the pinned source revision. The ten named ExG
layouts and both timestamp widths are individually covered; see the exact
[packet table](MENTALAB-WIRE.md#expected-packet-and-data-shapes). Incoming INFO,
calibration, firmware/version bytes, reserved fields and extensions remain
available through native `.read()` alongside motion, environment and event data.
Common channel selections do not reconfigure a headset's active ADC layout.

| Route or feature                     | Declared coverage                                                                                        | Remaining requirement                                                                                |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Raw BIN bytes and passive byte feeds | Independent full named packet layouts, exact counts/ticks, bounded finite/live cursors                   | Caller supplies the actual recording/byte source and known grammar                                   |
| Selected BLE and USB                 | Pinned public GATT service or 0483:5740 serial workflow, owned acquisition and explicit control receipts | Physical model/firmware/driver/platform acceptance in priority 1                                     |
| LSL and BrainFlow                    | Existing checked publisher and optional Explore4/8 profile routes; distinct publisher/native clocks      | Explicit separately installed runtime, exact source/model profile; not a browser-native liblsl claim |
| Sampling rates                       | Seven values in the pinned serializer; no model-based fallback                                           | Actual model/firmware acceptance; the public usage page lists only 250/500/1000                      |
| Impedance                            | Native mode control, tone-bearing ExG and calibration packets                                            | Verified computed electrode-ohm pipeline and clinical interpretation                                 |
| Native time/marker writes            | No automatic clock setting or guessed marker-port workflow                                               | Verified firmware grammar, including the documented binary-time length mismatch                      |
| Reduced/active-channel frames        | Strict full named layouts only                                                                           | Exact packet dimensions/mask/order contract and independent vectors                                  |
| Device memory and application logs   | Supplied raw BIN data and incoming native diagnostics/metadata                                           | Versioned memory enumeration/download or application-log schema; no inferred file-transfer command   |

The source/transport audit does not enable software markers, automatic DSP,
publisher launching, CSV/BDF export or other ExplorePy application behavior by
proxy. Those workflows require their own explicit contracts and owned resources.
The existing canonical file, signal-processing and server tools can consume the
typed raw/common output without installing ExplorePy.

## Application servers and evidence

Use the existing [authenticated worker server](../api/SERVER.md), with an explicit host
registration and allowlist for each remote command:

```js
const device = mentalabNativeDevice(selection, {
  ...trustedHostOptions,
  controls: ['samplingRate'],
});
return {
  board: {
    device: {
      ...device,
      commands: {
        setSamplingRate: ({ sampleRateHz }) =>
          device.api.connection().setSamplingRate(sampleRateHz),
      },
    },
    setup: {},
    commands: ['setSamplingRate'], // server allowlist;separate from local native grant
  },
};
```

Remote clients use `board.command('setSamplingRate', {sampleRateHz:500})`. Both
host mappings and the native encoder validate the intended operation; omitted
server commands remain forbidden. Native library paths/callbacks/devices/grants
are not accepted from request bodies. Full typed signals, exact 64-bit ticks,
source ownership and uninterpreted command receipts use the existing canonical
HTTP/socket wire. Applications can attach the existing request/read hooks for
business logic; there is no new Mentalab server or persistence backend.

Twenty-two native tests cover BLE fragmentation, USB 115200/8N1 stop/drain/start,
raw/control interleaving, grants/typed hints, source pins, unknown status, delayed
write completion, malformed/out-of-order replies, count/byte overflow, late opens,
abort/deadlines, packed-feed fairness, receipt isolation, non-overlapping USB
cleanup and abandoned-write quarantine. Related wire/LSL/serial/Nonin/Masimo
checks cover the shared changes. A whitelisted public-source probe produces 346
synthetic command vectors covering all five control kinds, all 256 test masks,
seven rate codes and boundary clocks, and records the malformed RTC grammar. It
imports no vendor package or hardware backend. The real browser module-worker proof
executes finite and live/native acquisition with granted controls from a core-only
offline install. Authenticated worker HTTP verifies native signals/receipts and
the remote command allowlist. These are simulated transport checks, not physical
headset/firmware/driver/platform or sustained-throughput acceptance.

Evidence and source hashes are in [mentalab-coverage.json](../../evidence/coverage/mentalab-coverage.json)
and [the installed browser report](../../evidence/reports/mentalab-wire-browser-validation.json). The
[final audit report](../../evidence/audits/mentalab-native-audit.json) verifies six pinned source hashes
and measures 20 layout/width cases plus 4096 synthetic live packets with timer
heartbeats, queue peaks, ordered delivery and clean close. These are local
diagnostics, not a hardware throughput guarantee. Reproduce in the repository
after building with `node scripts/audit-mentalab.mjs <audited-public-source-folder>`;
the script downloads nothing. Reproduce
the source vectors with `python scripts/reference-mentalab-commands.py
<audited-public-source-folder> tests/fixtures/mentalab-command-reference.json`.
Run `node --test tests/mentalab-native.test.mjs` after the normal core build;
the browser proof uses the existing opt-in command in [MENTALAB-WIRE.md](MENTALAB-WIRE.md).
The selected source is [ExplorePy e0263d7 command.py](https://github.com/Mentalab-hub/explorepy/blob/e0263d7af468c85e9661d337a82b03a2a1646835/src/explorepy/command.py),
with the [BLE](https://github.com/Mentalab-hub/explorepy/blob/e0263d7af468c85e9661d337a82b03a2a1646835/src/explorepy/BLEClient.py)
and [serial](https://github.com/Mentalab-hub/explorepy/blob/e0263d7af468c85e9661d337a82b03a2a1646835/src/explorepy/serial_client.py)
transport definitions. No vendor source bodies, runtime or recordings are bundled.
