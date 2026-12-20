import {createHealthConnect,createHealthKit} from '../../local/health/client.js';
import {healthStoreDevice,healthStoreFields,healthStoreOptions,type HealthStoreDefinition,type HealthStoreProviderClient} from '../../api/health-store-profile.js';
import type {HealthProvider} from '../../local/health/types.js';
import type {OppoHealthOptions,OppoHealthRecords,OppoHealthMetric,OppoHealthProfile} from './types.js';

/** Observed OPPO/OHealth/HeyTap Health phone history. Explicit publisher/native-kind selection controls concrete getters.
 * Canonical native pages,clocks,units,source provenance and cursor/permission/cancellation rules survive;full native tools stay on .api.
 * Model/region/app pairing and read/write direction are separate from native store observation. No data,account,SDK,poller or radio starts implicitly.
 */
export function oppoHealthDevice<const P extends HealthProvider,const R extends OppoHealthRecords<P>>(input:OppoHealthOptions<P,R>):HealthStoreDefinition<HealthStoreProviderClient<P>,OppoHealthMetric<R>,R,OppoHealthProfile<P,R>>{
  const o=healthStoreOptions(input,['records']);
  const allowed={sleep:['sleep'],heartRate:['heartRate','restingHeartRate'],steps:['steps'],oxygenSaturation:['bloodOxygen'],activity:['exercise','activeEnergy','distance',...(o.provider==='health-connect'?['totalEnergy']:[])],weight:['bodyMass'],bodyComposition:['bodyFat','leanBodyMass'],respiration:['respiratoryRate'],hrv:[o.provider==='healthkit'?'hrvSdnn':'hrvRmssd'],temperature:['bodyTemperature','basalBodyTemperature',...(o.provider==='health-connect'?['skinTemperature']:[])]};
  const records=healthStoreFields(o.records,Object.keys(allowed));if(!Object.keys(records).length)throw new TypeError('Select observed OHealth/HeyTap native record types');
  for(const[key,value]of Object.entries(records))if(typeof value!=='string'||!allowed[key as keyof typeof allowed].includes(value))throw new TypeError('Invalid observed OPPO native record mapping');
  const{records:_records,...storeOptions}=o,client=o.provider==='healthkit'?createHealthKit(storeOptions):createHealthConnect(storeOptions);
  const metrics=Object.freeze([...new Set(Object.values(records))])as readonly OppoHealthMetric<R>[],selected=Object.freeze(records)as Readonly<R>;
  const profile:OppoHealthProfile<P,R>=Object.freeze({kind:'shared-health-store-contract',brand:'OPPO / OHealth / HeyTap Health',provider:o.provider as P,originAppIds:client.originAppIds,records:selected,metrics,mapping:'host-observed-native-types',deviceIdentity:'publisher-only',rawSignals:false,cloudLogin:false});
  return healthStoreDevice(client as HealthStoreProviderClient<P>,{id:`oppo-${o.provider}`,metrics,defaults:metrics,routes:selected,profile});
}
