// src/transports/bluetooth/command-gatt.ts
var owners = /* @__PURE__ */ new Map();
function openCommandGattChannels(input, signal, fail) {
  const InputError = input.Error;
  if (!Array.isArray(input.channels) || !input.channels.length || input.channels.length > 8)
    throw new InputError("input");
  const channels = input.channels.map((c) => ({
    ...c,
    protocol: { ...c.protocol }
  })), ids = /* @__PURE__ */ new Set();
  for (const c of channels) {
    const p = c.protocol;
    if (typeof c.id !== "string" || !c.id || c.id.length > 64 || ids.has(c.id) || [c.notify, c.writeWithResponse, c.allowEmptyNotifications].some(
      (v) => v !== void 0 && typeof v !== "boolean"
    ) || ["service", "command", "response"].some(
      (k) => typeof p[k] !== "string" || !p[k].length || p[k].length > 256
    ) || !Number.isSafeInteger(p.maxWriteBytes) || p.maxWriteBytes < 1 || p.maxWriteBytes > 512 || !Number.isSafeInteger(p.maxNotifyBytes) || p.maxNotifyBytes < 1 || p.maxNotifyBytes > 65536)
      throw new InputError("input");
    ids.add(c.id);
  }
  const bytes = (b, max, allowEmpty = false) => {
    if (!(b instanceof Uint8Array) || b.length < (allowEmpty ? 0 : 1) || b.length > max)
      throw new InputError("format");
    return b.slice();
  };
  const d = input.device, g = d?.gatt;
  if (!d || !g || d.id !== input.expectedDeviceId || g.connected || owners.has(d.id))
    throw new InputError("ownership");
  if (signal.aborted) throw new InputError("aborted");
  const owner = {}, pending = /* @__PURE__ */ new Set();
  owners.set(d.id, owner);
  let closed = false, closing, gatt = g, subscribed = false;
  const commands = /* @__PURE__ */ new Map(), responses = /* @__PURE__ */ new Map(), listeners = /* @__PURE__ */ new Map();
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const check = () => {
    if (closed || signal.aborted) throw new InputError("closed");
  };
  const disconnect = async () => {
    const native = gatt;
    if (native.close) await native.close();
    else gatt.disconnect();
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    signal.removeEventListener("abort", abort);
    d.removeEventListener("gattserverdisconnected", lost);
    for (const [id, listener] of listeners)
      responses.get(id)?.removeEventListener("characteristicvaluechanged", listener);
    return closing = Promise.resolve().then(async () => {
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
    });
  };
  const abort = () => {
    void close();
  }, lost = () => {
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
          await service.getCharacteristic(c.protocol.response)
        );
        check();
      }
    })
  );
  void ready.catch(() => {
  });
  const writeChannel = (id, input2) => track(
    Promise.resolve().then(async () => {
      await ready;
      check();
      const c = channels.find((c2) => c2.id === id);
      if (!c) throw new InputError("input");
      const value = bytes(input2, c.protocol.maxWriteBytes), command = commands.get(id);
      if (!c.writeWithResponse && command.properties?.writeWithoutResponse && command.writeValueWithoutResponse)
        await command.writeValueWithoutResponse(value);
      else await command.writeValueWithResponse(value);
      check();
    })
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
    write: (input2) => writeChannel(channels[0].id, input2),
    unsubscribe() {
      return track(
        Promise.resolve().then(async () => {
          await ready;
          check();
          const active = [...listeners.keys()];
          for (const id of active)
            responses.get(id).removeEventListener(
              "characteristicvaluechanged",
              listeners.get(id)
            );
          listeners.clear();
          const results = [];
          for (const id of active) {
            try {
              results.push({
                status: "fulfilled",
                value: await responses.get(id).stopNotifications()
              });
            } catch (reason) {
              results.push({ status: "rejected", reason });
            }
          }
          subscribed = false;
          check();
          const failure = results.find((r) => r.status === "rejected");
          if (failure?.status === "rejected") throw failure.reason;
        })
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
            const response = responses.get(c.id);
            const listener = () => {
              if (!closed && response.value) {
                try {
                  const v = response.value;
                  receive(
                    bytes(
                      new Uint8Array(v.buffer, v.byteOffset, v.byteLength),
                      c.protocol.maxNotifyBytes,
                      c.allowEmptyNotifications
                    ),
                    void 0,
                    c.id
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
        })
      );
    },
    read(serviceUuid, characteristicUuid, limits = {}) {
      const max = limits.maxBytes ?? 512;
      if (!Number.isSafeInteger(max) || max < 1 || max > 65536 || limits.allowEmpty !== void 0 && typeof limits.allowEmpty !== "boolean")
        return Promise.reject(new InputError("input"));
      return track(
        Promise.resolve().then(async () => {
          await ready;
          check();
          const service = await gatt.getPrimaryService(serviceUuid);
          check();
          const characteristic = await service.getCharacteristic(characteristicUuid);
          check();
          const v = await characteristic.readValue();
          check();
          return bytes(
            new Uint8Array(v.buffer, v.byteOffset, v.byteLength),
            max,
            limits.allowEmpty
          );
        })
      );
    }
  };
}
function openCommandGatt(options, signal, fail) {
  return openCommandGattChannels(
    { ...options, channels: [{ id: "default", protocol: options.protocol }] },
    signal,
    fail
  );
}
export {
  openCommandGatt,
  openCommandGattChannels
};
