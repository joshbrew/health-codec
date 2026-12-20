import{connectStandardBle,standardBleProfiles,standardSensorProfiles}from'../../local/standard/index.js';
import type{StandardBleProfile,StandardBleBluetooth}from'../../local/standard/index.js';
import type{AndMedicalModel,AndMedicalOptions,AndMedicalReading,AndMedicalConnection}from'./types.js';
export type*from'./types.js';
const definitions=Object.freeze({
  'ua-651ble':Object.freeze({model:'ua-651ble',metric:'bloodPressure',profile:standardBleProfiles.bloodPressure}),
  'ua-656ble':Object.freeze({model:'ua-656ble',metric:'bloodPressure',profile:standardBleProfiles.bloodPressure}),
  'uc-352ble':Object.freeze({model:'uc-352ble',metric:'weight',profile:standardBleProfiles.weight}),
  'ut-201ble-a':Object.freeze({model:'ut-201ble-a',metric:'temperature',profile:standardSensorProfiles.temperature}),
});
/** Inert catalog of the explicitly documented SIG profile subset. These declarations do not identify firmware or authorize a device. */
export function getAndMedicalModel<const M extends AndMedicalModel>(model:M){
  if(!Object.hasOwn(definitions,model))throw new TypeError('Unsupported A&D model');return definitions[model];
}
/** Independent selected-model measurement acquisition over browser BLE or an explicitly initialized Capacitor/host facade.
 * Reads mandatory BP/weight feature values,then subscribes to final measurement indications only. No history query,time write or measurement-start command.
 * Delivery retains owned raw bytes and native SIG numbers/units/device-local time;all deadlines,ownership and backpressure use the shared standard BLE session.
 */
export async function connectAndMedical<const M extends AndMedicalModel>(model:M,options:AndMedicalOptions<M>):Promise<AndMedicalConnection<M>>{
  const selected=getAndMedicalModel(model),base:StandardBleProfile=selected.profile,expected=options.expectedDeviceId,onMeasurement=options.onMeasurement;
  if(expected!==undefined&&(typeof expected!=='string'||!expected.trim()||expected.length>256))throw new TypeError('Invalid A&D expected device ID');
  if(options.device&&expected!==undefined&&options.device.id!==expected)throw new TypeError('A&D device identity mismatch');
  if(typeof onMeasurement!=='function')throw new TypeError('A&D measurement callback required');
  const copy=(v:DataView)=>{if(v.byteLength>512)throw new RangeError('A&D characteristic exceeds local bound');return new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice();};
  const profile:StandardBleProfile={...base,decode(data,time,feature){const rawBytes=copy(data);return{...base.decode(data,time,feature),rawBytes};},
    ...(base.feature?{feature:{characteristic:base.feature.characteristic,decode(data){const rawBytes=copy(data);return{...base.feature!.decode(data),rawBytes};}}}:{})};
  const original=options.bluetooth??(typeof navigator==='undefined'?undefined:(navigator as Navigator&{bluetooth?:StandardBleBluetooth}).bluetooth);
  // Preserve secure-context checks when the browser transport is implicit. Explicit native facades are host-owned.
  if(!options.device&&!options.bluetooth&&globalThis.isSecureContext!==true)throw new Error('A&D BLE requires a secure browser or explicit transport');
  const bluetooth=original?{requestDevice:async(input:Parameters<StandardBleBluetooth['requestDevice']>[0])=>{const device=await original.requestDevice(input);if(expected!==undefined&&device.id!==expected)throw new TypeError('A&D device identity mismatch');return device;}}:undefined;
  const transport=options.transport??(options.bluetooth as StandardBleBluetooth&{transport?:string})?.transport??(options.device as {transport?:string}|undefined)?.transport;
  const connection=await connectStandardBle({...options,transport,bluetooth,profiles:[profile],onMeasurement:reading=>onMeasurement({...reading,model}as AndMedicalReading<M>)});
  return{model,source:connection.source,deviceName:connection.deviceName,feature:connection.features[profile.id]as AndMedicalConnection<M>['feature'],get closed(){return connection.closed;},readAttribute:uuid=>connection.readAttribute(profile.id,uuid),close:()=>connection.close()};
}
