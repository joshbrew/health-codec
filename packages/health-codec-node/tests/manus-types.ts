import {decodeManusStruct,manusEnums,manusFingerPowers} from 'health-codec/local/manus';
import type {ManusSdk,ManusSdkTypes,ManusFingerPowers,ManusStructName} from 'health-codec/local/manus';
import {manusSdkFunctions} from 'health-codec/local/manus/catalog';
import type {ManusFunctionName} from 'health-codec/local/manus/catalog';
import type {ManusNativeRecord,ManusNativeClose,ManusNativeConnectionInfo} from 'health-codec/local/manus';
import {manusDevice,decodeManusNativeRecord} from 'health-codec/local/manus';
import type {ManusHost,ManusActivity} from 'health-codec/local/manus';
import {createHealthApi} from 'health-codec/api';
declare const payload:unknown;
const raw=decodeManusStruct('RawDeviceData',payload);
const position:ManusSdk.ManusVec3|undefined=raw.data.sensorData[0]?.position;
const w:number=raw.data.rotation.w;
const profile=decodeManusStruct('Landscape',payload),sdkLicense:boolean=profile.data.settings.license.sdk;
const seat:ManusSdk.NetSeatState=profile.data.netDevices.netDevices[0]?.netSeatState;
const clock=decodeManusStruct('ManusTimestamp',payload),time:bigint=clock.data.time;
const count:number=decodeManusStruct('ErgonomicsStream',payload).data.dataCount;
const power:ManusFingerPowers=manusFingerPowers([0,0,0,0,0]);
const side:ManusSdk.Side=manusEnums.Side.Side_Left;
const family:ManusSdk.DeviceFamilyType=manusEnums.DeviceFamilyType.DeviceFamilyType_MetagloveAirHaptic;
const method:ManusFunctionName='CoreSdk_GetRawDeviceData';
const reference:'SDKReturnCode'=manusSdkFunctions[method].returnType;
const type:ManusStructName='CalibrationProfile';
type EveryStruct={ [K in keyof ManusSdkTypes]:ReturnType<typeof decodeManusStruct<K>>['data'] };
declare const full:EveryStruct;
const coords:ManusSdk.CoordinateSystemVUH=full.CoordinateSystemVUH;
// @ts-expect-error native clocks must not silently become lossy JS numbers
const numberClock:number=clock.data.time;
// @ts-expect-error unknown struct names cannot bypass the contract reader
decodeManusStruct('PPG',payload);
// @ts-expect-error exact native API names,not invented function aliases
const missing:ManusFunctionName='getSleep';
// @ts-expect-error native declaration references are not callable FFI methods
manusSdkFunctions.CoreSdk_InitializeCore();
void position;void w;void sdkLicense;void seat;void time;void count;void power;void side;void family;void reference;void type;void coords;void numberClock;void missing;
declare const frame:ManusNativeRecord,closed:ManusNativeClose,connected:ManusNativeConnectionInfo;
if(frame.stream==='rawDevices'){
  const w:number|undefined=frame.payload.devices[0]?.sensorData[0]?.rotation.w;
  const nativeTime:bigint=frame.payload.info.publishTime.time;void w;void nativeTime;
}
if(frame.stream==='gestures'){
  const count:number=frame.payload.sets[0].chunks[0].totalGestureCount;void count;
  // @ts-expect-error raw sensor fields cannot be confused with gesture chunks
  frame.payload.devices;
}
const logTime:bigint=frame.receivedMonotonicNs;
const physical:'not-reported'=closed.physicalConfirmation;
const sdkStatus:number|undefined=closed.shutdownCode;
const session:number=connected.sessionId;void logTime;void physical;void sdkStatus;void session;
declare const host:ManusHost<{inspectNative:(gloveId:number)=>Promise<ManusSdk.GloveLandscapeData>}>;
const definition=manusDevice({host,expectedSdkVersion:'3.2.1'}),api=createHealthApi({hands:definition}),hands=api.device('hands');
async function commonWorkflow(){
  await hands.start({gloves:[{id:42,familyType:9,side:1}]});
  const profile=await hands.getProfile();if(profile.status==='ok'){const nativeClock:bigint=profile.data.profile.gloves[0].firmwareTimestamp.time;void nativeClock;}
  const reading=await hands.getActivity({stream:'rawDevices',gloveId:42});
  if(reading.status==='ok'&&reading.data.activity.stream==='rawDevices'){
    const angle:number=reading.data.activity.gloves[0].sample.device.rotation.w;void angle;
    // @ts-expect-error raw device samples are not gesture sets
    reading.data.activity.gloves[0].sample.set;
  }
  const native:ManusSdk.GloveLandscapeData=await hands.api.native.inspectNative(42);void native;
  for await(const f of hands.stream('activity',{stream:'gestures'})){if(f.status==='ok'&&f.data.activity.stream==='gestures'){const v:number=f.data.activity.gloves[0].sample.set.chunks[0].gestureData[0].percent;void v;}}
  const checked=decodeManusNativeRecord(payload);if(checked.data.stream==='rawSkeletons'){const id:number|undefined=checked.data.payload.skeletons[0]?.nodeInfo?.[0]?.nodeId;void id;}
  // @ts-expect-error connection/setup requires explicit glove selection
  await hands.start({gloveId:42});
  // @ts-expect-error SDK hand side is pinned left1 or right2
  await hands.start({gloves:[{id:42,familyType:9,side:3}]});
  // @ts-expect-error no invented PPG glove stream
  await hands.getActivity({stream:'ppg'});
  // @ts-expect-error a finite command requires an explicit selected glove ID
  await hands.command('output',{powers:[1,1,1,1,1],holdMs:1});
  const cue=await hands.command('output',{gloveId:42,holdMs:100,powers:[.1,.2,0,0,0]});
  if(cue.status==='ok'){const nativeId:bigint=cue.data.cueId;const powers:ManusFingerPowers=cue.data.powers;void nativeId;void powers;}
  const stopped=await hands.command('stop',{gloveId:42});if(stopped.status==='ok'){const code:number|undefined=stopped.data.sdkCode;void code;}
  const status=await hands.command('outputStatus');if(status.status==='ok'){const quarantined:boolean=status.data.quarantined;void quarantined;}
  await hands.command('outputStatus',{signal:new AbortController().signal});
  // @ts-expect-error native SDK powers have exactly five finger values
  await hands.command('output',{gloveId:42,holdMs:100,powers:[.1]});
  await api.close();
}
declare const activity:ManusActivity;
if(activity.stream==='ergonomics'){const native40:readonly number[]=activity.gloves[0].sample.data.data;void native40;}
void commonWorkflow;
import {decodeManusVibrationReceipt,decodeManusHapticsStatus} from 'health-codec/local/manus';
const nativeCue=decodeManusVibrationReceipt(payload),nativeStatus=decodeManusHapticsStatus(payload);
const cueId:bigint=nativeCue.cueId,effective:ManusFingerPowers=nativeCue.powers,nativeDeadline:bigint=nativeCue.expiresMonotonicNs;
const zeroOutcome:'idle'|'sdk-zero-dispatched'|'unconfirmed'=nativeStatus.lastStops[0].outcome;
const cleanupCue:bigint|undefined=closed.haptics?.active[0]?.cueId;
// @ts-expect-error native cue identity remains uint64,bigint rather than number
const lossyCue:number=nativeCue.cueId;
void cueId;void effective;void nativeDeadline;void zeroOutcome;void cleanupCue;void lossyCue;
