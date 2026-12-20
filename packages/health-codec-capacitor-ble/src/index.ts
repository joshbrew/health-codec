import { BleClient } from '@capacitor-community/bluetooth-le';
import { createCapacitorBluetooth, type CapacitorBluetoothOptions } from 'health-codec/local/capacitor';
export { createCapacitorBluetooth } from 'health-codec/local/capacitor';
export type { CapacitorBleClient, CapacitorBluetooth, CapacitorBluetoothOptions } from 'health-codec/local/capacitor';
/** Uses the community plugin's serialized native wrapper; still requires explicit initialize(). */
export function createNativeBluetooth(options?: CapacitorBluetoothOptions) { return createCapacitorBluetooth(BleClient, options); }
