import {createHealthConnect,createHealthKit,observeHealthOrigins,type NativeHealthBridge,type HealthOriginObservation,type HistoryCursor} from 'health-codec/local/health';
import {createHealthApi} from 'health-codec/api';import {nativeHealthDevice} from 'health-codec/api/sources';
declare const bridge:NativeHealthBridge;
const store=createHealthConnect({bridge,targetUserId:'owner',deviceId:'phone-store',connectionId:'session',originAppIds:['selected.app']});
const availability=await store.availability();const capability:'supported'|'unsupported'|'unconfirmed'=availability.originFilterAvailability;void capability;
const page=await store.historyPage({metric:'heartRate',fromTimeMs:0,toTimeMs:1000}),origins:HealthOriginObservation=observeHealthOrigins(page);
const id:string|undefined=origins.origins[0]?.origin.appId,model:string|undefined=origins.origins[0]?.origin.model;void [id,model];
if(page.nextCursor){const version:2=page.nextCursor.version;const selection:readonly string[]=page.nextCursor.originAppIds;void [version,selection];}
const phone=await createHealthApi({phone:nativeHealthDevice(store)}).start('phone',{metrics:['heartRate']});await phone.getHeartRate({fromTimeMs:0,toTimeMs:1000});
// @ts-expect-error Source selection is immutable for this client/cursor scope.
store.originAppIds.push('other.app');
// @ts-expect-error Filters select publisher IDs,not an invented manufacturer-specific login.
createHealthConnect({bridge,targetUserId:'o',deviceId:'p',connectionId:'c',originAppIds:{brand:'ring'}});
// @ts-expect-error Old cursor versions lack the native source predicate binding.
const old:HistoryCursor={version:1,provider:'health-connect',targetUserId:'o',deviceId:'p',metric:'heartRate',kind:'history',fromTimeMs:0,toTimeMs:1,token:'old'};void old;
const apple=createHealthKit({bridge,targetUserId:'o',deviceId:'iphone-store',connectionId:'session',originAppIds:['observed.bundle']});
// @ts-expect-error HealthKit anchored snapshots do not expose Health Connect token creation.
await apple.beginChanges('heartRate');
