/** Optional Atom runtime only. Import Wave from health-codec/local/airthings separately. */
export { AirthingsError } from '../../integrations/airthings/error.js';
export { airthingsAtomDevice } from '../../integrations/airthings/atom-device.js';
export type { AirthingsAtomRoutes, AirthingsAtomDeviceDefinition } from '../../integrations/airthings/atom-device.js';
export { connectAirthingsAtom } from '../../integrations/airthings/atom-client.js';
export { airthingsAtomModels, airthingsAtomUuids, airthingsAtomProfile, encodeAirthingsAtomRequest, airthingsAtomAssembler, decodeAirthingsAtomCurrent, decodeAirthingsAtomConnectivity } from '../../integrations/airthings/atom-codec.js';
export type * from '../../integrations/airthings/atom-types.js';
