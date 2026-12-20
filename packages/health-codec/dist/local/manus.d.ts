/** Inert SDK data tools and selected common data definition. No vendor SDK or native/backend loader. */
export { manusEnums, manusLimits, manusSdkVersion } from '../integrations/manus/constants.js';
export { decodeManusStruct, manusFingerPowers, ManusDataError } from '../integrations/manus/reader.js';
export type { ManusDecodeOptions, ManusStructRecord } from '../integrations/manus/reader.js';
export type { ManusSdk, ManusSdkTypes, ManusStructName, ManusFingerPowers } from '../integrations/manus/types.js';
export type { ManusNativePayloads, ManusNativeStream, ManusNativeRecord, ManusNativeConnectionInfo, ManusNativeClose } from '../integrations/manus/native-types.js';
export { decodeManusNativeRecord, decodeManusNativeConnection, decodeManusNativeClose } from '../integrations/manus/native-reader.js';
export { manusDevice, ManusDeviceError } from '../integrations/manus/device.js';
export type { ManusHost, ManusDeviceOptions, ManusSelection, ManusGloveSelection, ManusGloveStream, ManusGloveSamples, ManusActivity, ManusActivityRequest, ManusCloseResult } from '../integrations/manus/device-types.js';
export { decodeManusStopReceipt, decodeManusHapticsStatus, decodeManusVibrationReceipt } from '../integrations/manus/native-haptics.js';
export type { ManusStopReceipt, ManusVibrationReceipt, ManusHapticsStatus } from '../integrations/manus/native-haptics.js';
export { ManusHostCommandError } from '../integrations/manus/commands.js';
export type { ManusHapticAuthorization, ManusHapticsSetup, ManusOutputRequest, ManusStopRequest, ManusStatusRequest, ManusCommandContext, ManusOutputContext, ManusStopContext, ManusHapticsHost } from '../integrations/manus/device-types.js';
