import {healthMetrics,supportedHealthMetrics} from '../dist/local/health/index.js';
/** Synthetic native-store boundary; publisher/model strings are deliberate fixtures, not OHealth captures or defaults. */
export function oneplusFixture(){
  const provider='health-connect',origin='observed.ohealth.fixture',calls=[];
  const record=metric=>{const base={id:'native-record',metric,nativeType:healthMetrics[metric].healthConnect,origin:{appId:origin,sourceVersion:'synthetic',model:'unverified-fixture'},startTimeMs:0,endTimeMs:2000,startZoneOffsetSeconds:-3600};
    if(metric==='sleep')return{...base,kind:'sleep',stages:[{startTimeMs:0,endTimeMs:1000,stage:'deep',nativeStage:5}]};
    if(metric==='heartRate')return{...base,kind:'series',unit:'bpm',timestampsMs:[0,0],values:[0,65]};
    if(metric==='skinTemperature')return{...base,kind:'skin-temperature',unit:'degC',measurementLocation:0,deltas:[{timeMs:0,deltaCelsius:0},{timeMs:1000,deltaCelsius:-.25}]};
    if(metric==='exercise')return{...base,kind:'exercise',activityType:55,laps:[{startTimeMs:0,endTimeMs:1000,lengthMeters:0}],segments:[],routeState:'not-requested'};
    return{...base,kind:'quantity',unit:healthMetrics[metric].unit,value:metric==='hrvRmssd'?31.25:0};};
  const access=async q=>({provider,readAccess:Object.fromEntries(q.metrics.map(m=>[m,'granted']))});
  const bridge={
    async availability(q){calls.push(['availability',q]);return{provider,platform:'android',availability:'available',metrics:supportedHealthMetrics(provider),originFiltering:{version:1,appIds:true,history:true,changes:true}};},
    async readAccess(q){calls.push(['access',q]);return access(q);},async requestReadAccess(q){calls.push(['prompt',q]);return{...await access(q),promptCompleted:true};},
    async readHistory(q){calls.push(['history',q]);return{provider,originAppIds:q.originAppIds,changes:[{type:'upsert',record:record(q.metric)}],hasMore:false,nextToken:'native-next'};},
    async beginChanges(q){calls.push(['begin',q]);return{provider,originAppIds:q.originAppIds,token:'native-scoped-changes'};},
    async readChanges(q){calls.push(['changes',q]);return{provider,originAppIds:q.originAppIds,changes:[{type:'delete',id:'native-record'}],nextToken:'native-next-changes',hasMore:false};},
    async cancel(q){calls.push(['cancel',q]);},
  };
  return{calls,bridge,record,options:{provider,originAppIds:[origin],bridge,targetUserId:'synthetic-owner',deviceId:'phone-store',connectionId:'ohealth-history'}};
}
