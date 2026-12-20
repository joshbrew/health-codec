export { standardBleDevice, type StandardBleSetup } from './local-standard-ble.js';
export { profileBleDevice, type ProfileBleSetup, type ProfileBleOptions } from './local-profile-ble.js';
export { profileSerialDevice, type ProfileSerialSetup } from './local-profile-serial.js';

export { polarDevice,polarPpiDevice } from '../integrations/polar/bluetooth-device.js';
export type { PolarSetup } from '../integrations/polar/bluetooth-device.js';

export { wearDevice } from '../integrations/wear-os/device.js';
export type { WearClient, WearSetup } from '../integrations/wear-os/device.js';
