/** Registry only; hardware definitions live in their individual integration folders. */
import type {DeviceProfile} from './profile-types.js';
export type * from './profile-types.js';
import {text} from './profile-helpers.js';
import {profile as nrf5xProfile} from '../../integrations/nrf5x/profile.js';
import {profile as nrf5xSingleendedProfile} from '../../integrations/nrf5x-singleended/profile.js';
import {profile as freeeeg16Profile} from '../../integrations/freeeeg16/profile.js';
import {profile as freeeeg32Profile} from '../../integrations/freeeeg32/profile.js';
import {profile as freeeeg32OpticalProfile} from '../../integrations/freeeeg32-optical/profile.js';
import {profile as freeeeg128Profile} from '../../integrations/freeeeg128/profile.js';
import {profile as hegduinoProfile} from '../../integrations/hegduino/profile.js';
import {profile as hegduinoV1Profile} from '../../integrations/hegduino-v1/profile.js';
import {profile as cytonProfile} from '../../integrations/cyton/profile.js';
import {profile as cytonDaisyProfile} from '../../integrations/cyton-daisy/profile.js';
import {profile as cognixionOneProfile} from '../../integrations/cognixion-one/profile.js';
import {profile as statechangerProfile} from '../../integrations/statechanger/profile.js';
import {profile as peanutProfile} from '../../integrations/peanut/profile.js';
import {profile as blueberryProfile} from '../../integrations/blueberry/profile.js';
import {profile as blueberry2Profile} from '../../integrations/blueberry2/profile.js';
import {profile as espruinoProfile} from '../../integrations/espruino/profile.js';
import {profile as museProfile} from '../../integrations/muse/profile.js';
import {profile as ganglionProfile} from '../../integrations/ganglion/profile.js';
import {profile as ads131m08Profile} from '../../integrations/ads131m08/profile.js';
import {profile as arduinoAdsProfile} from '../../integrations/arduino-ads/profile.js';
import {profile as max3010xProfile} from '../../integrations/max3010x/profile.js';
import {profile as mpu6050Profile} from '../../integrations/mpu6050/profile.js';
import {profile as bme280Profile} from '../../integrations/bme280/profile.js';
const profiles:Record<string,DeviceProfile>={
  'nrf5x':nrf5xProfile,
  'nrf5x-singleended':nrf5xSingleendedProfile,
  'freeeeg16':freeeeg16Profile,
  'freeeeg32':freeeeg32Profile,
  'freeeeg32-optical':freeeeg32OpticalProfile,
  'freeeeg128':freeeeg128Profile,
  'hegduino':hegduinoProfile,
  'hegduino-v1':hegduinoV1Profile,
  'cyton':cytonProfile,
  'cyton-daisy':cytonDaisyProfile,
  'cognixion-one':cognixionOneProfile,
  'statechanger':statechangerProfile,
  'peanut':peanutProfile,
  'blueberry':blueberryProfile,
  'blueberry2':blueberry2Profile,
  'espruino':espruinoProfile,
  'muse':museProfile,
  'ganglion':ganglionProfile,
  'ads131m08':ads131m08Profile,
  'arduino-ads':arduinoAdsProfile,
  'max3010x':max3010xProfile,
  'mpu6050':mpu6050Profile,
  'bme280':bme280Profile
};

/** Plain object registry, independent protocol code, no vendor SDK/runtime dependency. */
export const deviceProfiles: Readonly<Record<string, DeviceProfile>> = Object.freeze(profiles);

export function getDeviceProfile(id: string): DeviceProfile { if (!Object.hasOwn(deviceProfiles, id)) throw new TypeError(`Unknown device profile: ${id}`); return deviceProfiles[id]; }

export function encodeEspruinoCommand(command: string): Uint8Array {
  if (command.includes('\n') || command.includes('\r') || command.length > 4096) throw new TypeError('Expected one Espruino command, at most 4096 characters');
  return text(`\x10${command}\n`);
}
