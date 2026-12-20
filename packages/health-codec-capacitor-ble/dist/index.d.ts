import { type CapacitorBluetoothOptions } from 'health-codec/local/capacitor';
export { createCapacitorBluetooth } from 'health-codec/local/capacitor';
export type { CapacitorBleClient, CapacitorBluetooth, CapacitorBluetoothOptions } from 'health-codec/local/capacitor';
/** Uses the community plugin's serialized native wrapper; still requires explicit initialize(). */
export declare function createNativeBluetooth(options?: CapacitorBluetoothOptions): import("health-codec/local/capacitor").CapacitorBluetooth;
