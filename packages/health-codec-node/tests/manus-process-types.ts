import {createManusProcessHost} from 'health-codec-node/manus';
import type {ManusNativeConfiguration,ManusProcessStats} from 'health-codec-node/manus';
import {manusDevice} from 'health-codec/local/manus';import{createHealthApi}from'health-codec/api';
const sdk:ManusNativeConfiguration={mode:'remote',exclusiveSdk:true,endpointRawAccess:true,expectedSdkVersion:'3.2.1',coordinates:{kind:'vuh',view:3,up:6,handedness:2,unitScale:1,useWorldCoordinates:true},host:{hostName:'pinned',ipAddress:'127.0.0.1'},streams:['landscape','ergonomics'],haptics:{exclusiveActuators:true,maxHoldMs:1000,maxPower:.5,gloves:[{id:42,familyType:9,side:1,dongleID:7,netDeviceID:5}]}};
const host=createManusProcessHost({executable:'C:/your/manus.exe',sdk}),definition=manusDevice({host,expectedSdkVersion:sdk.expectedSdkVersion}),hands=createHealthApi({hands:definition}).device('hands');
const stats:ManusProcessStats=hands.api.native.processStats();
async function workflow(){await hands.start({gloves:[{id:42,familyType:9,side:1}]});const cue=await hands.command('output',{gloveId:42,holdMs:100,powers:[.1,0,0,0,0]});if(cue.status==='ok'){const id:bigint=cue.data.cueId;void id;}const active=await hands.getActivity();if(active.status==='ok'&&active.data.activity.stream==='ergonomics'){const clock:bigint=active.data.activity.gloves[0].sample.publishTime.time;void clock;}}
// @ts-expect-error Integrated SDK setup requires explicit autoUserAssignment
const missing:ManusNativeConfiguration={...sdk,mode:'integrated',host:undefined};
// @ts-expect-error native stream names remain concrete
createManusProcessHost({executable:'C:/your/manus.exe',sdk:{...sdk,streams:['ppg']}});
void stats;void workflow;void missing;
