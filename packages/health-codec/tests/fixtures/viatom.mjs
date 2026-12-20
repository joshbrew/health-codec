export const source = {
  targetUserId: "fixture-owner",
  connectionId: "viatom-session",
  deviceId: "selected-oximeter",
  transport: "ble",
};
// Independent bit-by-bit fixture CRC,not imported from the implementation.
export function crc(bytes) {
  let value = 0;
  for (const byte of bytes)
    for (let bit = 7; bit >= 0; bit--) {
      const top = value >> 7;
      value = (value << 1) & 255;
      if (top ^ ((byte >> bit) & 1)) value ^= 7;
    }
  return value;
}
export function reply(
  family,
  command,
  sequence,
  payload,
  status = family === "oxy" ? 0 : 1,
) {
  const raw = new Uint8Array(8 + payload.length);
  raw.set([
    family === "oxy" ? 85 : 165,
    family === "oxy" ? status : command,
    (family === "oxy" ? status : command) ^ 255,
    family === "oxy" ? sequence & 255 : status,
    family === "oxy" ? sequence >> 8 : sequence,
    payload.length & 255,
    payload.length >> 8,
  ]);
  raw.set(payload, 7);
  raw[raw.length - 1] = crc(raw.slice(0, -1));
  return raw;
}
export function info(family = "oxy2") {
  if (family === "oxy")
    return new TextEncoder().encode(
      JSON.stringify({
        SN: "SYNTHETIC",
        SoftwareVer: "test",
        FileVer: 3,
        HardwareVer: "synthetic",
        BranchCode: "synthetic",
        CurTIME: "2026-01-02,03:04:05",
        CurBAT: "85%",
        CurBatState: 0,
        FileList: "[20260102030405]",
        Future: { value: 2 },
      }) + "\0",
    );
  const b = new Uint8Array(60),
    d = new DataView(b.buffer);
  b[0] = 65;
  b.set([0, 5, 0, 1], 1);
  b.set([1, 0, 0, 0], 5);
  b.set(new TextEncoder().encode("SYNTH001"), 9);
  b[17] = 1;
  d.setUint16(18, 4, true);
  d.setUint16(20, 4, true);
  b.set([1, 0], 22);
  d.setUint16(24, 2026, true);
  b.set([1, 2, 3, 4, 5], 26);
  d.setUint16(31, 512, true);
  b[37] = 9;
  b.set(new TextEncoder().encode("SYNTHETIC"), 38);
  return b;
}
export function live(family = "oxy2", command = 4) {
  if (family === "oxy2") {
    const b = new Uint8Array(30),
      d = new DataView(b.buffer);
    d.setUint32(0, 123, true);
    b.set([2, 1, 97, 15, 65, 0, 128, 23, 0, 85], 4);
    d.setUint32(20, 0xffffffff, true);
    d.setUint16(24, 4, true);
    b.set([10, 156, 246, 20], 26);
    return b;
  }
  if (command === 23) {
    const b = new Uint8Array(12),
      d = new DataView(b.buffer);
    b[0] = 97;
    d.setUint16(1, 511, true);
    d.setUint32(3, 0xffffffff, true);
    b.set([85, 0, 23, 15, 1], 7);
    return b;
  }
  const b = new Uint8Array(16),
    d = new DataView(b.buffer);
  b[0] = 97;
  d.setUint16(1, 65, true);
  b.set([85, 0, 15, 2], 3);
  d.setUint16(10, 4, true);
  b.set([10, 156, 246, 20], 12);
  return b;
}
export function recording(
  family = "oxy2",
  { width = 3, checksum = true, duplicate = false } = {},
) {
  if (family === "oxy") {
    const samples = duplicate
        ? [
            [97, 65, 2, 128],
            [97, 65, 2, 128],
            [0, 65535, 255, 96],
            [0, 65535, 255, 96],
          ]
        : [
            [97, 65, 2, 128],
            [0, 65535, 255, 96],
          ],
      b = new Uint8Array(40 + samples.length * 5),
      d = new DataView(b.buffer);
    b[0] = 3;
    d.setUint16(2, 2024, true);
    b.set([2, 29, 23, 59, 58], 4);
    d.setUint32(9, b.length, true);
    d.setUint16(13, 8, true);
    d.setUint16(15, 7, true);
    b.set([96, 90, 3, 2, 1], 17);
    d.setUint16(22, 4, true);
    b[24] = 2;
    b[25] = 255;
    d.setUint32(26, 0xffffffff, true);
    samples.forEach((v, i) => {
      const p = 40 + i * 5;
      b[p] = v[0];
      d.setUint16(p + 1, v[1], true);
      b[p + 3] = v[2];
      b[p + 4] = v[3];
    });
    return b;
  }
  const b = new Uint8Array(10 + width * 2 + 48),
    d = new DataView(b.buffer);
  b.set([1, 3, 0, 0, 0, 0, 0, 0, 4, 0]);
  let p = 10;
  b.set(width === 3 ? [97, 65, 195, 255, 255, 128] : [97, 65, 255, 255], p);
  const t = 10 + width * 2;
  d.setUint32(t + 4, 0xda5a1248, true);
  d.setUint32(t + 8, 1700000000, true);
  d.setUint32(t + 12, 2, true);
  b[t + 16] = 4;
  b[t + 17] = width === 2 ? 0 : 1;
  b[t + 18] = width;
  d.setUint16(t + 32, 7, true);
  b.set([96, 90, 3, 2, 1], t + 34);
  d.setUint16(t + 39, 4, true);
  b[t + 41] = 2;
  b[t + 42] = 255;
  d.setUint32(t + 43, 0xffffffff, true);
  b[t + 47] = 65;
  let sum = 0;
  for (let i = 0; i < t; i++) sum += b[i];
  d.setUint32(t, checksum ? sum : sum + 1, true);
  return b;
}
export function fixture(
  family = "oxy2",
  {
    fragment = 3,
    status,
    wrongSerial = false,
    badCrc = false,
    hold = false,
    respond,
    decodeRequest,
    encodeResponse,
  } = {},
) {
  const calls = [],
    state = { closeCalls: 0, notifications: undefined, held: undefined },
    pending = [];
  let receive,
    closed = false;
  const link = {
    id: "selected",
    ready: Promise.resolve(),
    maxWriteBytes: 20,
    get closed() {
      return closed;
    },
    async subscribe(fn) {
      receive = fn;
      state.notifications = fn;
    },
    async write(bytes) {
      calls.push(Array.from(bytes));
      pending.push(...bytes);
      if (pending.length < 7) return;
      const n = pending[5] | (pending[6] << 8);
      if (pending.length < 8 + n) return;
      const packet = Uint8Array.from(pending.splice(0)),
        cmd = packet[1],
        seq = family === "oxy" ? packet[3] | (packet[4] << 8) : packet[4];
      let body =
        cmd === 20 || cmd === 225
          ? info(family)
          : cmd === 0
            ? Uint8Array.from({ length: 40 }, (_, i) => i)
            : cmd === 228
              ? Uint8Array.of(3, 85, 0x34, 0x12)
              : live(family, cmd);
      if (wrongSerial && (cmd === 20 || cmd === 225))
        body = info(family === "oxy" ? "oxy2" : "oxy");
      const custom = respond?.({
        family,
        command: cmd,
        sequence: seq,
        payload: decodeRequest
          ? decodeRequest(cmd, packet.slice(7, -1))
          : packet.slice(7, -1),
        body,
      });
      if (custom?.noReply) return;
      if (custom?.payload) body = custom.payload;
      else if (custom instanceof Uint8Array) body = custom;
      if (encodeResponse) body = encodeResponse(cmd, body);
      const r = reply(family, cmd, seq, body, custom?.status ?? status);
      if (badCrc) r[r.length - 1] ^= 1;
      const emit = () => {
        for (let i = 0; i < r.length; i += fragment)
          receive(r.slice(i, i + fragment));
      };
      if (hold) state.held = emit;
      else emit();
    },
    async read() {
      return new Uint8Array(0);
    },
    async close() {
      state.closeCalls++;
      closed = true;
      return { forced: false };
    },
  };
  return {
    link,
    calls,
    state,
    options: {
      family,
      source,
      expectedDeviceId: "selected",
      expectedSerial: "SYNTHETIC",
      waveform: true,
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}

/** Structural Web Bluetooth/Capacitor-compatible selected-device facade. */
export function gattFixture(family = "oxy2", protocol, options = {}) {
  const f = options.peer ?? fixture(family, options),
    device = new EventTarget(),
    response = new EventTarget(),
    requested = [];
  let connected = false;
  Object.assign(response, {
    startNotifications: async () => {
      await f.link.subscribe((bytes) => {
        response.value = new DataView(
          bytes.buffer,
          bytes.byteOffset,
          bytes.length,
        );
        response.dispatchEvent(new Event("characteristicvaluechanged"));
      });
    },
    stopNotifications: async () => {},
    readValue: async () => new DataView(new ArrayBuffer(0)),
    writeValueWithResponse: async () => {},
  });
  const command = {
    ...response,
    writeValueWithResponse: (bytes) => f.link.write(bytes),
    writeValueWithoutResponse: (bytes) => f.link.write(bytes),
  };
  // Some reviewed radios expose one duplex characteristic for command and notifications.
  if (protocol.command === protocol.response)
    Object.assign(response, {
      writeValueWithResponse: (bytes) => f.link.write(bytes),
      writeValueWithoutResponse: (bytes) => f.link.write(bytes),
    });
  const gatt = {
    get connected() {
      return connected;
    },
    async connect() {
      connected = true;
      return gatt;
    },
    disconnect() {
      connected = false;
    },
    async getPrimaryService(uuid) {
      requested.push(uuid);
      if (uuid !== protocol.service) throw Error("service");
      return {
        async getCharacteristic(id) {
          requested.push(id);
          if (id === protocol.command)
            return protocol.command === protocol.response ? response : command;
          if (id === protocol.response) return response;
          throw Error("characteristic");
        },
      };
    },
  };
  Object.assign(device, {
    id: "selected",
    name: "Synthetic O2",
    transport: "capacitor-bluetooth-le",
    gatt,
  });
  const { openLink, ...rest } = f.options;
  return { ...f, device, requested, options: { ...rest, device } };
}
