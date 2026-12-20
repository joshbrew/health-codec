// Original synthetic six-characteristic peer;no SDK or radio is loaded.
const mendiProtocol = {
  characteristics: Object.fromEntries(
    ["frame", "sensor", "imu", "adc", "diagnostics", "calibration"].map(
      (kind, i) => [kind, `fc3eabb${i + 1}-c6c4-49e6-922a-6e551c455af5`],
    ),
  ),
};
let nextId = 0;
const toView = (bytes) => {
  const padded = Uint8Array.of(99, ...bytes, 99);
  return new DataView(padded.buffer, 1, bytes.length);
};
export function mendiGattFixture(o = {}) {
  const state = {
    connects: 0,
    disconnects: 0,
    starts: [],
    stops: [],
    reads: [],
    writes: [],
    withoutResponse: 0,
    connected: false,
  };
  const chars = new Map(),
    kindByUuid = new Map(
      Object.entries(mendiProtocol.characteristics).map(([k, v]) => [v, k]),
    );
  const emit = (kind, bytes) => {
    const char = chars.get(kind);
    char.value = toView(bytes);
    char.dispatchEvent(new Event("characteristicvaluechanged"));
  };
  for (const kind of Object.keys(mendiProtocol.characteristics)) {
    const c = new EventTarget();
    c.properties = { writeWithoutResponse: true };
    c.startNotifications = async () => {
      state.starts.push(kind);
      await o.onStart?.(kind, { emit, state });
      return c;
    };
    c.stopNotifications = async () => {
      state.stops.push(kind);
      await o.onStop?.(kind);
      return c;
    };
    c.readValue = async () => {
      state.reads.push(kind);
      await o.onRead?.(kind);
      return toView(o.values?.[kind] ?? []);
    };
    c.writeValueWithResponse = async (bytes) => {
      state.writes.push({ kind, bytes: [...bytes] });
      await o.onWrite?.(kind, bytes, { emit, state });
    };
    c.writeValueWithoutResponse = async () => {
      state.withoutResponse++;
    };
    chars.set(kind, c);
  }
  for (const [name, uuid, value] of [
    [
      "firmware",
      "00002a26-0000-1000-8000-00805f9b34fb",
      o.firmware ?? "fixture-v4",
    ],
    [
      "hardware",
      "00002a27-0000-1000-8000-00805f9b34fb",
      o.hardware ?? "fixture-hw",
    ],
  ]) {
    chars.set(uuid, {
      readValue: async () => {
        state.reads.push(name);
        await o.onRead?.(name);
        return toView(new TextEncoder().encode(value));
      },
    });
  }
  const device = new EventTarget();
  device.id = o.id ?? "mendi-synthetic-" + ++nextId;
  device.name = "Fixture";
  const gatt = {
    get connected() {
      return state.connected;
    },
    async connect() {
      state.connects++;
      await o.onConnect?.();
      state.connected = true;
      return gatt;
    },
    disconnect() {
      state.disconnects++;
      state.connected = false;
    },
    async getPrimaryService() {
      return {
        getCharacteristic: async (uuid) => {
          const key = kindByUuid.get(uuid) ?? uuid;
          if (o.missing === key || !chars.has(key))
            throw Error("fixture missing characteristic");
          return chars.get(key);
        },
      };
    },
  };
  device.gatt = gatt;
  const options = {
    device,
    expected: {
      deviceId: device.id,
      firmware: "fixture-v4",
      hardware: "fixture-hw",
    },
    source: {
      targetUserId: "synthetic-owner",
      connectionId: device.id + "-session",
    },
    clock: () => 123.5,
    timeoutMs: 300,
    closeTimeoutMs: 30,
    onReading: () => {},
    ...o.options,
  };
  return {
    device,
    gatt,
    state,
    chars,
    emit,
    options,
    lose() {
      state.connected = false;
      device.dispatchEvent(new Event("gattserverdisconnected"));
    },
  };
}
