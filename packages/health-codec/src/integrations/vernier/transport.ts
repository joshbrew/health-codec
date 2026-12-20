import { openCommandGatt } from "../../transports/bluetooth/command-gatt.js";
import { openHidPort, type HidBytePort } from "../../local/ports.js";
import {
  GoDirectError,
  type GoDirectLink,
  type GoDirectOptions,
  type GoDirectBluetooth,
  type GoDirectHid,
} from "./types.js";
import { goDirectProtocol, goDirectBytes, goDirectInteger } from "./codec.js";
/** Browser user gesture required. Existing Capacitor Bluetooth adapter can be injected explicitly. */
export async function requestGoDirectBluetoothDevice(
  bluetooth?: GoDirectBluetooth,
) {
  const api =
    bluetooth ??
    (typeof navigator === "undefined"
      ? undefined
      : (navigator as Navigator & { bluetooth?: GoDirectBluetooth }).bluetooth);
  if (!api) throw new GoDirectError("unsupported");
  return api.requestDevice({
    filters: [{ namePrefix: "GDX" }],
    optionalServices: [goDirectProtocol.service],
  });
}
/** USB uses WebHID,not WebUSB. No chooser or native HID runtime is opened on import. */
export async function requestGoDirectHidDevice(hid?: GoDirectHid) {
  const api =
    hid ??
    (typeof navigator === "undefined"
      ? undefined
      : (navigator as Navigator & { hid?: GoDirectHid }).hid);
  if (!api) throw new GoDirectError("unsupported");
  const devices = await api.requestDevice({
    filters: [
      {
        vendorId: goDirectProtocol.vendorId,
        productId: goDirectProtocol.productId,
      },
    ],
  });
  if (devices.length !== 1) throw new GoDirectError("input");
  return devices[0];
}
/** Explicit host-owned HID port route. Report IDs stay separate;report payload begins with native fragment length,followed by up to63 bytes and padding. */
export function goDirectHidLink(
  port: HidBytePort,
  options: { id: string; reportId: number; inputReportId: number },
  fail: (error?: unknown) => void,
): GoDirectLink {
  goDirectInteger(options.reportId, 0, 255);
  goDirectInteger(options.inputReportId, 0, 255);
  let closed = false,
    receiving = false;
  return {
    id: options.id,
    maxWriteBytes: 63,
    ready: port.ready,
    get closed() {
      return closed;
    },
    async subscribe(receive) {
      if (closed) throw new GoDirectError("closed");
      if (receiving) throw new GoDirectError("busy");
      receiving = true;
      await port.ready;
      void (async () => {
        try {
          while (!closed) {
            const packet = await port.read();
            if (closed) return;
            if (packet.reportId !== options.inputReportId)
              throw new GoDirectError("format");
            const bytes = packet.bytes;
            if (
              bytes.length < 1 ||
              bytes.length > 64 ||
              bytes[0] > 63 ||
              bytes[0] > bytes.length - 1
            )
              throw new GoDirectError("format");
            if (bytes[0]) receive(bytes.slice(1, 1 + bytes[0]));
          }
        } catch (e) {
          if (!closed) fail(e);
        }
      })();
    },
    async write(input) {
      if (closed) throw new GoDirectError("closed");
      const bytes = goDirectBytes(input, 63);
      const report = new Uint8Array(64);
      report[0] = bytes.length;
      report.set(bytes, 1);
      await port.write(report, { reportId: options.reportId });
    },
    async close() {
      if (closed) return port.close();
      closed = true;
      return port.close();
    },
  };
}
/** Selected direct GATT or WebHID transport;authentication/SDK backends are not silently loaded. */
export function openGoDirectTransport(
  options: GoDirectOptions,
  signal: AbortSignal,
  fail: (error?: unknown) => void,
): GoDirectLink {
  if (options.hid) {
    const { device, reportId, inputReportId } = options.hid;
    if (
      device.vendorId !== goDirectProtocol.vendorId ||
      device.productId !== goDirectProtocol.productId
    )
      throw new GoDirectError("input");
    if (
      !device.collections.some((c) =>
        c.outputReports.some((r) => r.reportId === reportId),
      )
    )
      throw new GoDirectError("input");
    const port = openHidPort(device, {
      signal,
      timeoutMs: 300000,
      maxPacketBytes: 64,
      maxQueuedReports: 64,
      maxQueuedBytes: 4096,
      closeTimeoutMs: options.closeTimeoutMs,
    });
    return goDirectHidLink(
      port,
      { id: options.expectedDeviceId, reportId, inputReportId },
      fail,
    );
  }
  return openCommandGatt(
    {
      ...options,
      protocol: {
        ...goDirectProtocol,
        maxWriteBytes: 20,
        maxNotifyBytes: 65536,
      },
      Error: GoDirectError,
    },
    signal,
    fail,
  );
}
