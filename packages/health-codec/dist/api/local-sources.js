// src/api/local-sources.ts
import { standardBleDevice } from "./local-standard-ble.js";
import { profileBleDevice } from "./local-profile-ble.js";
import { profileSerialDevice } from "./local-profile-serial.js";
import { polarDevice, polarPpiDevice } from "../integrations/polar/bluetooth-device.js";
import { wearDevice } from "../local/wear/device.js";
export {
  polarDevice,
  polarPpiDevice,
  profileBleDevice,
  profileSerialDevice,
  standardBleDevice,
  wearDevice
};
