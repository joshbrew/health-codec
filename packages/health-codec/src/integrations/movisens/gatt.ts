import type {
  DeviceCharacteristic,
  DeviceGatt,
} from "../../transports/bluetooth/types.js";
import {
  MovisensError,
  type MovisensOptions,
  type MovisensLink,
  type MovisensAttribute,
  type MovisensBluetooth,
} from "./types.js";
import { movisensServices } from "./schema.js";
import { movisensBytes } from "./codec.js";
const owners = new Map<string, object>();
/** Call inside a user gesture. Uses the existing structural Web Bluetooth/Capacitor chooser;no SDK import. */
export async function requestMovisensDevice(bluetooth?: MovisensBluetooth) {
  const api =
    bluetooth ??
    (typeof navigator === "undefined"
      ? undefined
      : (navigator as Navigator & { bluetooth?: MovisensBluetooth }).bluetooth);
  if (!api) throw new MovisensError("unsupported");
  return api.requestDevice({
    filters: [{ services: [movisensServices.control] }],
    optionalServices: Object.values(movisensServices),
  });
}
/** Direct,explicitly unprotected historical profile only. SDK5 protected firmware requires a host-authenticated plaintext link. */
export function movisensGattLink(
  options: MovisensOptions<boolean>,
  signal: AbortSignal,
  fail: (error?: unknown) => void,
): MovisensLink {
  const device = options.device,
    g = device?.gatt;
  if (options.protocol !== "docs-1.15" || options.security !== "unprotected")
    throw new MovisensError("security");
  if (
    !g ||
    !device ||
    device.id !== options.expectedDeviceId ||
    g.connected ||
    owners.has(device.id)
  )
    throw new MovisensError("ownership");
  if (signal.aborted) throw new MovisensError("aborted");
  const token = {},
    pending = new Set<Promise<unknown>>(),
    chars = new Map<string, DeviceCharacteristic>(),
    listeners: { c: DeviceCharacteristic; f: EventListener }[] = [];
  owners.set(device.id, token);
  let closed = false,
    gatt: DeviceGatt = g,
    closing: Promise<{ forced: boolean }> | undefined;
  const track = <T>(work: Promise<T>) => {
    pending.add(work);
    void work.finally(() => pending.delete(work)).catch(() => {});
    return work;
  };
  const check = () => {
    if (closed || signal.aborted) throw new MovisensError("closed");
  };
  const nativeClose = async () => {
    const value = gatt as DeviceGatt & { close?: () => Promise<void> };
    if (typeof value.close === "function") await value.close();
    else value.disconnect();
  };
  const close = (): Promise<{ forced: boolean }> => {
    if (closing) return closing;
    closed = true;
    signal.removeEventListener("abort", aborted);
    device.removeEventListener("gattserverdisconnected", disconnected);
    for (const { c, f } of listeners)
      c.removeEventListener("characteristicvaluechanged", f);
    // Disconnect rather than clearing buffered CCCDs one by one:the host's exact selected resume set stays explicit.
    closing = (async () => {
      let forced = false;
      try {
        await nativeClose();
      } catch {
        forced = true;
      }
      await Promise.allSettled([...pending]);
      try {
        await nativeClose();
      } catch {
        forced = true;
      }
      if (gatt.connected) forced = true;
      if (!forced && owners.get(device.id) === token) owners.delete(device.id);
      return { forced };
    })();
    return closing;
  };
  const disconnected = () => {
      if (!closed) fail(new MovisensError("closed"));
    },
    aborted = () => {
      void close();
    };
  device.addEventListener("gattserverdisconnected", disconnected);
  signal.addEventListener("abort", aborted, { once: true });
  const ready = track(
    Promise.resolve().then(async () => {
      check();
      gatt = await g.connect();
      if (closed) {
        await nativeClose();
        throw new MovisensError("closed");
      }
    }),
  );
  void ready.catch(() => {});
  const characteristic = async (a: MovisensAttribute) => {
    check();
    await ready;
    check();
    if (a.service === null) throw new MovisensError("unsupported");
    let c = chars.get(a.uuid);
    if (!c) {
      const service = await gatt.getPrimaryService(a.service);
      check();
      c = await service.getCharacteristic(a.uuid);
      check();
      chars.set(a.uuid, c);
    }
    return c;
  };
  return {
    id: device.id,
    security: "unprotected",
    maxWriteBytes: 20,
    ready,
    get closed() {
      return closed;
    },
    read: (a) =>
      track(
        Promise.resolve().then(async () => {
          const c = await characteristic(a),
            v = await c.readValue();
          check();
          return movisensBytes(v, options.maxPacketBytes ?? 4096);
        }),
      ),
    write: (a, b) =>
      track(
        Promise.resolve().then(async () => {
          const c = await characteristic(a);
          check();
          await c.writeValueWithResponse(b);
          check();
        }),
      ),
    subscribe: (a, mode, receive) =>
      track(
        Promise.resolve().then(async () => {
          const c = await characteristic(a),
            p = c.properties as
              { notify?: boolean; indicate?: boolean } | undefined;
          if (
            (mode === "indicate" && p?.notify === true) ||
            (mode === "notify" && p?.notify === false)
          )
            throw new MovisensError("unsupported");
          const f: EventListener = (event) => {
            if (closed) return;
            try {
              const v = (event.target as DeviceCharacteristic).value;
              if (!v) throw new MovisensError("format");
              receive(movisensBytes(v, options.maxPacketBytes ?? 4096));
            } catch (e) {
              fail(e);
            }
          };
          c.addEventListener("characteristicvaluechanged", f);
          listeners.push({ c, f });
          await c.startNotifications();
          check();
        }),
      ),
    close,
  };
}
