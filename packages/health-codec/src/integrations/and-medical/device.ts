import{callbackDevice}from'../../api/local.js';
import type{CallbackDeviceDefinition,LocalBufferOptions}from'../../api/local.js';
import{connectAndMedical,getAndMedicalModel}from'./client.js';
import type{AndMedicalModel,AndMedicalSetup,AndMedicalReading,AndMedicalMeasurement,AndMedicalConnection}from'./types.js';
type Metric<M extends AndMedicalModel>=M extends'uc-352ble'?'weight':M extends'ut-201ble-a'?'temperature':'bloodPressure';
type Routes<M extends AndMedicalModel>={[K in Metric<M>]:{select:(reading:AndMedicalReading<M>)=>AndMedicalMeasurement<M>}};
/** A dynamic model remains a union of real handles;it never promises every model's methods at once. */
export type AndMedicalDevice<M extends AndMedicalModel>=M extends AndMedicalModel?CallbackDeviceDefinition<AndMedicalSetup,AndMedicalConnection<M>,AndMedicalReading<M>,Routes<M>>:never;
/** Few-line selected A&D setup with only its real common getter/stream in type hints.
 * UA models:getBloodPressure;UC:getWeight;UT:getTemperature. Each consumes the next final indication,including uploaded stored readings when the device sends them.
 * Common data retains the native SIG measurement and exact bytes;raw includes model,source identity and receipt sequence. No polling,history-completeness or UTC claim.
 * .api.connection() exposes native feature/attribute reads;disconnect releases the shared owned BLE link.
 */
export function andMedicalDevice<const M extends AndMedicalModel>(model:M,bounds:LocalBufferOptions={}):AndMedicalDevice<M>{
  const selected=getAndMedicalModel(model);
  const routes={[selected.metric]:{select:(reading:AndMedicalReading<M>)=>reading.measurement}}as Routes<M>;
  return callbackDevice({id:'and-medical:'+model,transport:'bluetooth',...bounds,routes,
    connect:(input:AndMedicalSetup,events,signal)=>connectAndMedical(model,{...input,signal,onMeasurement:events.push,onError:events.fail,onDisconnect:()=>events.fail()}),
    retainedBytes:(reading:AndMedicalReading<M>)=>4096+reading.measurement.rawBytes.buffer.byteLength,
  })as AndMedicalDevice<M>;
}
