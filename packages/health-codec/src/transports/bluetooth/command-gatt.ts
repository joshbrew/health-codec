import type {
  DeviceHandle,
  DeviceGatt,
  DeviceCharacteristic,
} from "./types.js";
export type CommandGattCode =
  "input" | "ownership" | "aborted" | "closed" | "busy" | "format";
export interface CommandGattLink {
  readonly id: string;
  readonly maxWriteBytes: number;
  readonly ready: Promise<void>;
  readonly closed: boolean;
  subscribe(
    receive: (
      bytes: Uint8Array,
      receivedTimeMs?: number,
      channel?: string,
    ) => void,
  ): Promise<void>;
  write(bytes: Uint8Array): Promise<void>;
  /** Explicit bounded GATT identity/status read,not a protocol register transaction. */
  read(
    service: string,
    characteristic: string,
    limits?: { readonly maxBytes?: number; readonly allowEmpty?: boolean },
  ): Promise<Uint8Array>;
  close(): Promise<{ forced: boolean }>;
}
export interface CommandGattProtocol {
  readonly service: string;
  readonly command: string;
  readonly response: string;
  readonly maxWriteBytes: number;
  readonly maxNotifyBytes: number;
}
export interface CommandGattChannel {
  readonly id: string;
  readonly protocol: CommandGattProtocol;
  /** Explicit read/write-only channel;defaults to notification subscription. */
  readonly notify?: boolean;
  /** Require GATT write-with-response instead of preferring write-without-response. */
  readonly writeWithResponse?: boolean;
  /** Only protocols whose empty notification is a valid message may opt in. */
  readonly allowEmptyNotifications?: boolean;
}
export interface CommandGattChannelLink extends CommandGattLink {
  writeChannel(channel: string, bytes: Uint8Array): Promise<void>;
  /** Removes listeners first,then awaits stopNotifications;session remains owned. */
  unsubscribe(): Promise<void>;
}
type GattError = new (code: CommandGattCode) => Error;
const owners = new Map<string, object>();
/** One selected-device lease across bounded channel pairs. No automatic service discovery/fallback.
 * Each callback retains its channel label;pending native work is fenced before releasing ownership.
 */
export function openCommandGattChannels(
  input: {
    device?: DeviceHandle;
    expectedDeviceId: string;
    channels: readonly CommandGattChannel[];
    Error: GattError;
  },
  signal: AbortSignal,
  fail: (error?: unknown) => void,
): CommandGattChannelLink {
  const InputError = input.Error;
  if (
    !Array.isArray(input.channels) ||
    !input.channels.length ||
    input.channels.length > 8
  )
    throw new InputError("input");
  const channels = input.channels.map((c) => ({
      ...c,
      protocol: { ...c.protocol },
    })),
    ids = new Set<string>();
  for (const c of channels) {
    const p = c.protocol;
    if (
      typeof c.id !== "string" ||
      !c.id ||
      c.id.length > 64 ||
      ids.has(c.id) ||
      [c.notify, c.writeWithResponse, c.allowEmptyNotifications].some(
        (v) => v !== undefined && typeof v !== "boolean",
      ) ||
      ["service", "command", "response"].some(
        (k) =>
          typeof p[k as "service"] !== "string" ||
          !p[k as "service"].length ||
          p[k as "service"].length > 256,
      ) ||
      !Number.isSafeInteger(p.maxWriteBytes) ||
      p.maxWriteBytes < 1 ||
      p.maxWriteBytes > 512 ||
      !Number.isSafeInteger(p.maxNotifyBytes) ||
      p.maxNotifyBytes < 1 ||
      p.maxNotifyBytes > 65536
    )
      throw new InputError("input");
    ids.add(c.id);
  }
  const bytes = (b: Uint8Array, max: number, allowEmpty = false) => {
    if (
      !(b instanceof Uint8Array) ||
      b.length < (allowEmpty ? 0 : 1) ||
      b.length > max
    )
      throw new InputError("format");
    return b.slice();
  };
  const d = input.device,
    g = d?.gatt;
  if (
    !d ||
    !g ||
    d.id !== input.expectedDeviceId ||
    g.connected ||
    owners.has(d.id)
  )
    throw new InputError("ownership");
  if (signal.aborted) throw new InputError("aborted");
  const owner = {},
    pending = new Set<Promise<unknown>>();
  owners.set(d.id, owner);
  let closed = false,
    closing: Promise<{ forced: boolean }> | undefined,
    gatt: DeviceGatt = g,
    subscribed = false;
  const commands = new Map<string, DeviceCharacteristic>(),
    responses = new Map<string, DeviceCharacteristic>(),
    listeners = new Map<string, EventListener>();
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const check = () => {
    if (closed || signal.aborted) throw new InputError("closed");
  };
  const disconnect = async () => {
    const native = gatt as DeviceGatt & { close?: () => Promise<void> };
    if (native.close) await native.close();
    else gatt.disconnect();
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    signal.removeEventListener("abort", abort);
    d.removeEventListener("gattserverdisconnected", lost);
    for (const [id, listener] of listeners)
      responses
        .get(id)
        ?.removeEventListener("characteristicvaluechanged", listener);
    // Publish before native cleanup callbacks can reenter.
    return (closing = Promise.resolve().then(async () => {
      let forced = false;
      try {
        await disconnect();
      } catch {
        forced = true;
      }
      await Promise.allSettled([...pending]);
      try {
        await disconnect();
      } catch {
        forced = true;
      }
      if (gatt.connected) forced = true;
      if (!forced && owners.get(d.id) === owner) owners.delete(d.id);
      return { forced };
    }));
  };
  const abort = () => {
      void close();
    },
    lost = () => {
      if (!closed) fail(new InputError("closed"));
    };
  signal.addEventListener("abort", abort, { once: true });
  d.addEventListener("gattserverdisconnected", lost);
  const ready = track(
    Promise.resolve().then(async () => {
      check();
      gatt = await g.connect();
      check();
      for (const c of channels) {
        const service = await gatt.getPrimaryService(c.protocol.service);
        check();
        commands.set(c.id, await service.getCharacteristic(c.protocol.command));
        check();
        responses.set(
          c.id,
          await service.getCharacteristic(c.protocol.response),
        );
        check();
      }
    }),
  );
  void ready.catch(() => {});
  const writeChannel = (id: string, input: Uint8Array) =>
    track(
      Promise.resolve().then(async () => {
        await ready;
        check();
        const c = channels.find((c) => c.id === id);
        if (!c) throw new InputError("input");
        const value = bytes(input, c.protocol.maxWriteBytes),
          command = commands.get(id)!;
        if (
          !c.writeWithResponse &&
          command.properties?.writeWithoutResponse &&
          command.writeValueWithoutResponse
        )
          await command.writeValueWithoutResponse(value);
        else await command.writeValueWithResponse(value);
        check();
      }),
    );
  return {
    id: d.id,
    maxWriteBytes: Math.min(...channels.map((c) => c.protocol.maxWriteBytes)),
    ready,
    get closed() {
      return closed;
    },
    close,
    writeChannel,
    write: (input) => writeChannel(channels[0].id, input),
    unsubscribe() {
      return track(
        Promise.resolve().then(async () => {
          await ready;
          check();
          const active = [...listeners.keys()];
          for (const id of active)
            responses
              .get(id)!
              .removeEventListener(
                "characteristicvaluechanged",
                listeners.get(id)!,
              );
          listeners.clear();
          const results: PromiseSettledResult<unknown>[] = [];
          for (const id of active) {
            try {
              results.push({
                status: "fulfilled",
                value: await responses.get(id)!.stopNotifications(),
              });
            } catch (reason) {
              results.push({ status: "rejected", reason });
            }
          }
          subscribed = false;
          check();
          const failure = results.find((r) => r.status === "rejected");
          if (failure?.status === "rejected") throw failure.reason;
        }),
      );
    },
    subscribe(receive) {
      return track(
        Promise.resolve().then(async () => {
          await ready;
          check();
          if (subscribed) throw new InputError("busy");
          subscribed = true;
          for (const c of channels) {
            if (c.notify === false) continue;
            check();
            const response = responses.get(c.id)!;
            const listener: EventListener = () => {
              if (!closed && response.value) {
                try {
                  const v = response.value;
                  receive(
                    bytes(
                      new Uint8Array(v.buffer, v.byteOffset, v.byteLength),
                      c.protocol.maxNotifyBytes,
                      c.allowEmptyNotifications,
                    ),
                    undefined,
                    c.id,
                  );
                } catch (e) {
                  fail(e);
                }
              }
            };
            listeners.set(c.id, listener);
            response.addEventListener("characteristicvaluechanged", listener);
            await response.startNotifications();
            check();
          }
        }),
      );
    },
    read(serviceUuid, characteristicUuid, limits = {}) {
      const max = limits.maxBytes ?? 512;
      if (
        !Number.isSafeInteger(max) ||
        max < 1 ||
        max > 65536 ||
        (limits.allowEmpty !== undefined &&
          typeof limits.allowEmpty !== "boolean")
      )
        return Promise.reject(new InputError("input"));
      return track(
        Promise.resolve().then(async () => {
          await ready;
          check();
          const service = await gatt.getPrimaryService(serviceUuid);
          check();
          const characteristic =
            await service.getCharacteristic(characteristicUuid);
          check();
          const v = await characteristic.readValue();
          check();
          return bytes(
            new Uint8Array(v.buffer, v.byteOffset, v.byteLength),
            max,
            limits.allowEmpty,
          );
        }),
      );
    },
  };
}
/** Shared single-pair selected-device GATT link;uses the same multi-channel ownership/cleanup engine. */
export function openCommandGatt(
  options: {
    device?: DeviceHandle;
    expectedDeviceId: string;
    protocol: CommandGattProtocol;
    Error: GattError;
  },
  signal: AbortSignal,
  fail: (error?: unknown) => void,
): CommandGattLink {
  return openCommandGattChannels(
    { ...options, channels: [{ id: "default", protocol: options.protocol }] },
    signal,
    fail,
  );
}
