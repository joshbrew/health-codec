import {
  viatomEcgRecordingDevice,
  viatomEcgLogDevice,
  viatomPc80Device,
  viatomPc80RecordingDevice,
  type ViatomPc80Feed,
  type ViatomPc80NativeOptions,
  createViatom,
  viatomDevice,
  type ViatomOptions,
  type ViatomHidDevice,
  viatomEcgDevice,
  decodeViatomMonitorLive,
} from "health-codec/local/viatom";
import { createHealthApi } from "health-codec/api";
import { createViatomNodeCipher } from "health-codec-node/viatom";
import type {
  ViatomCipherFactory,
  ViatomKeyReplyAccess,
} from "health-codec/local/viatom";
const factory: ViatomCipherFactory = createViatomNodeCipher;
const monitor = decodeViatomMonitorLive("lepod", new Uint8Array(50));
const monitorFamily: "lepod" = monitor.family;
const parameterBlock: Uint8Array = monitor.parameters.raw;
void [monitorFamily, parameterBlock];
const nativeMonitor = viatomEcgDevice(
  { temperature: true, profile: true },
  {
    family: "er3",
    source: options.source,
    expectedDeviceId: options.expectedDeviceId,
    openLink: options.openLink,
    expectedBranch: "PINNED01",
    expectedFirmware: [1, 2, 3, 4],
  },
);
const nativeMonitorHandle = createHealthApi({ m: nativeMonitor }).device("m");
async function nativeMonitorTypes() {
  await nativeMonitorHandle.start({});
  const r = await nativeMonitorHandle.getTemperature();
  if (r.status === "ok") {
    const v: Float64Array = r.data.temperature.values;
    void v;
  }
  const mode: number = (await nativeMonitorHandle.api.connection().getMode())
    .mode;
  void mode;
  await nativeMonitorHandle.disconnect();
}
void nativeMonitorTypes;
const ecgDefinition = viatomEcgDevice(
  { ecg: true, profile: true },
  {
    family: "er2",
    source: options.source,
    expectedDeviceId: options.expectedDeviceId,
    openLink: options.openLink,
  },
);
const ecgHandle = createHealthApi({ ecg: ecgDefinition }).device("ecg");
async function ecgTypes() {
  await ecgHandle.start({});
  const r = await ecgHandle.getEcg();
  if (r.status === "ok") {
    const v: Int16Array = r.data.ecg.values;
    void v;
  }
  const family: "er2" = ecgHandle.api.connection().metadata().family;
  void family;
  await ecgHandle.disconnect();
}
void ecgTypes;
const keyAccess: ViatomKeyReplyAccess = {
  mode: "oxy2-hid-key-reply",
  expectedBranch: "PINNED01",
  expectedFirmware: [1, 2, 3, 4],
  authEncoding: "desktop-u32le",
  autoRtSwitch: 0,
  createCipher: factory,
};
void keyAccess;
declare const options: ViatomOptions;
declare const usbDevice: ViatomHidDevice;
const usbFactory = viatomDevice(
  { heartRate: true, profile: true },
  {
    family: "oxy2",
    source: options.source,
    expectedDeviceId: "selected-usb",
    hid: { id: "selected-usb", device: usbDevice },
    fileAccess: {
      mode: "o2rings-hid-no-reply",
      expectedBranch: "2D010001",
      autoRtSwitch: 0,
    },
  },
);
void usbFactory;
const d = createHealthApi({
  ring: viatomDevice(
    { oxygenSaturation: true, profile: true },
    { ...options, family: "oxy2" },
  ),
}).device("ring");
async function hints() {
  await d.start({});
  const p = await d.getProfile();
  if (p.status === "ok") {
    const serial: string = p.data.profile.info.serial;
    void serial;
  }
  const r = await d.getOxygenSaturation();
  if (r.status === "ok") {
    const v: Uint8Array = r.data.oxygenSaturation.values;
    void v;
  }
  const c = createViatom({ ...options, family: "oxy" });
  const preparedConnection = createViatom({
    ...options,
    family: "oxy2",
    fileAccess: {
      mode: "t8520-no-reply",
      expectedBranch: "2D010001",
      autoRtSwitch: 0,
      transport: {
        deviceId: options.expectedDeviceId,
        attMtu: 247,
        notificationMode: "notification",
      },
    },
  });
  await preparedConnection.ready;
  const receipt = preparedConnection.metadata().preparation;
  const prepared: "no-reply-observed" | undefined =
    receipt?.profile === "t8520-no-reply" ? receipt.auth : undefined;
  void prepared;
  await preparedConnection.close();
  const file = await c.readFile("20260102030405");
  const native: Uint8Array = file.start.payload;
  const closeFile: boolean | null = (await c.close()).fileReadClosed;
  void [native, closeFile];
  // @ts-expect-error family-specific API must not expose OxyII configuration
  c.getConfig();
  await c.close();
  await d.disconnect();
}
void hints;
const stored=createHealthApi({r:viatomEcgRecordingDevice({ecg:true,profile:true},{
  family:"er1",profile:"er1-er2-10-20-v1",expectedVersion:7,expectedMagic:0xf1234567,
  checksum:"preserve",source:options.source,open:()=>new Uint8Array(),
})}).device("r");
async function storedHints(){
  const r=await stored.getProfile();
  if(r.status==="ok"){
    const family:"er1"=r.data.profile.family;
    const integrity:"unverified"=r.data.profile.integrity;
    void [family,integrity];
  }
  const native:Int16Array=stored.api.connection().readBlock().wave.values;
  void native;
}
void storedHints;
const log=createHealthApi({r:viatomEcgLogDevice({heartRate:true,events:true,profile:true},{
  profile:"er2-analysis-32byte-v1",family:"er2",expectedVersion:7,checksum:"preserve",
  source:options.source,open:()=>new Uint8Array(),
})}).device("r");
async function logHints(){
  const r=await log.getHeartRate();
  if(r.status==="ok"){const values:Uint16Array=r.data.heartRate.values;void values;}
  const native:number=log.api.connection().readBlock(1).records[0].diagnosis.unknownBits;
  const family:"er2"=log.api.connection().metadata().family;
  void [native,family];
}
void logHints;
declare const pcFeed:ViatomPc80Feed;
const pc=createHealthApi({d:viatomPc80Device({ecg:true,profile:true},{profile:"pc80b-150hz-v1",
  source:options.source,expectedDeviceId:"selected",open:()=>pcFeed})}).device("d");
async function pcHints(){
  const r=await pc.getEcg();if(r.status==="ok"){const words:Uint16Array=r.data.ecg.rawWords;void words;}
  const native=await pc.api.connection().read();
  if(native?.packet.kind==="continuous"){const n:number=native.packet.voltageRaw;void n;}
}
void pcHints;
declare const pcNativeOptions:ViatomPc80NativeOptions;
const pcNative=createHealthApi({d:viatomPc80Device({ecg:true,profile:true},pcNativeOptions)}).device("d");
async function pcNativeHints(){
  const file=await pcNative.api.connection().readRecording();
  const verified:true=file.metadata.integrity.verified;
  const policy:"require"=file.metadata.integrity.policy;
  const total:4500=file.metadata.samples;
  void [verified,policy,total];
  const p=await pcNative.getProfile();if(p.status==="ok"){
    const owner:"health-codec"=p.data.profile.nativeAckOwner;
    const serial:boolean=p.data.profile.nativeSession.serialVerified;void [owner,serial];
  }
  const n:number=(await pcNative.api.connection().sendHeartbeat()).levelRaw;
  const writes:number=pcNative.api.connection().nativeStats().dataAcks;void [n,writes];
}
void pcNativeHints;
const pcRecording=createHealthApi({d:viatomPc80RecordingDevice({ecg:true,profile:true},{
  profile:"pc80b-scp-fixed-9796-v1",waveCodec:"raw12le-centered2048",
  source:options.source,open:()=>new Uint8Array(),
})}).device("d");
async function pcRecordingHints(){
  const r=await pcRecording.getEcg();if(r.status==="ok"){
    const words:Uint16Array=r.data.ecg.rawWords;
    const volts:Float64Array|null=r.data.ecg.millivolts;
    void [words,volts];
  }
  const section:Uint8Array=pcRecording.api.connection().section(9);
  const civilValid:boolean=pcRecording.api.connection().metadata().calendar.valid;
  // @ts-expect-error summary HR does not create sampled heart rate
  pcRecording.getHeartRate();
  void [section,civilValid];
}
void pcRecordingHints;
import {viatomCheckmeLeLogDevice,viatomCheckmeLeRecordingDevice}from"health-codec/local/viatom";
const checkmeLog=createHealthApi({d:viatomCheckmeLeLogDevice({heartRate:true,oxygenSaturation:true},{
  profile:"checkme-le-fixed-records-v1",kind:"daily-check",checksum:"preserve",source:options.source,open:()=>new Uint8Array(),
})}).device("d");
const checkmeRecord=createHealthApi({d:viatomCheckmeLeRecordingDevice({ecg:true,heartRate:true},{
  profile:"checkme-le-ecg-21-v1",checksum:"preserve",source:options.source,open:()=>new Uint8Array(),
})}).device("d");
async function checkmeHints(){
 const hr=await checkmeLog.getHeartRate();if(hr.status==="ok"){const words:Uint16Array=hr.data.heartRate.values;void words;}
 const row=checkmeLog.api.connection().readBlock().records[0];const native:number=row.ecgNormalCode;
 const wave=await checkmeRecord.getEcg();if(wave.status==="ok"){const signed:Int16Array=wave.data.ecg.values;const hz:500=wave.data.ecg.sampleRateHz;void[signed,hz];}
 const h=checkmeRecord.api.connection().readHeartRateBlock().data;const rate:1=h.sampleRateHz;void[native,rate];
 // @ts-expect-error daily check rows do not contain raw ECG
 checkmeLog.getEcg();
}
void checkmeHints;
import{createViatomCheckmeLe,type ViatomCheckmeLeNativeOptions}from"health-codec/local/viatom";
declare const checkmeNativeOptions:ViatomCheckmeLeNativeOptions;
async function checkmeNativeHints(){
 const c=createViatomCheckmeLe(checkmeNativeOptions);await c.ready;
 const model:string=c.metadata().info.Model;
 const log=await c.readLog("temperature");const kind:"temperature"=log.kind;
 const replyCounter:number=log.end.sequence;
 const close:boolean|null=(await c.close()).fileReadClosed;
 void[model,kind,replyCounter,close];
}
void checkmeNativeHints;
import{createViatomCheckmePod,viatomCheckmePodDevice,viatomCheckmePodLogDevice,type ViatomCheckmePodOptions}from"health-codec/local/viatom";
declare const podOptions:ViatomCheckmePodOptions;
const pod=createHealthApi({d:viatomCheckmePodDevice({oxygenSaturation:true,ppg:true,profile:true},podOptions)}).device("d");
const{source:podSource,...podNative}=podOptions;
const podStored=createHealthApi({d:viatomCheckmePodLogDevice({heartRate:true},{profile:"checkme-pod-oxit17-v1",checksum:"preserve",source:podSource,native:podNative})}).device("d");
async function podHints(){
 const s=await pod.getOxygenSaturation();if(s.status==="ok"){const words:Uint16Array=s.data.oxygenSaturation.values;void words;}
 const h=await podStored.getHeartRate();if(h.status==="ok"){const bytes:Uint8Array=h.data.heartRate.values;void bytes;}
 const c=createViatomCheckmePod(podOptions);const branch:string=(await c.getInfo()).BranchCode;const word:number=(await c.read()).data.parameters.temperatureRaw;void[branch,word];
 // @ts-expect-error selected native Pod profile offers no EEG
 pod.getEeg();
}
void podHints;
import{createViatomCheckmeMonitor,viatomCheckmeMonitorDevice,type ViatomCheckmeMonitorOptions}from"health-codec/local/viatom";
declare const monitorOptions:ViatomCheckmeMonitorOptions;
const checkmeMonitor=createHealthApi({d:viatomCheckmeMonitorDevice({ecg:true,oxygenSaturation:true,profile:true},monitorOptions)}).device("d");
async function checkmeMonitorHints(){
 const s=await checkmeMonitor.getOxygenSaturation();if(s.status==="ok"){const values:Uint8Array=s.data.oxygenSaturation.values;const validity:"not-specified"=s.data.oxygenSaturation.validity;void[values,validity];}
 const c=createViatomCheckmeMonitor(monitorOptions),r=await c.read();if(r){const pulse:Uint16Array=r.data.ppg.values;const st:number=r.data.parameters.stRaw;void[pulse,st];}
 const integrity:"not-established"=c.metadata().frameIntegrity;void integrity;
 // @ts-expect-error no reviewed stored-file command is exposed on this stream
 c.readFile("guessed");
}
void checkmeMonitorHints;
import { viatomCheckmeProLogDevice, openViatomCheckmeProLog } from "health-codec/local/viatom";
const proGlucose=createHealthApi({d:viatomCheckmeProLogDevice({glucose:true,profile:true},{profile:"checkme-pro-fixed-records-v1",selection:{kind:"glucose",deviceUserId:7},checksum:"preserve",source:options.source,open:()=>new Uint8Array()})}).device("d");
async function proHints(){
 const r=await proGlucose.getGlucose();if(r.status==="ok"){const value:number=r.data.glucose.records[0].glucoseMgDl;const reserved:Uint8Array=r.data.glucose.records[0].reserved;const metric:"glucose"=r.data.glucose.metric;void[value,reserved,metric];}
 const slm=openViatomCheckmeProLog(new Uint8Array(),{profile:"checkme-pro-fixed-records-v1",selection:{kind:"sleep"},checksum:"preserve"});const duration:number=slm.readBlock().records[0].durationNativeInt;void duration;
 // @ts-expect-error glucose list does not contain sampled ECG
 proGlucose.getEcg();
 // @ts-expect-error finite Pro list reader is not a native download client
 proGlucose.api.connection().readFile("ecg.dat");
}
void proHints;
import {createViatomCheckmePro,type ViatomCheckmeProNativeOptions}from"health-codec/local/viatom";
declare const proNativeOptions:ViatomCheckmeProNativeOptions;
const proNative=createViatomCheckmePro(proNativeOptions),{source:proSource,...proConfig}=proNativeOptions;
const proNativeStored=createHealthApi({d:viatomCheckmeProLogDevice({sleep:true},{profile:"checkme-pro-fixed-records-v1",selection:{kind:"sleep"},checksum:"preserve",source:proSource,native:proConfig})}).device("d");
async function proNativeHints(){
 const info=await proNative.getInfo();const branch:string=info.BranchCode;
 const r=await proNative.readLog({kind:"sleep"});const kind:"sleep"=r.metadata.selection.kind;const raw:Uint8Array=r.bytes;void[branch,kind,raw];
 const receipt=proNativeStored.api.connection().acquisition();if(receipt){const profile:"checkme-pro-classic-v1"=receipt.metadata.profile;void profile;}
 // @ts-expect-error explicit file/control profile does not implement a live stream
 proNative.read();
}
// @ts-expect-error Pro scoped list requires device user,not host source user
proNative.readLog({kind:"blood-pressure"});
void proNativeHints;
import{viatomCheckmeProLiveDevice,type ViatomCheckmeProLiveOptions}from"health-codec/local/viatom";
declare const proLiveOptions:ViatomCheckmeProLiveOptions;
const proLive=createHealthApi({d:viatomCheckmeProLiveDevice({ecg:true,ppg:true,heartRate:true,profile:true},proLiveOptions)}).device("d");
async function proLiveHints(){
 const r=await proLive.getEcg();if(r.status==="ok"){const words:Int16Array=r.data.ecg.values;const rate:125=r.data.ecg.sampleRateHz;void[words,rate];}
 const p=await proLive.getPpg();if(p.status==="ok"){const words:Uint16Array=p.data.ppg.values;const rate:null=p.data.ppg.sampleRateHz;void[words,rate];}
 const c=proLive.api.connection();const controls:"not-established"=c.metadata().controls;void controls;
 // @ts-expect-error passive live connection does not expose invented measurement controls
 c.requestStream();
 // @ts-expect-error live connection is not the distinct Pro file/control profile
 c.readFile("selected");
}
void proLiveHints;
import{viatomCheckmeProRecordingDevice,viatomCheckmeProSleepDevice}from"health-codec/local/viatom";
const proRecorded=createHealthApi({d:viatomCheckmeProRecordingDevice({ecg:true,heartRate:true,profile:true},{profile:"checkme-pro-ecg-21-v1",checksum:"preserve",source:proSource,native:{...proConfig,fileName:"selected"}})}).device("d");
const proSleepFile=createHealthApi({d:viatomCheckmeProSleepDevice({sleep:true,heartRate:true},{profile:"checkme-pro-sleep-2byte-v1",checksum:"preserve",source:proSource,open:()=>new Uint8Array()})}).device("d");
async function proRecordingHints(){
 const e=await proRecorded.getEcg();if(e.status==="ok"){const hz:500=e.data.ecg.sampleRateHz;const words:Int16Array=e.data.ecg.values;void[hz,words];}
 const s=await proSleepFile.getSleep();if(s.status==="ok"){const words:Uint8Array=s.data.sleep.pulseRate;const step:2=s.data.sleep.pointIntervalSeconds;void[words,step];}
 const h=await proSleepFile.getHeartRate();if(h.status==="ok"){const hz:0.5=h.data.heartRate.sampleRateHz;void hz;}
 const receipt=proRecorded.api.connection().acquisition();if(receipt){const profile:"checkme-pro-classic-v1"=receipt.metadata.profile;void profile;}
 // @ts-expect-error sleep points have no ECG
 proSleepFile.getEcg();
 // @ts-expect-error stored ECG has no raw PPG
 proRecorded.getPpg();
}
void proRecordingHints;
