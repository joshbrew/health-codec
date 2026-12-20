# Novint Falcon: optional native owners

`health-codec-node/novint-falcon` owns one explicitly selected Falcon through an independently implemented FTD2XX or libusb bridge. It loads no native code on import. Calls run in an isolated stdlib Python process, outside the JavaScript event loop. Supply an absolute Python path and a trusted, compatible native library. There is no automatic download, driver installation, firmware upload or libnifalcon dependency.

Native stage2/4 now covers Windows x64 FTD2XX and little-endian64-bit Windows/Linux/macOS libusb ABI paths. Software execution here used Windows synthetic native libraries; Linux/macOS and vendor-library runtime acceptance remain unverified. Common handles are now available through the separate /device entry;authenticated server ownership is now implemented through the separate /server entry. The browser-compatible [packet toolbox](../health-codec/docs/haptics/NOVINT-FALCON.md) is independently usable without this package or a native backend.

## Windows FTD2XX

```js
import { createNovintFalcon } from 'health-codec-node/novint-falcon';

const falcon = createNovintFalcon({
  pythonExecutable: 'C:/Python311/python.exe',
  libraryPath: 'C:/trusted-ftdi/ftd2xx64.dll',
  backend: 'ftd2xx-windows-x64',
  firmware: 'preloaded',
  selection: { serialNumber: new TextEncoder().encode('YOUR_SERIAL') },
  mode: 'zero-command-monitor',
});

try {
  const metadata = await falcon.ready;
  // Startup performs one liveness exchange; its complete data is retained here.
  console.log(metadata.startup.frames, metadata.startup.raw);
  const reading = await falcon.read();
  for (const frame of reading.frames) {
    console.log(
      frame.encoders,
      frame.gripMask,
      frame.homingMask,
      frame.raw,
    );
  }
  console.log(await falcon.api.FT_GetDeviceInfo());
  console.log(await falcon.api.FT_GetModemStatus());
} finally {
  console.log(await falcon.close());
}
```

Use the actual byte serial reported by your driver; the example is a placeholder. Non-ASCII serial bytes are supported without Unicode transcoding. Selection accepts 1..15 non-NUL bytes, never an index or first-device fallback. Both backends allow only one pending request; a concurrent request rejects with `busy` without retiring the healthy owner. Await processing before calling `read()` again. There are no unbounded callback queues, idle polling or next-request prefetch. A worker may own this API directly.

## Selection and setup

Enumeration is capped at128 FTDI entries. The serial must match exactly once, the combined device ID must be `0x0403cb48`, and the description must be the bytes `FALCON HAPTIC`. Already-open entries and borrowed native handles are rejected. After `FT_OpenEx` by serial, the owned handle's serial, ID, type and description are checked again before configuration or any command. A process-local serial lease lasts until actual child exit. Other processes remain subject to the driver's ownership rules.

The bridge checks Windows x64 pointer/DWORD/status widths and binds17 documented D2XX functions. It sets baud1456312, latency1ms, 8N1, no flow control, read timeout5ms and write timeout50ms. It records the initial RX count, explicitly purges RX/TX and verifies the queue is empty. Pre-purge startup bytes are counted but discarded by this declared purge. Thereafter queued bytes at the start of an exchange are an error, never silently purged. One startup zero exchange verifies that a compatible response arrives, and all its reply chunks and frames are returned in `ready` metadata.

`firmware: 'preloaded'` is a caller assertion. This route neither loads firmware nor calls libnifalcon's active `isFirmwareLoaded` loop. The response has no independent firmware identity field: `firmwareIdentityVerified` is always `false`.

## Exact data and limits

Every startup/read/cleanup write is exactly16 bytes, `<AAAAAAAAAAAAAA>`: zero motor counts, LEDs off and homing disabled under the pinned formatter. There is no arbitrary writer, force/position controller, calibration, motor enable, homing command or firmware flasher. Monitoring still performs explicit device writes; it is not a passive listener.

`read()` returns `{exchange, frames, raw}`. `frames` contains the core `NovintFalconFrame` type: three signed encoder counts, grip/homing masks, original status, opaque byte14 and all16 raw bytes. Counts are not converted into meters, forces, anatomical axes or calibrated measurements. `raw` retains every native read chunk, every complete packet, the exact command and native read/write receipts. D2XX strips USB FTDI status prefixes; `api.FT_GetModemStatus()` exposes its separate raw DWORD. The core raw-USB decoder is not applied a second time.

The exchange number is a local monotonically increasing counter, with startup1. It is not an acquisition time or device sequence. No clock is invented. Metadata retains original DWORD library/driver versions instead of guessing version strings. Returned metadata and reading bytes are owned snapshots.

An exchange allows at most4096 response bytes,256 native read calls and complete16-byte packets. Fragmented and multiple packets are preserved. Invalid delimiters/nibbles/status, partial packets, unexpected queued bytes, native errors and no response fail explicitly. The host retires a failed session rather than returning stale success. Failure cleanup retains partial read chunks and the attempted command where available.

| Option | Default | Allowed |
| --- | --- | --- |
| `timeoutMs` | 10000ms | 100..300000ms |
| `closeTimeoutMs` | 2000ms | 100..30000ms |
| `leaseMs` | 60000ms | 1000..300000ms |
| `exchangeTimeoutMs` | 500ms | 20..10000ms, below `timeoutMs` |
| `pollIntervalMs` | 2ms | 1..20ms |

Polling backoff applies only while awaiting an explicitly requested response. This is not a hard real-time servo loop. The idle lease closes abandoned sessions without a heartbeat. `signal` supports startup and active cancellation.

## Shutdown and errors

`close()` and `closedPromise` resolve after actual child exit, or an OS-confirmed failure to create the process. Cleanup cooperatively cancels polling, attempts a fixed-zero write when commands were attempted, checks the actual `FT_Close` status and reports each result separately. A blocked native call is subject to the close watchdog. Killing a process does not create a successful native cleanup receipt; actual OS exit may take longer than the configured grace.

Read `forced`, `noHandleOpened`, `handleClosed`, `closeStatus`, `zeroCommandRequired`, `zeroWriteCompleted`, `errors` and any `failure` in the report. `zeroWriteCompleted` means D2XX accepted all16 bytes. It is **not** a physical stop acknowledgement; `physicalStopAcknowledged` is always `false`. `forced: false` describes the selected driver cleanup contract only. Unknown failed-open handles, failed writes, failed close, malformed reports and process death remain explicit uncertainty. A post-open identity mismatch closes the owned handle without writing to the unverified device.

`NovintFalconHostError.code` identifies input, ownership, missing/incompatible backend, device, metadata, format, capacity, sequence, deadline, busy, closed, readiness or abort failures. Native status values are retained where available; sensitive paths and uncontrolled native exception text are not echoed. `stats()` exposes pending state, drained stderr byte count, receive-buffer bytes, process exit, lease and last failure. The native worker uses the shared canonical health-wire framing and bounded IPC; there is no alternate JSON protocol.

## libusb: same lifecycle, original USB data

Choose `backend: 'libusb-1.0'` on the same factory. The backend literal selects precise TypeScript hints for selection, metadata, reading, native `.api` and shutdown. Supply a trusted libusb1.0.27+ library and an explicitly selected USB device. There is no first-device discovery, vendor/product-only open, system library search, kernel-driver detach, driver replacement, device reset, configuration switch or alternate-setting switch.

```js
const usb = createNovintFalcon({
  pythonExecutable: '/absolute/python3',
  libraryPath: '/absolute/libusb-1.0.so', // .dll/.dylib on other platforms
  backend: 'libusb-1.0',
  firmware: 'preloaded',
  mode: 'zero-command-monitor',
  selection: {
    busNumber: 2,
    deviceAddress: 7,
    portNumbers: new Uint8Array([3, 1]),
    languageId: 0x0409,
    serialDescriptor: new Uint8Array([8, 3, 78, 0, 73, 0, 70, 0]),
  },
});

try {
  const metadata = await usb.ready;
  const reading = await usb.read();
  console.log(reading.frames, reading.raw.transfers);
  console.log(await usb.api.libusb_get_device_descriptor());
  console.log(await usb.api.libusb_get_configuration());
} finally {
  console.log(await usb.close());
}
```

These identity values illustrate a fixture, not your device. Obtain the actual bus/address, 1..7 physical port numbers, supported LANGID and complete USB serial string descriptor with your selected USB inspection tool. The serial includes its length/type bytes and original UTF-16LE payload; it is not the D2XX byte serial string. Replugging may change the USB address. The process-local reservation uses bus/physical-port path, so changing address/serial assertions cannot bypass an active reservation. Reservations are backend-specific; cross-process/cross-driver exclusivity depends on native ownership.

The owner bounds enumeration to128 entries, selects exactly one physical path, checks VID0403/PIDcb48 and rechecks the owned handle's device descriptor/path/serial before configuring. It reads supported LANGIDs and the pinned serial descriptor, retaining all raw bytes. Only the explicitly selected candidate is opened. Device-list references are released after the handle has acquired its own reference. The owner inspects the active configuration's raw USB descriptors, requires interface0/alternate0 and two bulk endpoints81/02 with64-byte packet sizes, then claims interface0. An active kernel driver is rejected. A platform that reports `LIBUSB_ERROR_NOT_SUPPORTED` for the kernel query may proceed to the explicit claim; a failed claim remains an error. The current alternate setting must read as0.

Normal-mode controls use latency1ms, FTDI baud divisor2, 8N1/no flow control and declared RX/TX purges. Those initial purges discard an unquantified preexisting buffer; no discarded-byte count is invented. Control transfers have a100ms timeout, writes50ms, and input transfers1..10ms. No infinite transfer timeout is used. Firmware remains caller-preloaded and unverified, with one retained startup exchange.

Each exchange first checks for a quiet input boundary. Status-only transfers are retained; any queued payload fails before another acquisition command is sent. After the fixed-zero command, reads continue until complete16-byte frames and a quiet timeout. Each read requests exactly64 bytes, preserving one USB packet boundary and its FTDI status prefix. Fragmented/multiple response frames are accumulated without applying D2XX's already-stripped semantics. The wire does not carry a response correlation ID: a quiet timeout is a transport boundary, not proof that a delayed unsolicited packet can never arrive.

`reading.raw.transfers` retains `{phase, nativeStatus, raw, statusBytes, payload}` for every preflight/response read, including empty/status-only packets and bytes returned with `LIBUSB_ERROR_TIMEOUT` (-7). A timeout can carry useful data; it does not silently discard that transfer. Other errors retain their signed native status and original transfer bytes in `closeReport.failure.exchange.transfers`. Malformed one-byte prefixes, invalid frames and incomplete data fail explicitly. Limits are256 input transfers,8192 raw USB bytes and4096 waveform payload bytes per exchange. Partial data is drained promptly; empty/status-only responses use elapsed-time-aware backoff, so an early-returning driver cannot create a busy spin. No native calls occur while idle.

The libusb cleanup report has `interfaceClaimed`, `interfaceReleased`, `releaseStatus`, `handleCloseReturned`, `contextExitRequired/Returned` and `deviceListFreeRequired/Returned`. The owner attempts zero output independently, then release, close and context cleanup. `libusb_close` and `libusb_exit` are void: returning from them is recorded explicitly. `nativeCloseAcknowledged` and `physicalStopAcknowledged` remain `false`; there is no fabricated `FT_Close`-style status. Failed release/write, unknown handles and watchdog termination set `forced`, while the serial/path reservation remains held through actual process exit. All handle calls run on the process main thread; the IPC reader and watchdog never touch a native handle. This is a monitoring transport, not a real-time force servo.

## Sources and validation boundary

Transport/packet facts follow the pinned [libnifalcon source](https://github.com/libnifalcon/libnifalcon/tree/f7c727aa24403ea10dc1507d7d396eeb7d55564a). ABI signatures follow FTDI's [D2XX programming documentation](https://ftdichip.com/document/programming-guides/) and [header reference](https://ftdichip.com/Support/Knowledgebase/ftd2xx_h.htm). The owned [monitor source manifest](../health-codec/src/integrations/novint-falcon/monitor-source.json) identifies the selected API surface and policy. No upstream implementation, vendor headers, driver, DLL or firmware ships here.

The [libusb source manifest](../health-codec/src/integrations/novint-falcon/libusb-source.json) pins the public1.0.29 header hash. A compile-only check against that separately downloaded official header validates18 selected function signatures and12 layout/width facts, without linking or running libusb. Reference semantics are in libusb's [device API](https://libusb.sourceforge.io/api-1.0/group__libusb__dev.html) and [synchronous transfer API](https://libusb.sourceforge.io/api-1.0/group__libusb__syncio.html). Vendor headers/libraries are not redistributed.

36 FTD2XX and47 libusb focused owner tests use our compiled synthetic Windows DLLs, covering fragmented/multiple replies, raw USB status packets, partial timeout/error transfers, stale data, opaque identities/NUL bytes, wrong/changed identity/configuration, native errors, deadlines, blocked calls, cancellation, leases, actual Node worker ownership and independent cleanup receipts. An offline packed core+Node install validates both backends and strict declarations without workspace links or optional backends. These are software proofs, not vendor-driver/library, firmware, physical device, Linux/macOS runtime or throughput acceptance. Those checks remain priority1, last.

The optional [common device handle3/4](../health-codec/docs/haptics/NOVINT-FALCON-DEVICE.md) now wraps either native owner with pinned setup,typed activity/profile,streams and awaited observations. Native startup remains retained in profile without replay or extra acquisition. Authenticated server ownership is now implemented through the separate /server entry.

The selected [server ownership stage4/4](../health-codec/docs/haptics/NOVINT-FALCON-SERVER.md) is now implemented over either owner through the optional /server entry. Native .api stays local;driver/physical/managed-output acceptance remains separate.
