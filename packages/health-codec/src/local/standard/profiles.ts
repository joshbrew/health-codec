import { decodeBloodPressure, decodeCuffPressure, decodeWeight, decodeOximetrySpot, decodeOximetryContinuous, decodeBloodPressureFeatures, decodeWeightFeatures, decodeOximetryFeatures } from './medical.js';
import { decodeFitnessMachineData, decodeFitnessMachineFeatures, validateFitnessLayout, type FitnessMachineKind, type FitnessWireLayout } from './fitness.js';
import type { BloodPressureReading, CuffPressureReading, WeightReading, OximetrySpotReading, OximetryContinuousReading, BloodPressureFeatures, WeightFeatures, OximetryFeatures } from './medical.js';
import type { FitnessMachineReading, FitnessMachineFeatures } from './fitness.js';
import {decodeCyclingPower,decodeCyclingSpeedCadence,decodeRunningSpeedCadence,decodeCyclingPowerFeatures,decodeCyclingSpeedCadenceFeatures,decodeRunningSpeedCadenceFeatures} from './sports.js';
import type {CyclingPowerReading,CyclingSpeedCadenceReading,RunningSpeedCadenceReading,SportsFeatures} from './sports.js';
import {decodeBodyComposition,decodeBodyCompositionFeatures} from './composition.js';
import type {BodyCompositionReading,BodyCompositionFeatures,BodyCompositionLayout} from './composition.js';
import {decodeTemperature} from './thermometer.js';
import type {TemperatureReading} from './thermometer.js';
import {decodeGlucose,decodeGlucoseContext,decodeGlucoseFeatures,decodeCgm,decodeCgmFeatures} from './glucose.js';
import type {GlucoseReading,GlucoseContextReading,GlucoseFeatures,CgmReading,CgmFeatures} from './glucose.js';
export type StandardBleValue = BloodPressureReading | CuffPressureReading | WeightReading | OximetrySpotReading | OximetryContinuousReading | FitnessMachineReading | CyclingPowerReading | CyclingSpeedCadenceReading | RunningSpeedCadenceReading | BodyCompositionReading | TemperatureReading | GlucoseReading | GlucoseContextReading | CgmReading;
export type StandardBleFeatures = BloodPressureFeatures | WeightFeatures | OximetryFeatures | FitnessMachineFeatures | SportsFeatures | BodyCompositionFeatures | GlucoseFeatures | CgmFeatures;
export interface StandardBleProfile<T extends StandardBleValue = StandardBleValue> {
  readonly id: string;
  readonly service: string;
  readonly characteristic: string;
  readonly delivery: 'notify' | 'indicate';
  readonly decode: (data: DataView, receivedTimeMs?: number, features?:StandardBleFeatures) => T;
  readonly feature?: { readonly characteristic: string; readonly decode: (data: DataView) => StandardBleFeatures };
  /** Only the read-only Report Records/Report Count subset is exposed through the shared connection. */
  readonly recordAccess?:string;
}
const uuid = (value: string) => `0000${value}-0000-1000-8000-00805f9b34fb`;
const bpFeature = Object.freeze({ characteristic: uuid('2a49'), decode: decodeBloodPressureFeatures });
const oxFeature = Object.freeze({ characteristic: uuid('2a60'), decode: decodeOximetryFeatures });
const fitnessFeature = Object.freeze({ characteristic: uuid('2acc'), decode: decodeFitnessMachineFeatures });
export const standardBleProfiles = Object.freeze({
  bloodPressure: Object.freeze({ id: 'blood-pressure', service: uuid('1810'), characteristic: uuid('2a35'), delivery: 'indicate', decode: decodeBloodPressure, feature: bpFeature } satisfies StandardBleProfile<BloodPressureReading>),
  cuffPressure: Object.freeze({ id: 'cuff-pressure', service: uuid('1810'), characteristic: uuid('2a36'), delivery: 'notify', decode: decodeCuffPressure, feature: bpFeature } satisfies StandardBleProfile<CuffPressureReading>),
  weight: Object.freeze({ id: 'weight', service: uuid('181d'), characteristic: uuid('2a9d'), delivery: 'indicate', decode: decodeWeight, feature: Object.freeze({ characteristic: uuid('2a9e'), decode: decodeWeightFeatures }) } satisfies StandardBleProfile<WeightReading>),
  oximetrySpot: Object.freeze({ id: 'oximetry-spot', service: uuid('1822'), characteristic: uuid('2a5e'), delivery: 'indicate', decode: decodeOximetrySpot, feature: oxFeature } satisfies StandardBleProfile<OximetrySpotReading>),
  oximetryContinuous: Object.freeze({ id: 'oximetry-continuous', service: uuid('1822'), characteristic: uuid('2a5f'), delivery: 'notify', decode: decodeOximetryContinuous, feature: oxFeature } satisfies StandardBleProfile<OximetryContinuousReading>)
});
const glucoseFeature=Object.freeze({characteristic:uuid('2a51'),decode:decodeGlucoseFeatures});
/** Additional mainstay profiles, separate from the original lab's fixed profile set. No fitness-machine control is implied. */
export const standardSensorProfiles=Object.freeze({
  cyclingPower:Object.freeze({id:'cycling-power',service:uuid('1818'),characteristic:uuid('2a63'),delivery:'notify',decode:decodeCyclingPower,feature:{characteristic:uuid('2a65'),decode:decodeCyclingPowerFeatures}} satisfies StandardBleProfile<CyclingPowerReading>),
  cyclingSpeedCadence:Object.freeze({id:'cycling-speed-cadence',service:uuid('1816'),characteristic:uuid('2a5b'),delivery:'notify',decode:decodeCyclingSpeedCadence,feature:{characteristic:uuid('2a5c'),decode:decodeCyclingSpeedCadenceFeatures}} satisfies StandardBleProfile<CyclingSpeedCadenceReading>),
  runningSpeedCadence:Object.freeze({id:'running-speed-cadence',service:uuid('1814'),characteristic:uuid('2a53'),delivery:'notify',decode:decodeRunningSpeedCadence,feature:{characteristic:uuid('2a54'),decode:decodeRunningSpeedCadenceFeatures}} satisfies StandardBleProfile<RunningSpeedCadenceReading>),
  temperature:Object.freeze({id:'temperature',service:uuid('1809'),characteristic:uuid('2a1c'),delivery:'indicate',decode:decodeTemperature} satisfies StandardBleProfile<TemperatureReading>),
  intermediateTemperature:Object.freeze({id:'intermediate-temperature',service:uuid('1809'),characteristic:uuid('2a1e'),delivery:'notify',decode:decodeTemperature} satisfies StandardBleProfile<TemperatureReading>),
  glucose:Object.freeze({id:'glucose',service:uuid('1808'),characteristic:uuid('2a18'),delivery:'notify',decode:decodeGlucose,feature:glucoseFeature,recordAccess:uuid('2a52')} satisfies StandardBleProfile<GlucoseReading>),
  glucoseContext:Object.freeze({id:'glucose-context',service:uuid('1808'),characteristic:uuid('2a34'),delivery:'notify',decode:decodeGlucoseContext,feature:glucoseFeature,recordAccess:uuid('2a52')} satisfies StandardBleProfile<GlucoseContextReading>),
  cgm:Object.freeze({id:'cgm',service:uuid('181f'),characteristic:uuid('2aa7'),delivery:'notify',decode:(data:DataView,time?:number,features?:StandardBleFeatures)=>{if(features?.kind!=='cgm')throw new Error('Read CGM features before measurement');return decodeCgm(data,features,time);},feature:{characteristic:uuid('2aa8'),decode:decodeCgmFeatures},recordAccess:uuid('2a52')} satisfies StandardBleProfile<CgmReading>),
});
/** Impedance scale is explicit because the dated GSS numeric/text table conflicts. Omit to preserve raw with null interpreted impedance. */
export function createBodyCompositionProfile(layout:BodyCompositionLayout={}):StandardBleProfile<BodyCompositionReading>{
  const selected=Object.freeze({...layout});if(selected.impedanceOhmsPerCount!==undefined&&selected.impedanceOhmsPerCount!==.01&&selected.impedanceOhmsPerCount!==.1)throw new TypeError('Invalid impedance scale');
  return Object.freeze({id:'body-composition',service:uuid('181b'),characteristic:uuid('2a9c'),delivery:'indicate',decode:(data:DataView,time?:number)=>decodeBodyComposition(data,selected,time),feature:Object.freeze({characteristic:uuid('2a9b'),decode:decodeBodyCompositionFeatures})});
}
export function createFitnessMachineProfile(machine: FitnessMachineKind, layout: FitnessWireLayout): StandardBleProfile<FitnessMachineReading> {
  const selected = validateFitnessLayout(layout);
  const characteristic = ({ 'treadmill': '2acd', 'cross-trainer': '2ace', 'step-climber': '2acf', 'stair-climber': '2ad0', 'rower': '2ad1', 'indoor-bike': '2ad2' } as const)[machine];
  if (!characteristic) throw new TypeError('Unsupported fitness machine kind');
  return Object.freeze({ id: machine, service: uuid('1826'), characteristic: uuid(characteristic), delivery: 'notify', decode: (data: DataView, time?: number) => decodeFitnessMachineData(machine, data, selected, time), feature: fitnessFeature });
}
