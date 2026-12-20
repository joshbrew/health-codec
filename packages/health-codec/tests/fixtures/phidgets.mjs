export const source = {
  targetUserId: "fixture-owner",
  connectionId: "bridge-session",
  deviceId: "selected-bridge",
  transport: "phidgets-network",
};
export const address = {
  deviceSerialNumber: 123456,
  hubPort: 0,
  channel: 0,
  isHubPortDevice: false,
};
export function phidgetFixture(kind = "VoltageRatioInput") {
  const state = {
    loads: 0,
    connections: [],
    channels: [],
    configured: [],
    opening: undefined,
    wrongAddress: false,
    roundInterval: false,
    foreignConnection: false,
  };
  class Connection {
    connected = false;
    deleted = false;
    closeCalls = 0;
    onDisconnect = null;
    onError = null;
    constructor(uri = "usb", options = {}) {
      this.uri = uri;
      this.name = options.name ?? "usb-fixture";
      state.connections.push(this);
    }
    async connect(retry) {
      this.retry = retry;
      this.connected = true;
    }
    close() {
      this.closeCalls++;
      this.connected = false;
    }
    delete() {
      this.deleted = true;
    }
  }
  class Channel {
    attached = false;
    isOpen = false;
    connection = null;
    channelClassName = `Phidget${kind}`;
    deviceID = 0x123;
    deviceVersion = 101;
    deviceName = "Synthetic Phidget";
    channelName = "Synthetic input";
    channelSubclass = kind === "VoltageRatioInput" ? 0x41 : 1;
    deviceSerialNumber = -1;
    hubPort = -1;
    channel = -1;
    isHubPortDevice = false;
    dataInterval = 8;
    minDataInterval = 1;
    maxDataInterval = 1000;
    bridgeEnabled = false;
    bridgeGain = 1;
    sensorType = 0;
    voltageRatioChangeTrigger = 0;
    voltageChangeTrigger = 0;
    currentChangeTrigger = 0;
    temperatureChangeTrigger = 0;
    pressureChangeTrigger = 0;
    accelerationChangeTrigger = 0;
    magneticFieldChangeTrigger = 0;
    sensorValueChangeTrigger = 0;
    onError = null;
    onDetach = null;
    onVoltageRatioChange = null;
    onVoltageChange = null;
    onSensorChange = null;
    onCurrentChange = null;
    onTemperatureChange = null;
    onPressureChange = null;
    onAccelerationChange = null;
    onAngularRateUpdate = null;
    onMagneticFieldChange = null;
    onSpatialData = null;
    onAlgorithmData = null;
    closeCalls = 0;
    constructor() {
      state.channels.push(this);
    }
    setDeviceSerialNumber(v) {
      this.deviceSerialNumber = v;
    }
    setHubPort(v) {
      this.hubPort = v;
    }
    setChannel(v) {
      this.channel = v;
    }
    setIsHubPortDevice(v) {
      this.isHubPortDevice = v;
    }
    async open() {
      if (state.opening) await state.opening;
      this.attached = true;
      this.isOpen = true;
      this.connection = state.foreignConnection ? {} : state.connections.at(-1);
      if (state.wrongAddress) this.deviceSerialNumber++;
    }
    async close() {
      this.closeCalls++;
      this.attached = false;
      this.isOpen = false;
    }
    async setDataInterval(v) {
      this.dataInterval = state.roundInterval ? v + 1 : v;
      state.configured.push(["interval", v]);
    }
    async setBridgeEnabled(v) {
      this.bridgeEnabled = v;
      state.configured.push(["bridgeEnabled", v]);
    }
    async setBridgeGain(v) {
      this.bridgeGain = v;
      state.configured.push(["bridgeGain", v]);
    }
    async setSensorType(v) {
      this.sensorType = v;
      state.configured.push(["sensorType", v]);
    }
    async setVoltageRatioChangeTrigger(v) {
      this.voltageRatioChangeTrigger = v;
    }
    async setVoltageChangeTrigger(v) {
      this.voltageChangeTrigger = v;
    }
    async setCurrentChangeTrigger(v) {
      this.currentChangeTrigger = v;
    }
    async setTemperatureChangeTrigger(v) {
      this.temperatureChangeTrigger = v;
    }
    async setPressureChangeTrigger(v) {
      this.pressureChangeTrigger = v;
    }
    async setAccelerationChangeTrigger(v) {
      this.accelerationChangeTrigger = v;
    }
    async setMagneticFieldChangeTrigger(v) {
      this.magneticFieldChangeTrigger = v;
    }
    async setSensorValueChangeTrigger(v) {
      this.sensorValueChangeTrigger = v;
    }
    async zeroGyro() {
      this.zeroed = true;
    }
  }
  const sdk = { [kind]: Channel, NetworkConnection: Connection };
  return {
    state,
    sdk,
    options: {
      profile: "phidget22-js-3.26.1",
      source: { ...source, connectionId: `bridge-${kind}` },
      address: { ...address },
      sdk: () => {
        state.loads++;
        return sdk;
      },
      connection: { kind: "network", uri: "phid://127.0.0.1:5661" },
      configuration: { dataIntervalMs: 8 },
      timeoutMs: 200,
      closeTimeoutMs: 100,
    },
    channel: () => state.channels.at(-1),
    connection: () => state.connections.at(-1),
  };
}
