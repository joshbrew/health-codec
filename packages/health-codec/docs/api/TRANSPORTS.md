# Connect a port or network stream

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](API.md)

<details>
<summary>On this page</summary>

- [USB and HID setup](#usb-and-hid-setup)
- [Paired Bluetooth serial](#paired-bluetooth-serial)
- [ANT scope](#ant-scope)
- [TCP and gateway integration](#tcp-and-gateway-integration)
- [Evidence](#evidence)

</details>
<!-- end guide navigation -->

Start with the [driver directory](../../src/integrations/README.md) if you know the device model. A driver handles the connection and interprets the data for you.

Use this guide if you need to read the bytes yourself. Choose the connection the device actually exposes. A Bluetooth serial port and a Bluetooth Low Energy sensor use different APIs.

[USB or HID](#usb-and-hid-setup) · [Bluetooth serial](#paired-bluetooth-serial) · [ANT](#ant-scope) · [TCP and gateways](#tcp-and-gateway-integration)

**Browser APIs** · [Web Bluetooth](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API) · [Web Serial](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) · [WebUSB](https://developer.mozilla.org/en-US/docs/Web/API/WebUSB_API) · [WebHID](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API)

Importing the module leaves ports closed. Your app chooses the device, opens the connection and releases it when finished. You will also need a decoder for the device’s format.

| Route | Entry | Implemented behavior / limits |
| --- | --- | --- |
| BLE GATT | `health-codec/local`, optional Capacitor adapter | Shared ownership, bounded notifications/control operations; device-specific service/characteristics in each profile |
| Serial / Bluetooth Classic RFCOMM | `health-codec/local/serial`, `health-codec/local/devices/worker` | Worker-owned read/write/framing/DSP; explicit granted USB IDs or paired Bluetooth service ID; ambiguous selection fails |
| USB bulk / interrupt | `health-codec/local/ports` → `openUsbPort` | Explicit configuration/interface/alternate/endpoints, demand-driven IN transfers and bounded OUT writes |
| HID | `health-codec/local/ports` → `openHidPort` | Bounded input-report ring, explicit output and feature reports, exact report IDs/native bytes |
| ANT wire framing | `health-codec/local/ant` | Bounded 259-byte parser, all message IDs/raw payloads, checksum and explicit frame encoder; no ANT+ network key or device profile |
| Raw TCP / LAN device | `health-codec-node/ports` → `openTcpPort` | Explicit trusted IP/port, paused-mode backpressure, bounded owned byte packets and cancellation; raw TCP is not TLS |
| liblsl / BrainFlow | `health-codec-node`, `health-codec-node/api` | Real native library calls in isolated processes, exact clocks/types/presets, bounded pulls and native lease/deadline cleanup |
| Browser/native gateway | `health-codec-node/gateway`, `health-codec/api/bridges` | Explicit resource allowlist, authentication/origin/host checks, one owner, worker decoding and native frame forwarding |

## USB and HID setup

The application obtains a granted device from its own gesture-driven chooser. The API never installs prompts or picks a matching physical device automatically.

```js
import { openUsbPort } from 'health-codec/local/ports';

const port = openUsbPort(grantedDevice, {
  configurationValue: 1,
  interfaceNumber: 2,
  inputEndpoint: 5,
  outputEndpoint: 6,
  readLength: 64,
  signal,
});
await port.ready;
const packet = await port.read(); // owned bytes + host receipt time
await port.close();
```

Endpoint numbers, alternate settings, initialization commands, control transfers and packet formats must come from that device's specification.

`openUsbPort` covers bulk/interrupt transfer APIs; isochronous, arbitrary vendor control-transfer setup and native USB driver installation are not implemented. A device integration may perform its explicit initialization in a host-owned setup before beginning reads.

Mobile/WebView environments need their own USB/HID host adapter; the Capacitor BLE plugin does not provide those buses.

`openHidPort` supports `read()`, `write(bytes, {reportId})`, `readFeature(reportId)` and `writeFeature(bytes, {reportId})`. Input report IDs stay separate from payloads; feature reads preserve the native returned bytes without stripping a prefix.

No report descriptor, scale, firmware or physiological layout is guessed. Missing optional native feature methods fail explicitly.

One native read and one output/control operation can run at a time. Defaults:64 KiB packet, 30-second operation deadline, 2-second close wait; HID adds 64 queued reports/1 MiB queued bytes. HID cannot pause a physical producer, so overflow ends the session visibly.

USB issues no IN transfer until a consumer calls read. Abort/deadline rejects caller operations immediately. An opening/transfer that cannot be interrupted retains a quarantined physical lease until actual native work and close settle.

`{forced: true}` means the close wait expired, not that the hardware was proven released. Opening an already open/quarantined handle is rejected. Original driver errors are sanitized.

For common getters, register an ordinary `pullDevice` tree once: `connect` returns the byte port, each route calls `port.read()`, and `select` runs the selected integration decoder. The standard common handle then supplies setup/getters/stream/disconnect with native bytes in raw.

Run high-rate decoding/filtering in a dedicated worker. Where a browser exposes USB/HID in workers, acquire there; otherwise transfer bounded owned packets to the existing decoder worker. No automatic second copy of native acquisition runs in the UI.

## Paired Bluetooth serial

Desktop Web Serial supports paired RFCOMM/SPP routes on supporting browsers/platforms. Use `allowedBluetoothServiceClassIds` and explicit chooser filters when needed.

The generic serial client passes these options through; profile serial uses `request:{filters, allowedBluetoothServiceClassIds}`. The acquisition worker matches the returned canonical Bluetooth service ID exactly and rejects mixed USB/Bluetooth or multiple matching authorized ports.

A service UUID is not a unique device serial; it is never presented as proof of identity. Serial framing/commands must match the actual firmware. No generic mobile RFCOMM plugin, L2CAP or Bluetooth audio integration is claimed.

```js
const request = {
  filters: [{ bluetoothServiceClassId: '00001101-0000-1000-8000-00805f9b34fb' }],
  allowedBluetoothServiceClassIds: ['00001101-0000-1000-8000-00805f9b34fb'],
};
// Supply request to profile serial setup; use the device's actual framing/profile.
```

## ANT scope

`createAntFrameDecoder().feed(bytes, onFrame)` and `encodeAntFrame(messageId, payload)` implement transport framing only. They retain every message ID/payload and validate XOR checksums without silent resynchronization.

The host explicitly configures its permitted receiver/channel/network via its own device spec. No ANT+ key, copied licensed profile, automatic pairing, sensor-unit interpretation or product certification is bundled.

ANT+ profile-specific acquisition remains license/specification/hardware gated. The current ANT site reports its membership/certification/support programs ended June 30, 2025; the older free-adopter signup text is not treated as current onboarding. No license agreement was accepted here.

## TCP and gateway integration

`openTcpPort({host: '127.0.0.1', port: 1234})` exposes the same read/ready/close pattern and bounded writes. It accepts an IP literal from trusted host configuration, not a browser-provided URL or DNS name.

Native socket reads pause under backpressure; source buffering is capped (default 1 MiB), packets default 64 KiB, and one read/write is pending at most. EOF drains buffered bytes then reports closure. Receipt timestamps remain distinct from acquisition clocks.

No framing, decryption or device authentication is inferred. Use a caller-owned worker for decoding/DSP and keep any raw device endpoint behind the authorized host. Writes acknowledge local socket I/O, not device receipt.

The existing native gateway exposes configured LSL/BrainFlow resources rather than arbitrary network/library paths. Its browser decoder worker preserves typed arrays/int64/string values; controls stay explicit and write operations require opt-in.

See [BRIDGES.md](BRIDGES.md) and [LOCAL-API.md](LOCAL-API.md) for ownership, leases, clock correction, SDK paths and preset selection.

## Evidence

Sixteen focused HID/USB/ANT/RFCOMM tests pass, including exact sliced/zero bytes, native report IDs/features, bounded rings/concurrency, quarantine after late open/uninterruptible transfer, per-read/lifetime abort, checksums and ambiguous selection. Six real TCP loopback tests pass.

Earlier 53 decoder/Capacitor/serial-worker checks still pass. Public positive/negative type consumers pass.

These are controlled host/loopback fixtures, not physical HID/USB/ANT+/RFCOMM devices or mobile native adapter validation.32 real native LSL/BrainFlow/gateway checks pass with no skips, including the actual shipped browser worker through a native synthetic board.

References: [WebHID](https://developer.chrome.com/docs/capabilities/hid), [WebUSB](https://developer.chrome.com/docs/capabilities/usb), [RFCOMM serial](https://developer.chrome.com/blog/bluetooth-rfcomm-updates-web-serial), [ANT protocol](https://www.thisisant.com/assets/resources/ANT%20Protocol/D00000652_ANT_Message_Protocol_and_Usage_Rev_5.1.pdf), [current ANT+ program notice](https://www.thisisant.com/developer/ant-plus/developer/), [Node net](https://nodejs.org/api/net.html).
