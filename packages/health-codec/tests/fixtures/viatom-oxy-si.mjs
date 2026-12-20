import { info, reply, crc, source } from "./viatom.mjs";
import { s3Payload } from "./viatom-oxy-s3.mjs";
import { viatomSiGatt } from "../../dist/local/viatom/oxy-si.js";
export function siPeer({
  model = "Si PO6",
  respond,
  maxWriteBytes = 20,
  ...settings
} = {}) {
  const requests = [],
    receivers = new Map(),
    state = { closeCalls: 0, receive: undefined },
    pending = [];
  let closed = false,
    pendingChannel;
  const emitRaw = (channel, bytes, time = 1234567890000) =>
    (receivers.get(channel) ?? ((b, t) => state.receive?.(b, t, channel)))(
      bytes,
      time,
    );
  const emit = (
    command,
    payload = s3Payload(command),
    {
      channel = "automatic",
      sequence = 201,
      status = channel === "classic" ? 0 : 1,
      fragment = 3,
      time,
    } = {},
  ) => {
    const b = reply(
      channel === "classic" ? "oxy" : "oxy2",
      command,
      sequence,
      payload,
      status,
    );
    for (let i = 0; i < b.length; i += fragment)
      emitRaw(channel, b.slice(i, i + fragment), time);
  };
  const acceptWrite = async (channel, bytes) => {
    if (!pending.length) pendingChannel = channel;
    if (pendingChannel !== channel) throw Error("interleaved request channels");
    pending.push(...bytes);
    if (pending.length < 7) return;
    const size = 8 + pending[5] + pending[6] * 256;
    if (pending.length < size) return;
    if (pending.length !== size) throw Error("request size");
    const wire = Uint8Array.from(pending.splice(0)),
      classic = wire[0] === 170,
      command = wire[1],
      sequence = classic ? wire[3] + 256 * wire[4] : wire[4];
    if (
      channel !== (classic ? "classic" : "automatic") ||
      wire[2] !== 255 - command ||
      crc(wire.slice(0, -1)) !== wire.at(-1)
    )
      throw Error("wrong characteristic or request frame");
    const q = { channel, command, sequence, payload: wire.slice(7, -1), wire };
    requests.push(q);
    const custom = respond?.(q);
    if (custom?.noReply) return;
    const payload =
      custom instanceof Uint8Array
        ? custom
        : (custom?.payload ??
          (command === 29 ? info("oxy2") : Uint8Array.of(7)));
    emit(command, payload, {
      channel: custom?.channel ?? channel,
      sequence: custom?.sequence ?? sequence,
      status: custom?.status ?? (classic ? 0 : 1),
      fragment: custom?.fragment ?? 3,
    });
  };
  const link = {
    id: "selected",
    ready: Promise.resolve(),
    maxWriteBytes,
    get closed() {
      return closed;
    },
    async subscribe(receive) {
      state.receive = receive;
    },
    write: (bytes) =>
      acceptWrite(
        pending.length
          ? pendingChannel
          : bytes[0] === 170
            ? "classic"
            : "automatic",
        bytes,
      ),
    async read() {
      return new Uint8Array();
    },
    async close() {
      closed = true;
      state.closeCalls++;
      return { forced: false };
    },
  };
  return {
    link,
    state,
    requests,
    emit,
    emitRaw,
    receivers,
    acceptWrite,
    options: {
      profile: "oxy-si-sdk139-plaintext",
      model,
      source,
      expectedDeviceId: "selected",
      expectedInfoPayload: info("oxy2"),
      responseCounter: "echo-request",
      openLink: () => link,
      timeoutMs: 200,
      closeTimeoutMs: 100,
      ...settings,
    },
  };
}
/** Independent two-service device facade:each write must use its true characteristic and each notify has its own event source. */
export function siGattFixture(
  peer = siPeer(),
  { connectWait, characteristicWait, notifyWait, missingChannel } = {},
) {
  const device = new EventTarget(),
    calls = [],
    responses = new Map(),
    listeners = new Map(),
    state = { connects: 0, disconnects: 0 },
    gatt = {
      connected: false,
      async connect() {
        state.connects++;
        if (connectWait) await connectWait;
        gatt.connected = true;
        return gatt;
      },
      disconnect() {
        state.disconnects++;
        gatt.connected = false;
      },
      async getPrimaryService(uuid) {
        const channel = Object.keys(viatomSiGatt).find(
          (k) => viatomSiGatt[k].service === uuid,
        );
        calls.push(["service", channel, uuid]);
        if (!channel || channel === missingChannel)
          throw Error("service absent");
        const protocol = viatomSiGatt[channel];
        return {
          async getCharacteristic(id) {
            calls.push(["characteristic", channel, id]);
            if (characteristicWait && channel === "automatic")
              await characteristicWait;
            if (id === protocol.command)
              return {
                properties: { write: true },
                writeValueWithResponse: (bytes) => {
                  calls.push(["write", channel, Array.from(bytes)]);
                  return peer.acceptWrite(channel, bytes);
                },
              };
            if (id !== protocol.response) throw Error("characteristic absent");
            const response = new EventTarget(),
              active = new Set();
            listeners.set(channel, active);
            const add = response.addEventListener.bind(response),
              remove = response.removeEventListener.bind(response);
            response.addEventListener = (kind, fn) => {
              active.add(fn);
              add(kind, fn);
            };
            response.removeEventListener = (kind, fn) => {
              active.delete(fn);
              remove(kind, fn);
            };
            Object.assign(response, {
              async startNotifications() {
                calls.push(["notify", channel]);
                peer.receivers.set(channel, (bytes) => {
                  response.value = new DataView(
                    bytes.buffer,
                    bytes.byteOffset,
                    bytes.byteLength,
                  );
                  response.dispatchEvent(
                    new Event("characteristicvaluechanged"),
                  );
                });
                if (notifyWait && channel === "automatic") await notifyWait;
              },
              async readValue() {
                return new DataView(new ArrayBuffer(0));
              },
            });
            responses.set(channel, response);
            return response;
          },
        };
      },
    };
  Object.assign(device, { id: "selected", gatt });
  return { peer, device, gatt, calls, responses, listeners, state };
}
