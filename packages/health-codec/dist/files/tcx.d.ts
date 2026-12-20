/** One canonical TCX parser, with an isolated finite common handle. */
export { readTcx } from './health-xml.js';
export { tcxDevice } from '../integrations/tcx/device.js';
export type { HealthXmlInput, HealthXmlOptions, FitnessXmlEvent, FitnessXmlPoint } from './health-xml.js';
export type { TcxDeviceOptions, TcxRequest, TcxSession, TcxHeartRatePoint, TcxCadencePoint, TcxSpeedPoint, TcxPowerPoint } from '../integrations/tcx/device.js';
export { HealthImportError } from './binary.js';
