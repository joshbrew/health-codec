export const ts = 1700000000123;
export const vec = { x: 1.25, y: -2, z: 3 };
export const g1 = {
  type: "RAW_DATA",
  ts,
  data: {
    handSide: "RIGHT",
    thumb: {
      accelerometer: vec,
      gyroscope: { x: 4, y: 5, z: 6 },
      timeOfFlight: { distance: 77 },
    },
    index: null,
    extension: { notRemoved: true },
  },
};
export const pro = {
  type: "RAW_DATA_TD_PRO",
  ts,
  data: {
    handSide: "LEFT",
    annular: { accelerometer: vec, gyroscope: vec },
    pinky: { accelerometer: null },
    palm: { gyroscope: vec },
  },
};
export const analog = {
  type: "RAW_SENSOR_ON_MASK",
  ts,
  data: {
    handSide: "RIGHT",
    thumb: {
      ntcTemperatureRaw: 101,
      ntcTemperatureConverted: 32.25,
      forceSensingRaw: 99,
      forceSensingConverted: 0.75,
    },
  },
};
export const tracking = {
  type: "TRACKING_BENDING_G2",
  ts,
  data: {
    handSide: "LEFT",
    wrist: { quaternion: { x: 0, y: 0, z: 0, w: 1 } },
    thumb: { closure: 0.25, abduction: 0.75 },
    annular: { closure: 0.4 },
    palm: { abduction: 0.1 },
    future: { extra: 2 },
  },
};
export const status = {
  type: "WA_STATUS",
  ts,
  data: {
    status: "RUNNING",
    version: "fixture",
    statusCode: 0,
    errorDesc: "café Ω 😀",
    warningCode: 102,
    warningDesc: "weak",
    actuationsEnabled: true,
    connectionType: "BLE",
    autoconnection: true,
    trackingPlayback: false,
    rawDataLog: false,
    sensorOnMask: true,
    connectedDevices: [{ handSide: "LEFT", macAddress: "fixture-left" }],
    extra: 13,
  },
};
export const deviceStatus = {
  type: "DEVICES_STATUS",
  ts,
  data: {
    devices: [
      {
        macAddress: "fixture-right",
        handSide: "RIGHT",
        batteryLevel: 52,
        charging: false,
        thimbles: [
          { id: "THUMB", connected: true, statusCode: 0, errorDesc: "" },
        ],
      },
    ],
  },
};
export const proStatus = {
  type: "WEART_TD_PRO_STATUS",
  ts,
  data: {
    devices: [
      {
        macAddress: "fixture-left",
        handSide: "LEFT",
        signalStrength: -45.5,
        sensorsCalibDate: "2026-11-03T12:13:14.123Z",
        master: {
          batteryLevel: 77,
          charging: false,
          chargeCompleted: false,
          connection: {
            bluetoothOn: true,
            bluetoothConnected: true,
            wifiOn: false,
            wifiConnected: false,
            usbConnected: false,
          },
          imuFault: false,
          adcFault: false,
          buttonPushed: true,
        },
        nodes: [
          {
            id: "ANNULAR",
            connected: true,
            imuFault: false,
            adcFault: true,
            tofFault: true,
          },
        ],
      },
    ],
  },
};
export const jsonFixtures = [
  g1,
  pro,
  analog,
  tracking,
  status,
  { ...status, type: "MW_STATUS" },
  deviceStatus,
  proStatus,
];
export const commands = [
  { type: "StartFromClient", tracking: "DEFAULT" },
  {
    type: "StartFromClient",
    tracking: "WEART_HAND",
    clientType: "HealthCodec",
    clientVersion: "0.1.0",
  },
  ...[
    "StopFromClient",
    "StartCalibration",
    "StopCalibration",
    "exit",
    "disconnect",
  ].map((type) => ({ type })),
  ...[
    "RAW_DATA_ON",
    "RAW_DATA_OFF",
    "MW_GET_STATUS",
    "WA_GET_STATUS",
    "DEVICES_GET_STATUS",
  ].map((type) => ({ type, ts })),
  { type: "temperature", handSide: "LEFT", point: "THUMB", level: 0.25 },
  { type: "force", handSide: "RIGHT", point: "INDEX", force: [0.25, 0, 0] },
  {
    type: "texture",
    handSide: "RIGHT",
    point: "ANNULAR",
    index: 21,
    velocity: [0.5, 0, 0.125],
    volume: 75,
  },
  ...["stopTemperature", "stopForce", "stopTexture"].map((type) => ({
    type,
    handSide: "LEFT",
    point: "PALM",
  })),
];
