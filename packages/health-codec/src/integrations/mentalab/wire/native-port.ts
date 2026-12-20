import { openCommandGatt } from "../../../transports/bluetooth/command-gatt.js";
import { openSerialBytePort } from "../../../transports/serial/byte-port.js";
import { MentalabWireError } from "./types.js";
import { mwBytes } from "./codec.js";
import type {
  MentalabNativeOptions,
  MentalabNativePort,
} from "./native-types.js";

const service = "fffe0001-b5a3-f393-e0a9-e50e24dcca9e",
  command = "fffe0002-b5a3-f393-e0a9-e50e24dcca9e",
  response = "fffe0003-b5a3-f393-e0a9-e50e24dcca9e";
/** Fresh request options for an explicit user-gesture chooser;does not open a chooser itself. */
export function mentalabBluetoothRequest() {
  return { filters: [{ namePrefix: "Explore_" }], optionalServices: [service] };
}
export function mentalabUsbRequest() {
  return { filters: [{ usbVendorId: 0x0483, usbProductId: 0x5740 }] };
}
/** Bounded O(1) FIFO shared by decoded acquisition and notification adapters. */
export function mentalabFifo<T>(maxCount: number, maxBytes: number) {
  const slots = new Array<{ value: T; bytes: number } | undefined>(maxCount);
  let head = 0,
    size = 0,
    bytes = 0,
    peakCount = 0,
    peakBytes = 0;
  return {
    get size() {
      return size;
    },
    get bytes() {
      return bytes;
    },
    get peakCount() {
      return peakCount;
    },
    get peakBytes() {
      return peakBytes;
    },
    push(value: T, cost: number) {
      if (size === maxCount || cost > maxBytes - bytes)
        throw new MentalabWireError("capacity");
      slots[(head + size++) % maxCount] = { value, bytes: cost };
      bytes += cost;
      peakCount = Math.max(size, peakCount);
      peakBytes = Math.max(bytes, peakBytes);
    },
    shift(): T | null {
      if (!size) return null;
      const item = slots[head]!;
      slots[head] = undefined;
      head = (head + 1) % maxCount;
      size--;
      bytes -= item.bytes;
      return item.value;
    },
    clear() {
      const out = { count: size, bytes };
      slots.fill(undefined);
      head = 0;
      size = 0;
      bytes = 0;
      return out;
    },
  };
}
/** Native transports share the existing selected GATT/serial owners;host ports use the canonical byte-session lease directly. */
export async function openMentalabNativePort(
  options: MentalabNativeOptions,
  signal: AbortSignal,
): Promise<MentalabNativePort> {
  const t = options.transport;
  if (t.kind === "host") return t.openPort(signal);
  if (t.kind === "usb") {
    let info;
    try {
      info = t.port.getInfo();
    } catch {
      throw new MentalabWireError("ownership");
    }
    if (info.usbVendorId !== 0x0483 || info.usbProductId !== 0x5740)
      throw new MentalabWireError("ownership");
    return openSerialBytePort(t.port, {
      baudRate: 115200,
      dataBits: 8,
      stopBits: 1,
      parity: "none",
      flowControl: "none",
      signal,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
    });
  }
  const fifo = mentalabFifo<{ bytes: Uint8Array; receivedTimeMs: number }>(
    64,
    262144,
  );
  let closed = false,
    terminal: MentalabWireError | undefined,
    waiting:
      | {
          resolve: (v: { bytes: Uint8Array; receivedTimeMs: number }) => void;
          reject: (e: unknown) => void;
        }
      | undefined,
    closing: Promise<{ forced: boolean }> | undefined;
  const reject = (e: unknown) => {
    terminal ??=
      e instanceof MentalabWireError ? e : new MentalabWireError("transport");
    waiting?.reject(terminal);
    waiting = undefined;
    void close();
  };
  const link = openCommandGatt(
    {
      device: t.device,
      expectedDeviceId: t.expectedDeviceId,
      protocol: {
        service,
        command,
        response,
        maxWriteBytes: 20,
        maxNotifyBytes: 65536,
      },
      Error: MentalabWireError,
    },
    signal,
    reject,
  );
  const ready = link.ready.then(() =>
    link.subscribe((input, time) => {
      try {
        const bytes = mwBytes(input);
        if (!bytes.length || bytes.length > 65536)
          throw new MentalabWireError("capacity");
        const item = { bytes, receivedTimeMs: time ?? performance.now() };
        if (waiting) {
          const w = waiting;
          waiting = undefined;
          w.resolve(item);
        } else fifo.push(item, bytes.byteLength);
      } catch (e) {
        reject(e);
      }
    }),
  );
  void ready.catch(reject);
  function close() {
    if (closing) return closing;
    closed = true;
    waiting?.reject(terminal ?? new MentalabWireError("closed"));
    waiting = undefined;
    fifo.clear();
    return (closing = link.close());
  }
  return {
    ready,
    get closed() {
      return closed || link.closed;
    },
    close,
    write: (bytes) => link.write(bytes),
    async read() {
      await ready;
      if (closed) throw terminal ?? new MentalabWireError("closed");
      if (waiting) throw new MentalabWireError("busy");
      const item = fifo.shift();
      if (item) return item;
      return new Promise((resolve, reject) => {
        waiting = { resolve, reject };
      });
    },
  };
}
