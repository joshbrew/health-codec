import type { DeviceProfile } from './profile-types.js';

// Each import names a packaged module. Worker messages can only select registered IDs.
const loaders = {
  'nrf5x': () => import('../../integrations/nrf5x/profile.js'),
  'nrf5x-singleended': () => import('../../integrations/nrf5x-singleended/profile.js'),
  'freeeeg16': () => import('../../integrations/freeeeg16/profile.js'),
  'freeeeg32': () => import('../../integrations/freeeeg32/profile.js'),
  'freeeeg32-optical': () => import('../../integrations/freeeeg32-optical/profile.js'),
  'freeeeg128': () => import('../../integrations/freeeeg128/profile.js'),
  'hegduino': () => import('../../integrations/hegduino/profile.js'),
  'hegduino-v1': () => import('../../integrations/hegduino-v1/profile.js'),
  'cyton': () => import('../../integrations/cyton/profile.js'),
  'cyton-daisy': () => import('../../integrations/cyton-daisy/profile.js'),
  'cognixion-one': () => import('../../integrations/cognixion-one/profile.js'),
  'statechanger': () => import('../../integrations/statechanger/profile.js'),
  'peanut': () => import('../../integrations/peanut/profile.js'),
  'blueberry': () => import('../../integrations/blueberry/profile.js'),
  'blueberry2': () => import('../../integrations/blueberry2/profile.js'),
  'espruino': () => import('../../integrations/espruino/profile.js'),
  'muse': () => import('../../integrations/muse/profile.js'),
  'ganglion': () => import('../../integrations/ganglion/profile.js'),
  'ads131m08': () => import('../../integrations/ads131m08/profile.js'),
  'arduino-ads': () => import('../../integrations/arduino-ads/profile.js'),
  'max3010x': () => import('../../integrations/max3010x/profile.js'),
  'mpu6050': () => import('../../integrations/mpu6050/profile.js'),
  'bme280': () => import('../../integrations/bme280/profile.js'),
} satisfies Record<string, () => Promise<{ profile: DeviceProfile }>>;

export const workerProfileIds = Object.freeze(Object.keys(loaders));

export async function loadWorkerProfile(id: string): Promise<DeviceProfile> {
  if (!Object.hasOwn(loaders, id)) throw new TypeError(`Unknown device profile: ${id}`);
  return (await loaders[id as keyof typeof loaders]()).profile;
}
