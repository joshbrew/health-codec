import{defineHealthDevice,healthReading}from'../../api/index.js';
import{configured}from'../../api/configured.js';
import type{createIHealthDataClient}from'./cloud/client.js';import type{IHealthQuery}from'./cloud/types.js';
/** Account-bound cloud getters. Native provider units/fields are retained with credential-stripped page envelopes on raw.
 * .api exposes all ten measurement families,pagination and profile;food/sport remain explicit native routes.
 * Construction/start do not login,refresh,schedule polling or choose another participant. Configure a verified host grant first.
 */
export function iHealthDevice(client:ReturnType<typeof createIHealthDataClient>){return defineHealthDevice({...configured('ihealth',client),
 /** Next selected BP page;HP/LP/HR,arrhythmia/source/time metadata stay native. BPUnit remains on raw. */
 async getBloodPressure(q:IHealthQuery={}){const p=await client.measurements('bloodPressure',q);return healthReading(p.records,p.raw);},
 /** Native weight and composition fields,including vendor's MuscaleValue spelling;units on raw. */
 async getWeight(q:IHealthQuery={}){const p=await client.measurements('weight',q);return healthReading(p.records,p.raw);},
 async getGlucose(q:IHealthQuery={}){const p=await client.measurements('glucose',q);return healthReading(p.records,p.raw);},
 async getOxygenSaturation(q:IHealthQuery={}){const p=await client.measurements('oxygenSaturation',q);return healthReading(p.records,p.raw);},
 async getActivity(q:IHealthQuery={}){const p=await client.measurements('activity',q);return healthReading(p.records,p.raw);},
 /** Source sleep summary;Awaken/FallSleep/HoursSlept fields are not relabeled as inferred stages. */
 async getSleep(q:IHealthQuery={}){const p=await client.measurements('sleep',q);return healthReading(p.records,p.raw);},
 async getNutrition(q:IHealthQuery={}){const p=await client.measurements('food',q);return healthReading(p.records,p.raw);},
 async getTemperature(q:IHealthQuery={}){const p=await client.measurements('temperature',q);return healthReading(p.records,p.raw);},
 async getHeartRate(q:IHealthQuery={}){const p=await client.measurements('heartRate',q);return healthReading(p.records,p.raw);},
 async getProfile(q:{readonly locale?:IHealthQuery['locale']}={}){const p=await client.profile(q);return healthReading(p,p);},
});}
