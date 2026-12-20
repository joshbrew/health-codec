// src/index.ts
import { BleClient } from "@capacitor-community/bluetooth-le";
import { createCapacitorBluetooth } from "health-codec/local/capacitor";
import { createCapacitorBluetooth as createCapacitorBluetooth2 } from "health-codec/local/capacitor";
function createNativeBluetooth(options) {
  return createCapacitorBluetooth(BleClient, options);
}
export {
  createCapacitorBluetooth2 as createCapacitorBluetooth,
  createNativeBluetooth
};
