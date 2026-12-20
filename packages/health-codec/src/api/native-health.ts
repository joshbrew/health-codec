import { defineHealthDevice, healthReady, healthAction } from './index.js';
import type {
  createHealthKit,
  createHealthConnect,
  HistoryOptions,
  HealthMetric as NativeMetric,
  DietaryMetric,
} from '../local/health/index.js';
import type { HealthOperationContext } from './types.js';
import { reading } from './configured.js';

/** Canonical selected native-page read shared by generic and source-profile handles. */
export function readNativeHealthPage(client:ReturnType<typeof createHealthKit>|ReturnType<typeof createHealthConnect>,metric:NativeMetric,query:Omit<HistoryOptions,'metric'>,context:HealthOperationContext) {
  const session=context.session as {availability?:{metrics:readonly NativeMetric[]};metrics:readonly NativeMetric[]}|undefined;
  if(!session?.availability?.metrics.includes(metric)||!session.metrics.includes(metric))return Promise.resolve({status:'unsupported' as const,source:context.source,operation:`history:${metric}`});
  return reading(client.historyPage({...query,metric,signal:context.signal}));
}

/** HealthKit/Health Connect native history. Setup explicitly checks availability and optionally prompts; prompt completion never proves all read grants.
 * Each getter reads one bounded history page. Preserve changes/deletions, source attribution and nextCursor; request subsequent pages explicitly.
 */
export function nativeHealthDevice<
  Client extends ReturnType<typeof createHealthKit> | ReturnType<typeof createHealthConnect>,
>(client: Client) {
  const page = (
    metric: NativeMetric,
    query: Omit<HistoryOptions, 'metric'>,
    context: HealthOperationContext,
  ) => {
    return readNativeHealthPage(client,metric,query,context);
  };
  return defineHealthDevice({
    id: client.provider,
    transport: 'native',
    api: client,
    async setup(
      input: { readonly metrics: readonly NativeMetric[]; readonly requestPermissions?: boolean },
      context: HealthOperationContext,
    ) {
      const metrics = Object.freeze([...input.metrics]);
      const availability = await client.availability({ signal: context.signal });
      if (availability.availability !== 'available')
        return healthAction({ kind: 'bridge', description: availability.availability });
      if(client.originAppIds?.length&&availability.originFiltering?.version!==1)
        return healthAction({kind:'bridge',description:'Update the native health bridge for source-app selection'});
      if(metrics.some(metric=>!availability.metrics.includes(metric)))
        return healthAction({kind:'bridge',description:'Requested record types are unavailable on this health store; update the platform or select available metrics'});
      const permissions = await (input.requestPermissions
        ? client.requestReadAccess(metrics, { signal: context.signal })
        : client.readAccess(metrics, { signal: context.signal }));
      return healthReady({ availability, permissions, metrics,originAppIds:client.originAppIds });
    },
    getSleep: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('sleep', query, context),
    /** Select actual series/quantity heart rate or resting-heart-rate records; no average or resting value is synthesized. */
    getHeartRate: (query: Omit<HistoryOptions, 'metric'> & {record?:'heartRate'|'restingHeartRate'}, context: HealthOperationContext) => {
      const {record='heartRate',...request}=query;
      if(!['heartRate','restingHeartRate'].includes(record))throw new TypeError('Invalid heart-rate record selection');
      return page(record,request,context);
    },
    /** HealthKit SDNN or Health Connect RMSSD, explicitly retained in each native record's metric/nativeType. These statistics are not converted. */
    getHrv: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page(client.provider === 'healthkit' ? 'hrvSdnn' : 'hrvRmssd', query, context),
    getSteps: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('steps', query, context),
    getWeight: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('bodyMass', query, context),
    getOxygenSaturation: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('bloodOxygen', query, context),
    getRespiration: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('respiratoryRate', query, context),
    getGlucose: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('bloodGlucose', query, context),
    getHydration: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('hydration', query, context),
    getNutrition: (
      query: Omit<HistoryOptions, 'metric'> & { record?: 'nutrition' | DietaryMetric },
      context: HealthOperationContext,
    ) => {
      const { record = 'nutrition', ...request } = query;
      return page(record, request, context);
    },
    getBloodPressure: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('bloodPressure', query, context),
    getTemperature: (
      query: Omit<HistoryOptions, 'metric'> & { record?: 'bodyTemperature' | 'basalBodyTemperature' | 'skinTemperature' },
      context: HealthOperationContext,
    ) => {
      const { record = 'bodyTemperature', ...request } = query;
      if(!['bodyTemperature','basalBodyTemperature','skinTemperature'].includes(record))throw new TypeError('Invalid temperature record selection');
      return page(record, request, context);
    },
    getBodyComposition: (
      query: Omit<HistoryOptions, 'metric'> & {
        record?: 'bodyFat' | 'leanBodyMass' | 'boneMass' | 'bodyWaterMass';
      },
      context: HealthOperationContext,
    ) => {
      const { record = 'bodyFat', ...request } = query;
      return page(record, request, context);
    },
    getActivity: (
      query: Omit<HistoryOptions, 'metric'> & {
        record?:
          | 'exercise'
          | 'distance'
          | 'cyclingDistance'
          | 'swimmingDistance'
          | 'totalEnergy'
          | 'basalEnergy'
          | 'activeEnergy'
          | 'basalMetabolicRate'
          | 'elevationGained'
          | 'floorsClimbed'
          | 'wheelchairPushes';
      },
      context: HealthOperationContext,
    ) => {
      const { record = 'exercise', ...request } = query;
      if(!['exercise','distance','cyclingDistance','swimmingDistance','totalEnergy','basalEnergy','activeEnergy','basalMetabolicRate','elevationGained','floorsClimbed','wheelchairPushes'].includes(record))throw new TypeError('Invalid activity record selection');
      return page(record, request, context);
    },
    getPower: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('power', query, context),
    getSpeed: (query: Omit<HistoryOptions, 'metric'>, context: HealthOperationContext) =>
      page('speed', query, context),
    getCadence: (
      query: Omit<HistoryOptions, 'metric'> & { record?: 'stepsCadence' | 'cyclingCadence' },
      context: HealthOperationContext,
    ) => {
      const { record = 'stepsCadence', ...request } = query;
      return page(record, request, context);
    },
    disconnect: () => client.close(),
  });
}
