import{createHealthApi}from'health-codec/api';
import{sensoDevice}from'health-codec-node/senso/device';
import type{SensoDeviceDefinition}from'health-codec-node/senso/device';
const base={remote:{address:'127.0.0.1',port:53451},selection:{mac:'aa:bb:cc:dd:ee:ff',hand:'lh' as const},source:{targetUserId:'p',connectionId:'s',deviceId:'glove'}};
const d=sensoDevice({...base,protocol:'dk3',transport:'tcp',onObservation(observation,context){const time:bigint=observation.decodedMonotonicNs;void[time,context.signal];}});
const narrow:SensoDeviceDefinition<'dk3'>=d;
const api=createHealthApi({glove:d});
async function use(){const c=await api.start('glove');const profile=await c.getProfile();if(profile.status==='ok'){const version:string|undefined=profile.data.profile.observed.version;void version;}
 const sample=c.api.currentNative('raw_data');if(sample){const tuple:readonly number[]|undefined=sample.frame.packet.data.imu_0;void tuple;}
 const q=await c.api.connection().sendQuery({type:'ping'});void q;await c.command('status');
 // @ts-expect-error No sensor unit conversion is invented for unnamed raw IMU slots.
 const accelerometer=d.getAccelerometer;
 // @ts-expect-error No output command is exposed by the selected read baseline.
 await c.command('output',{type:'vibration'});
 void accelerometer;
}
const driver=sensoDevice({...base,protocol:'driver',transport:'tcp'});
const outputDriver=sensoDevice({...base,protocol:'driver',transport:'tcp',output:{maxDurationMs:500,maxStrength:3,maxSourceAgeMs:1000}});
const outputApi=createHealthApi({glove:outputDriver});
async function control(){const glove=await outputApi.start('glove');const receipt=await glove.command('vibrate',{motor:'index',durationMs:100,strength:2});if(receipt.status==='ok'){const onlyLocal:'local-tcp-write-only'=receipt.data.acknowledgement;void onlyLocal;}await glove.command('stopVibration');const native=await glove.api.connection().vibrate({motor:'thumb',durationMs:50,strength:1});void native;}
// @ts-expect-error DK3 has no verified finite output contract.
sensoDevice({...base,protocol:'dk3',transport:'tcp',output:{maxDurationMs:500,maxStrength:3,maxSourceAgeMs:1000}});
// @ts-expect-error DK3 cannot access older-driver native finite methods.
d.api.connection().vibrate({motor:'thumb',durationMs:50,strength:1});
// @ts-expect-error Output motor must be one of the five source names.
outputDriver.api.connection().vibrate({motor:'wrist',durationMs:50,strength:1});
// @ts-expect-error Driver cache has no DK3 raw-data offering.
driver.api.currentNative('raw_data');
void[narrow,use,control];
