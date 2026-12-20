import { createHealthApi } from "../dist/api/index.js";
import {
  createViatom,
  viatomDevice,
  viatomRecordingDevice,
  type ViatomOptions,
  type ViatomOxy2NativeAccess,
  type ViatomHidDevice,
  type ViatomCipherFactory,
  type ViatomOxy2Preparation,
  type ViatomKeyReplyAccess,
  viatomEcgDevice,
  createViatomEcg,
  createViatomDeltaDecoder,
  decodeViatomMonitorLive,
  type ViatomEcgOptions,
  viatomEcgRecordingDevice,
  openViatomEcgRecording,
  openViatomEcgLog,
  viatomEcgLogDevice,
  viatomPc80Device,
  createViatomPc80Decoder,
  decodeViatomPc80Packet,
  type ViatomPc80Feed,
  createViatomPc80,
  encodeViatomPc80Time,
  type ViatomPc80NativeOptions,
  openViatomPc80Recording,
  viatomPc80RecordingDevice,
} from "../dist/local/viatom.js";

const pcStored = createHealthApi({ d: viatomPc80RecordingDevice({ ecg: true, profile: true }, {
  profile: "pc80b-scp-fixed-9796-v1", waveCodec: "raw12le-centered2048",
  source: options.source, open: () => new Uint8Array(),
}) }).device("d");
async function pcStoredHints() {
  const r = await pcStored.getEcg();
  if (r.status === "ok") {
    const counts: Uint16Array = r.data.ecg.values;
    const original: Uint16Array = r.data.ecg.rawWords;
    const scale: number | null = r.data.ecg.scaleMillivoltsPerCount;
    void [counts, original, scale];
  }
  const native = pcStored.api.connection();
  const verified: boolean = native.metadata().integrity.verified;
  const section: Uint8Array = native.section(6);
  const reader = openViatomPc80Recording(native.bytes(), {
    profile: "pc80b-scp-fixed-9796-v1", waveCodec: "raw12le-centered2048",
  });
  const interval: number = reader.readBlock().wave.sampleIntervalMicroseconds;
  // @ts-expect-error file summary HR is not a sampled heart rate route
  pcStored.getHeartRate();
  void [verified, section, interval];
}
void pcStoredHints;
declare const options: ViatomOptions;
declare const pcFeed:ViatomPc80Feed;
declare const nativePcOptions:ViatomPc80NativeOptions;
const nativePc=createHealthApi({d:viatomPc80Device({ecg:true,profile:true},nativePcOptions)}).device("d");
async function nativePcHints(){
  const p=await nativePc.getProfile();if(p.status==="ok"){
    const owner:"health-codec"=p.data.profile.nativeAckOwner;
    const verified:boolean=p.data.profile.nativeSession.infoVerified;
    void [owner,verified];
  }
  const tools=nativePc.api.connection(),info=await tools.getInfo();
  const file = await tools.readRecording();
  const verified: true = file.metadata.integrity.verified;
  const complete: true = file.transportComplete;
  void [verified, complete];
  const serial:null=info.serial;
  const battery:number=(await tools.sendHeartbeat()).levelRaw;
  const receipt=await tools.syncTime({year:2026,month:10,day:28,hour:0,minute:0,second:0,weekday:4});
  const ack:"transport-write-only"=receipt.acknowledgement;
  const feed=createViatomPc80(nativePcOptions);await feed.ready;
  const count:number=feed.nativeStats().dataAcks;
  const raw:Uint8Array=encodeViatomPc80Time(receipt.calendar);
  void [serial,battery,ack,count,raw];
}
// @ts-expect-error exact native serial pin is required
createViatomPc80({profile:"pc80b-150hz-v1",session:"native",source:options.source,expectedDeviceId:"selected",expectedInfoBytes:new Uint8Array(6),expectedDeviceType:11});
void nativePcHints;
const pc80=createHealthApi({d:viatomPc80Device({ecg:true,heartRate:true,events:true,profile:true},{
  profile:"pc80b-150hz-v1",source:options.source,expectedDeviceId:"selected",open:()=>pcFeed,
})}).device("d");
async function pcHints(){
  const r=await pc80.getEcg();if(r.status==="ok"){
    const raw:Uint16Array=r.data.ecg.rawWords;
    const counts:Uint16Array=r.data.ecg.values;
    const scaled:Float64Array|null=r.data.ecg.millivolts;
    void [raw,counts,scaled];
  }
  const p=decodeViatomPc80Packet(createViatomPc80Decoder().push(new Uint8Array())[0]);
  if(p.kind==="fast"&&p.result){const b:Uint8Array=p.result.calendarBcd;void b;}
  const m=pc80.api.connection().metadata();
  const rate:null=m.sampleRateHz;const ack:"host-provider"=m.nativeAckOwner;
  // @ts-expect-error feed adapter does not expose a native radio ACK method
  pc80.api.connection().acknowledge();
  // @ts-expect-error PC80 supplies no PPG signal in this profile
  pc80.getPpg();
  void [rate,ack];
}
void pcHints;
const hrLogOptions={profile:"er1-hr-3byte-v1",family:"er1",expectedVersion:7,expectedMagic:0xf1234567,
  checksum:"preserve",source:options.source,open:()=>new Uint8Array()} as const;
const analysisLogOptions={profile:"er2-analysis-32byte-v1",family:"er2",expectedVersion:7,
  checksum:"preserve",source:options.source,open:()=>new Uint8Array()} as const;
const hrLogHandle=createHealthApi({r:viatomEcgLogDevice({heartRate:true,activity:true,events:true},hrLogOptions)}).device("r");
const analysisLogHandle=createHealthApi({r:viatomEcgLogDevice({heartRate:true,events:true,profile:true},analysisLogOptions)}).device("r");
async function logHints(){
  const hr=await hrLogHandle.getHeartRate();
  if(hr.status==="ok"){const values:Uint8Array=hr.data.heartRate.values;void values;}
  const summary=await analysisLogHandle.getHeartRate();
  if(summary.status==="ok"){const values:Uint16Array=summary.data.heartRate.values;void values;}
  const row=analysisLogHandle.api.connection().readBlock(1).records[0];
  const result:number=row.result;const st:number=row.stRaw;const poor:boolean=row.diagnosis.isPoorSignal;
  const family:"er2"=analysisLogHandle.api.connection().metadata().family;
  // @ts-expect-error analysis rows have no native motion byte
  row.motion;
  // @ts-expect-error this definition has no sampled ECG waveform
  analysisLogHandle.getEcg();
  void [result,st,poor,family];
}
// @ts-expect-error analysis profile does not offer activity
viatomEcgLogDevice({activity:true},analysisLogOptions);
// @ts-expect-error native HR log requires exact magic
openViatomEcgLog(new Uint8Array(),{profile:"er1-hr-3byte-v1",family:"er1",expectedVersion:7,checksum:"preserve"});
// @ts-expect-error analysis profile has no established magic field
openViatomEcgLog(new Uint8Array(),{...analysisLogOptions,expectedMagic:0});
// @ts-expect-error profile cannot be paired with another family
openViatomEcgLog(new Uint8Array(),{...analysisLogOptions,family:"er1"});
void logHints;
const recordOptions = {
  family:"er2", profile:"er1-er2-10-20-v1",expectedVersion:7,
  expectedMagic:0xf1234567,checksum:"preserve",source:options.source,
  open:()=>new Uint8Array(),
} as const;
const recordedHandle = createHealthApi({r:viatomEcgRecordingDevice({ecg:true,profile:true},recordOptions)}).device("r");
async function recordedHints(){
  const result=await recordedHandle.getEcg();
  if(result.status==="ok"){
    const native:Int16Array=result.data.ecg.values;
    const family:"er2"=result.raw.metadata.family;
    const integrity:"unverified"=result.raw.metadata.integrity;
    if(result.raw.kind==="ecg-recording"){
      const offset:number=result.raw.block.compressedOffset;
      void offset;
    }
    void [native,family,integrity];
  }
  const reader=openViatomEcgRecording(new Uint8Array(),recordOptions);
  const family:"er2"=reader.metadata().family;
  const scaled:Float64Array|null=recordedHandle.api.connection().readBlock(1).wave.millivolts;
  // @ts-expect-error recorded ECG has no sampled heart-rate method
  recordedHandle.getHeartRate();
  // @ts-expect-error stored ECG has no radio configuration method
  recordedHandle.api.connection().getConfig();
  void [family,scaled];
}
// @ts-expect-error checksum acknowledgement is required
openViatomEcgRecording(new Uint8Array(),{family:"er1",profile:"er1-er2-10-20-v1",expectedVersion:7,expectedMagic:0});
// @ts-expect-error no stored monitor layout is inferred
openViatomEcgRecording(new Uint8Array(),{...recordOptions,family:"er3"});
// @ts-expect-error native recording has no stored PPG offer
viatomEcgRecordingDevice({ecg:true,ppg:true},recordOptions);
void recordedHints;
const monitorHandle = createHealthApi({
  m: viatomEcgDevice(
    {
      ecg: true,
      heartRate: true,
      oxygenSaturation: true,
      temperature: true,
      respiration: true,
      profile: true,
    },
    {
      family: "lepod",
      source: options.source,
      expectedDeviceId: options.expectedDeviceId,
      device: options.device,
      expectedBranch: "PINNED01",
      expectedFirmware: [1, 2, 3, 4],
      decode: {
        wave: { codec: "delta8-mask16-v1", expectedCompressionType: 3 },
      },
    },
  ),
}).device("m");
async function monitorHints() {
  await monitorHandle.start({});
  const c = monitorHandle.api.connection();
  const m = await c.getMode();
  const family: "lepod" = m.family;
  void family;
  const r = await monitorHandle.getEcg();
  if (r.status === "ok") {
    const values: Int16Array | undefined = r.data.ecg.decoded?.values;
    const rateCode: number | null = r.data.ecg.samplingRateCode;
    void [values, rateCode];
  }
  const t = await monitorHandle.getTemperature();
  if (t.status === "ok") {
    const value: Float64Array = t.data.temperature.values;
    const unit: "degC" = t.data.temperature.unit;
    void [value, unit];
  }
  const profile = await monitorHandle.getProfile();
  if (profile.status === "ok") {
    const rate: null = profile.data.profile.sampleRateHz;
    void rate;
  }
  const f = await c.readFile("record001");
  const fileFamily: "lepod" = f.family;
  void fileFamily;
  // @ts-expect-error monitor listing is not established by the audited SDK
  c.listFiles();
  await monitorHandle.disconnect();
}
void monitorHints;
// @ts-expect-error the unparameterized options union must also require monitor firmware pins
const missingMonitorPins: ViatomEcgOptions = {
  family: "er3",
  source: options.source,
  expectedDeviceId: options.expectedDeviceId,
  device: options.device,
};
void missingMonitorPins;
viatomEcgDevice(
  // @ts-expect-error ER1 does not acquire the monitor temperature channel
  { ecg: true, temperature: true },
  {
    family: "er1",
    source: options.source,
    expectedDeviceId: options.expectedDeviceId,
    device: options.device,
  },
);
const er3Payload = decodeViatomMonitorLive("er3", new Uint8Array(54));
const er3Flags: number = er3Payload.parameters.flags10;
const nullLead: boolean | null = er3Payload.parameters.leadOff.RA;
const lepodPayload = decodeViatomMonitorLive("lepod", new Uint8Array(50));
const lepodFlags: Uint8Array = lepodPayload.parameters.leadOffBytes22To23;
decodeViatomMonitorLive("lepod", new Uint8Array(50), {
  // @ts-expect-error Lepod decoding requires an explicit declared compression nibble
  wave: { codec: "delta8-mask16-v1" },
});
const er3RFlag: null = er3Payload.parameters.ecgRFlag;
const lepodRFlag: boolean = lepodPayload.parameters.ecgRFlag;
void [er3RFlag, lepodRFlag];
// @ts-expect-error current ER3 packed status flags do not exist in the Lepod parameter layout
lepodPayload.parameters.flags10;
const delta = createViatomDeltaDecoder({ channels: 8 });
const nativeCounts: Int16Array = delta.push(new Uint8Array()).values;
void [er3Flags, nullLead, lepodFlags, nativeCounts];
const ecg = createHealthApi({
  ecg: viatomEcgDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      family: "er1",
      source: options.source,
      expectedDeviceId: options.expectedDeviceId,
      device: options.device,
      calibration: "documented-0.002467",
    },
  ),
}).device("ecg");
async function ecgHints() {
  await ecg.start({});
  const p = await ecg.getProfile();
  if (p.status === "ok") {
    const family: "er1" = p.data.profile.info.family;
    void family;
  }
  const r = await ecg.getEcg();
  if (r.status === "ok") {
    const raw: Int16Array = r.data.ecg.values;
    const scaled: Float64Array | null = r.data.ecg.millivolts;
    const sampleRate: 125 = r.data.ecg.sampleRateHz;
    const wire: Uint8Array =
      r.raw.kind === "ecg-live" ? r.raw.frame.raw : new Uint8Array();
    void [raw, scaled, sampleRate, wire];
  }
  const c = ecg.api.connection();
  const f = await c.readFile("record001", {
    onChunk(chunk) {
      const family: "er1" = chunk.family;
      const original: Uint8Array = chunk.raw.payload;
      void [family, original];
    },
  });
  const family: "er1" = f.family;
  const uncertain: boolean | null = (await c.close()).fileReadClosed;
  void [family, uncertain];
  // @ts-expect-error ECG factory does not invent a PPG waveform
  ecg.getPpg();
  // @ts-expect-error no reset/measurement control is exposed by this read-only ECG route
  c.factoryReset();
  await ecg.disconnect();
  const er2 = createViatomEcg({
    family: "er2",
    source: options.source,
    expectedDeviceId: options.expectedDeviceId,
    device: options.device,
  });
  const er2Family: "er2" = (await er2.getInfo()).family;
  void er2Family;
  await er2.close();
}
void ecgHints;
viatomEcgDevice(
  { ecg: true },
  {
    // @ts-expect-error an unspecified ECG family cannot select a native profile
    family: "er4",
    source: options.source,
    expectedDeviceId: options.expectedDeviceId,
    device: options.device,
  },
);
declare const createCipher: ViatomCipherFactory;
const keyAccess: ViatomKeyReplyAccess = {
  mode: "oxy2-ble-key-reply",
  expectedBranch: "PINNED01",
  expectedFirmware: [1, 2, 3, 4],
  authEncoding: "sdk-bit-shifts",
  autoRtSwitch: 0,
  createCipher,
  transport: {
    deviceId: options.expectedDeviceId,
    attMtu: 517,
    notificationMode: "notification",
  },
};
viatomDevice(
  { heartRate: true, profile: true },
  { ...options, family: "oxy2", fileAccess: keyAccess },
);
function encryptedHints(p: ViatomOxy2Preparation) {
  if (p.profile === "oxy2-hid-key-reply") {
    const vendor: 0x1915 = p.transport.vendorId;
    const algorithm: "aes-128-ecb-pkcs7" = p.cipher;
    const plain: Uint8Array | undefined = p.configurationRaw.decodedPayload;
    void [vendor, algorithm, plain];
    // @ts-expect-error USB cipher receipt does not invent BLE MTU
    p.transport.attMtu;
  }
  if (p.profile === "oxy2-ble-key-reply") {
    const mtu: number = p.transport.attMtu;
    void mtu;
    // @ts-expect-error BLE cipher receipt has no HID descriptor
    p.transport.vendorId;
  }
}
void encryptedHints;
declare const hidDevice: ViatomHidDevice;
const usb = createHealthApi({
  usb: viatomDevice(
    { profile: true, heartRate: true },
    {
      family: "oxy2",
      source: options.source,
      expectedDeviceId: "usb-ring",
      hid: {
        id: "usb-ring",
        device: hidDevice,
        onReport: async (r) => {
          const original: Uint8Array = r.raw;
          const direction: "received" | "written" = r.direction;
          void [original, direction];
        },
      },
      fileAccess: {
        mode: "o2rings-hid-no-reply",
        expectedBranch: "2D010001",
        autoRtSwitch: 0,
      },
    },
  ),
}).device("usb");
async function usbHints() {
  await usb.start({});
  const p = await usb.getProfile();
  if (
    p.status === "ok" &&
    p.data.profile.preparation?.profile === "o2rings-hid-no-reply"
  ) {
    const vendor: 0x1915 = p.data.profile.preparation.transport.vendorId;
    void vendor;
    // @ts-expect-error USB preparation does not invent a negotiated BLE MTU
    p.data.profile.preparation.transport.attMtu;
  }
  const reports: number | undefined = usb.api.connection().stats()
    .hid?.receivedReports;
  void reports;
  await usb.disconnect();
}
void usbHints;
const nativeAccess: ViatomOxy2NativeAccess = {
  mode: "t8520-no-reply",
  expectedBranch: "2D010002",
  autoRtSwitch: 0,
  transport: {
    deviceId: options.expectedDeviceId,
    attMtu: 517,
    notificationMode: "notification",
  },
};
viatomDevice(
  { profile: true, heartRate: true },
  { ...options, family: "oxy2", fileAccess: nativeAccess },
);
viatomDevice(
  { profile: true },
  {
    ...options,
    family: "oxy2",
    fileAccess: {
      ...nativeAccess,
      transport: async ({ deviceId, signal }) => {
        const stopped: boolean = signal.aborted;
        void stopped;
        return { deviceId, attMtu: 517, notificationMode: "notification" };
      },
    },
  },
);
const live = createHealthApi({
  ring: viatomDevice(
    { heartRate: true, oxygenSaturation: true, ppg: true, profile: true },
    { ...options, family: "oxy2" },
  ),
}).device("ring");
async function use() {
  await live.start({});
  const r = await live.getHeartRate();
  if (r.status === "ok") {
    const v: Uint16Array = r.data.heartRate.values;
    const u: "bpm" = r.data.heartRate.unit;
    void [v, u];
  }
  const s = await live.getOxygenSaturation();
  if (s.status === "ok") {
    const v: Uint8Array = s.data.oxygenSaturation.values;
    const u: "%" = s.data.oxygenSaturation.unit;
    void [v, u];
  }
  const p = await live.getProfile();
  if (p.status === "ok") {
    const f: "oxy2" = p.data.profile.family;
    const sn: string = p.data.profile.info.serial;
    const switchReceipt: "zero-acknowledged" | undefined =
      p.data.profile.preparation?.autoRtSwitch;
    const rawConfig: Uint8Array | undefined =
      p.data.profile.preparation?.configurationRaw.payload;
    void [switchReceipt, rawConfig];
    void [f, sn];
  }
  const c = live.api.connection();
  const names = await c.listFiles();
  const unknownSize: null = names.files[0].size;
  const download = await c.readFile(names.files[0].name, {
    onChunk: (chunk) => {
      const payload: Uint8Array = chunk.raw.payload;
      const offset: number = chunk.offset;
      const owner: string = chunk.source.targetUserId;
      void [payload, offset, owner];
    },
  });
  const original: Uint8Array = download.bytes;
  const receipt: Uint8Array = download.end.raw;
  void [unknownSize, original, receipt];
  const brightness: number = (await c.getConfig()).brightness;
  const millivolts: number = (await c.getBattery()).millivolts;
  void [brightness, millivolts];
  // @ts-expect-error this selected device does not invent EEG data
  live.getEeg();
  // @ts-expect-error native tools have one canonical property
  live.specific;
  await live.disconnect();
  const oxy = createViatom({ ...options, family: "oxy" });
  await oxy.ready;
  const serial: string | number | undefined = (await oxy.getInfo()).SN;
  const fileVersion: string | number | undefined = oxy.metadata().info.FileVer;
  void fileVersion;
  void serial;
  // @ts-expect-error OxyII configuration commands are unavailable on native Oxy
  oxy.getConfig();
  await oxy.close();
}
viatomRecordingDevice(
  { heartRate: true, profile: true },
  { family: "oxy", source: options.source, open: () => new Uint8Array() },
);
viatomRecordingDevice(
  // @ts-expect-error stored oximetry files do not contain a PPG waveform
  { ppg: true },
  { family: "oxy", source: options.source, open: () => new Uint8Array() },
);
// @ts-expect-error unsupported selected metric must be rejected even alongside a valid one
viatomDevice({ heartRate: true, eeg: true }, { ...options, family: "oxy2" });
void use;
const wrongBranch: ViatomOxy2NativeAccess = {
  ...nativeAccess,
  // @ts-expect-error unsupported firmware requires a separately specified route
  expectedBranch: "2D010003",
};
void wrongBranch;
import {viatomCheckmeLeLogDevice,viatomCheckmeLeRecordingDevice} from "../dist/local/viatom.js";
const checkmeLog=createHealthApi({d:viatomCheckmeLeLogDevice({temperature:true,profile:true},{
  profile:"checkme-le-fixed-records-v1",kind:"temperature",checksum:"preserve",source:options.source,open:()=>new Uint8Array(),
})}).device("d");
const checkmeRecord=createHealthApi({d:viatomCheckmeLeRecordingDevice({ecg:true,heartRate:true},{
  profile:"checkme-le-ecg-21-v1",checksum:"preserve",source:options.source,open:()=>new Uint8Array(),
})}).device("d");
async function checkmeHints(){
  const t=await checkmeLog.getTemperature();if(t.status==="ok"){
    const v:Float32Array=t.data.temperature.values;const u:"degC"=t.data.temperature.unit;void [v,u];
  }
  const row=checkmeLog.api.connection().readBlock().records[0];
  const bits:number=row.temperatureRawBits;void bits;
  const e=await checkmeRecord.getEcg();if(e.status==="ok"){const v:Int16Array=e.data.ecg.values;const hz:500=e.data.ecg.sampleRateHz;void[v,hz];}
  const h=await checkmeRecord.getHeartRate();if(h.status==="ok"){const v:Uint16Array=h.data.heartRate.values;const hz:1=h.data.heartRate.sampleRateHz;void[v,hz];}
  // @ts-expect-error temperature records contain no ECG waveforms
  checkmeLog.getEcg();
  // @ts-expect-error selected row kind narrows native fields
  row.heartRate;
  // @ts-expect-error recording profile does not provide PPG
  checkmeRecord.getPpg();
}
// @ts-expect-error ECG index rows cannot supply sampled heart rate
viatomCheckmeLeLogDevice({heartRate:true},{profile:"checkme-le-fixed-records-v1",kind:"ecg",checksum:"preserve",source:options.source,open:()=>new Uint8Array()});
void checkmeHints;
import {createViatomCheckmeLe,type ViatomCheckmeLeNativeOptions}from"../dist/local/viatom.js";
declare const checkmeNativeOptions:ViatomCheckmeLeNativeOptions;
const checkmeNative=createViatomCheckmeLe(checkmeNativeOptions);
const {source:checkmeSource,...checkmeSetup}=checkmeNativeOptions;
const nativeCheckmeFile=createHealthApi({d:viatomCheckmeLeRecordingDevice({ecg:true,heartRate:true},{
 profile:"checkme-le-ecg-21-v1",checksum:"preserve",source:checkmeSource,native:{...checkmeSetup,fileName:"selected-recording"},
})}).device("d");
async function nativeCheckmeHints(){
 const serial:string=(await checkmeNative.getInfo()).SN;
 const kind:"oximetry"=(await checkmeNative.readLog("oximetry")).metadata.kind;
 const file=await checkmeNative.readFile("selected");const ack:0|number=file.end.status;
 const receipt=nativeCheckmeFile.api.connection().acquisition();if(receipt){const closed:boolean|null=receipt.close.fileReadClosed;void closed;
 // @ts-expect-error acquisition receipts do not retain another full file copy
 receipt.download.bytes;
 }
 void[serial,kind,ack];
}
// @ts-expect-error native recording setup requires an explicit selected filename
viatomCheckmeLeRecordingDevice({ecg:true},{profile:"checkme-le-ecg-21-v1",checksum:"preserve",source:checkmeSource,native:checkmeSetup});
void nativeCheckmeHints;
import{createViatomCheckmePod,viatomCheckmePodDevice,viatomCheckmePodLogDevice,type ViatomCheckmePodOptions}from"../dist/local/viatom.js";
declare const podOptions:ViatomCheckmePodOptions;
const pod=createHealthApi({d:viatomCheckmePodDevice({heartRate:true,ppg:true,temperature:true,profile:true},podOptions)}).device("d");
const{source:podSource,...podNative}=podOptions;
const podStored=createHealthApi({d:viatomCheckmePodLogDevice({heartRate:true,temperature:true,profile:true},{profile:"checkme-pod-oxit17-v1",checksum:"preserve",source:podSource,native:podNative})}).device("d");
async function podHints(){
 const p=await pod.getPpg();if(p.status==="ok"){const words:Int16Array=p.data.ppg.values;const hz:125=p.data.ppg.sampleRateHz;void[words,hz];}
 const h=await pod.getHeartRate();if(h.status==="ok"){const words:Uint16Array=h.data.heartRate.values;void words;}
 const branch:string=pod.api.connection().metadata().info.BranchCode;
 const t=await podStored.getTemperature();if(t.status==="ok"){const values:Float64Array=t.data.temperature.values;void values;}
 const row=podStored.api.connection().readBlock().records[0];const nativeWord:number=row.temperatureRaw;
 const receipt=podStored.api.connection().acquisition();if(receipt){const profile:"checkme-pod-classic-v1"=receipt.metadata.profile;void profile;}
 const client=createViatomCheckmePod(podOptions);const records:number=(await client.readLog()).metadata.records;void[branch,nativeWord,records];
 // @ts-expect-error Pod pulse waveform is not ECG
 pod.getEcg();
 // @ts-expect-error Stored oxi_T rows have no sampled PPG waveform
 podStored.getPpg();
}
void podHints;
import{createViatomCheckmeMonitor,viatomCheckmeMonitorDevice,type ViatomCheckmeMonitorOptions}from"../dist/local/viatom.js";
declare const monitorOptions:ViatomCheckmeMonitorOptions;
const checkmeMonitor=createHealthApi({d:viatomCheckmeMonitorDevice({ecg:true,ppg:true,heartRate:true,profile:true},monitorOptions)}).device("d");
async function checkmeMonitorHints(){
 const e=await checkmeMonitor.getEcg();if(e.status==="ok"){const words:Int16Array=e.data.ecg.values;const mv:Float64Array|null=e.data.ecg.millivolts;const hz:25=e.data.ecg.sampleRateHz;void[words,mv,hz];}
 const p=await checkmeMonitor.getPpg();if(p.status==="ok"){const words:Uint16Array=p.data.ppg.values;void words;}
 const c=createViatomCheckmeMonitor(monitorOptions);const identity:"selected-device-only"=c.metadata().identity;
 const receipt=await checkmeMonitor.api.connection().requestStream();const ack:"transport-write-only"=receipt.acknowledgement;void[identity,ack];
 // @ts-expect-error established stream provides no native serial/INFO transaction
 c.getInfo();
 // @ts-expect-error temperature is not in the reviewed Monitor frame
 checkmeMonitor.getTemperature();
}
void checkmeMonitorHints;
import { openViatomCheckmeProLog, viatomCheckmeProLogDevice, viatomCheckmeProLogName } from "../dist/local/viatom.js";
const proTemperature = createHealthApi({ d: viatomCheckmeProLogDevice({ temperature: true, profile: true }, { profile: "checkme-pro-fixed-records-v1", selection: { kind: "temperature" }, checksum: "preserve", source: options.source, open: () => new Uint8Array() }) }).device("d");
const proUsers = openViatomCheckmeProLog(new Uint8Array(), { profile: "checkme-pro-fixed-records-v1", selection: { kind: "users" }, checksum: "preserve" });
async function checkmeProHints() {
  const r = await proTemperature.getTemperature(); if (r.status === "ok") { const raw: number = r.data.temperature.records[0].temperatureRaw; const kind: "temperature" = r.data.temperature.records[0].kind; void [raw, kind]; }
  const userId: number = proUsers.readBlock().records[0].deviceUserId;
  const name: string = viatomCheckmeProLogName({ kind: "glucose", deviceUserId: userId }); void name;
  // @ts-expect-error Pro users are not oximetry records
  proUsers.readBlock().records[0].pulseRate;
  // @ts-expect-error temperature lists contain no ECG waveforms
  proTemperature.getEcg();
  // @ts-expect-error no native transport is claimed by the finite list reader
  proTemperature.api.connection().getInfo();
}
// @ts-expect-error device-user-scoped list requires explicit device user ID
viatomCheckmeProLogName({ kind: "glucose" });
// @ts-expect-error unscoped user list cannot be scoped by an app/device ID
viatomCheckmeProLogName({ kind: "users", deviceUserId: 1 });
// @ts-expect-error ECG index lists do not contain waveform samples
viatomCheckmeProLogDevice({ ecg: true }, { profile: "checkme-pro-fixed-records-v1", selection: { kind: "ecg" }, checksum: "preserve", source: options.source, open: () => new Uint8Array() });
void checkmeProHints;
import { createViatomCheckmePro, type ViatomCheckmeProNativeOptions } from "../dist/local/viatom.js";
declare const proNativeOptions: ViatomCheckmeProNativeOptions;
const proNative=createViatomCheckmePro(proNativeOptions);
const {source:proSource,...proNativeSetup}=proNativeOptions;
const proNativeList=createHealthApi({d:viatomCheckmeProLogDevice({glucose:true},{profile:"checkme-pro-fixed-records-v1",selection:{kind:"glucose",deviceUserId:7},checksum:"preserve",source:proSource,native:proNativeSetup})}).device("d");
async function proNativeHints(){
 const branch:string=(await proNative.getInfo()).BranchCode;
 const list=await proNative.readLog({kind:"glucose",deviceUserId:7});const kind:"glucose"=list.metadata.selection.kind;
 const receipt=proNativeList.api.connection().acquisition();if(receipt){const profile:"checkme-pro-classic-v1"=receipt.metadata.profile;const ack:number=receipt.download.end.status;void[profile,ack];
 // @ts-expect-error receipt does not duplicate the full-file bytes
 receipt.download.bytes;
 }
 void[branch,kind];
 // @ts-expect-error file/control handle does not claim live EEG or ECG acquisition
 proNative.read();
}
// @ts-expect-error native readLog requires explicit device-local user ID for glucose
proNative.readLog({kind:"glucose"});
// @ts-expect-error one source route,not both loader and native acquisition
viatomCheckmeProLogDevice({glucose:true},{profile:"checkme-pro-fixed-records-v1",selection:{kind:"glucose",deviceUserId:7},checksum:"preserve",source:proSource,native:proNativeSetup,open:()=>new Uint8Array()});
void proNativeHints;
import{createViatomCheckmeProLive,viatomCheckmeProLiveDevice,type ViatomCheckmeProLiveOptions}from"../dist/local/viatom.js";
declare const proLiveOptions:ViatomCheckmeProLiveOptions;
const proLive=createHealthApi({d:viatomCheckmeProLiveDevice({ecg:true,ppg:true,profile:true},proLiveOptions)}).device("d");
async function proLiveHints(){
 const e=await proLive.getEcg();if(e.status==="ok"){const values:Int16Array=e.data.ecg.values;const hz:125=e.data.ecg.sampleRateHz;const mv:Float64Array|null=e.data.ecg.millivolts;void[values,hz,mv];}
 const p=await proLive.getPpg();if(p.status==="ok"){const values:Uint16Array=p.data.ppg.values;const hz:null=p.data.ppg.sampleRateHz;void[values,hz];}
 const native=createViatomCheckmeProLive(proLiveOptions);const controls:"not-established"=native.metadata().controls;void controls;
 // @ts-expect-error passive Pro stream exposes no invented control request
 native.requestStream();
 // @ts-expect-error passive Pro stream exposes no INFO/serial transaction
 native.getInfo();
 // @ts-expect-error Pro live frame has no temperature channel
 proLive.getTemperature();
}
void proLiveHints;
import{viatomCheckmeProRecordingDevice,viatomCheckmeProSleepDevice,openViatomCheckmeProRecording}from"../dist/local/viatom.js";
const proEcgStored=createHealthApi({d:viatomCheckmeProRecordingDevice({ecg:true,heartRate:true,profile:true},{profile:"checkme-pro-ecg-21-v1",checksum:"preserve",source:proSource,native:{...proNativeSetup,fileName:"selected"}})}).device("d");
const proSleepStored=createHealthApi({d:viatomCheckmeProSleepDevice({sleep:true,heartRate:true,oxygenSaturation:true,profile:true},{profile:"checkme-pro-sleep-2byte-v1",checksum:"preserve",source:proSource,open:()=>new Uint8Array()})}).device("d");
async function proRecordingHints(){
 const e=await proEcgStored.getEcg();if(e.status==="ok"){const rate:500=e.data.ecg.sampleRateHz;const words:Int16Array=e.data.ecg.values;void[rate,words];}
 const h=await proEcgStored.getHeartRate();if(h.status==="ok"){const rate:null=h.data.heartRate.sampleRateHz;const words:Uint16Array=h.data.heartRate.values;void[rate,words];}
 const s=await proSleepStored.getSleep();if(s.status==="ok"){const oxygen:Uint8Array=s.data.sleep.oxygenSaturation;const pulse:Uint8Array=s.data.sleep.pulseRate;const step:2=s.data.sleep.pointIntervalSeconds;void[oxygen,pulse,step];}
 const row=openViatomCheckmeProRecording(new Uint8Array(21),{profile:"checkme-pro-ecg-21-v1",checksum:"preserve"}).metadata();const qrs:number=row.summary.qrsRaw;void qrs;
 // @ts-expect-error ECG recordings contain no PPG
 proEcgStored.getPpg();
 // @ts-expect-error sleep points contain no EEG/ECG waveform
 proSleepStored.getEcg();
 // @ts-expect-error native file name is required
 viatomCheckmeProRecordingDevice({ecg:true},{profile:"checkme-pro-ecg-21-v1",checksum:"preserve",source:proSource,native:proNativeSetup});
}
void proRecordingHints;
import{decodeViatomBp2Live,decodeViatomBp2Status,createViatomDecoder}from"../dist/local/viatom.js";
function bp2Hints(payload:Uint8Array){
 const r=decodeViatomBp2Live(payload,{profile:"bp2-sdk139-rt",calibration:"sdk-0.003098"});
 const words:Int16Array=r.wave.values;const marker:Uint8Array=r.wave.sdkZeroMarker;const rate:250|null=r.wave.documentedSampleRateHz;
 if(r.parameter.kind==="bp-result"){const sys:number=r.parameter.systolicRaw;void sys;}
 if(r.parameter.kind==="ecg-measuring"){const duration:number=r.parameter.durationRaw;void duration;
  // @ts-expect-error native duration has no inferred seconds field
  r.parameter.durationSeconds;
 }
 const battery:number=decodeViatomBp2Status(payload,{profile:"bp2-sdk139-rt"}).battery.percentRaw;
 const decoder=createViatomDecoder("bp2");void[words,marker,rate,battery,decoder];
 // @ts-expect-error BP2W is a different protocol profile
 decodeViatomBp2Live(payload,{profile:"bp2w"});
 // @ts-expect-error explicit profile required
 decodeViatomBp2Live(payload,{});
}
void bp2Hints;
import{createViatomBp2,viatomBp2Device,type ViatomBp2NativeOptions}from"../dist/local/viatom.js";
function bp2NativeHints(options:ViatomBp2NativeOptions){
 const native=createViatomBp2(options);const d=createHealthApi({d:viatomBp2Device({ecg:true,heartRate:true,bloodPressure:true,profile:true},options)}).device("d");
 async function hints(){const s=await native.getStatus();const p:number=s.data.battery.percentRaw;
  const e=await d.getEcg();if(e.status==="ok"){const raw:Int16Array=e.data.ecg.values;void raw;}
  const h=await d.getHeartRate();if(h.status==="ok"){const origin:"ecg"|"pulse"=h.data.heartRate.origin;void origin;}
  const b=await d.getBloodPressure();if(b.status==="ok"){const unit:"native"=b.data.bloodPressure.pressureUnit;void unit;}
  const live=await d.api.connection().read();const tag:"bp2-live"=live.kind;void[p,tag];
  // @ts-expect-error BP2 exposes no invented PPG route
  d.getPpg();
  // @ts-expect-error read-only session has no stimulation/measurement control
  native.startMeasurement();
  // @ts-expect-error configuration is a raw native frame,not an assumed schema
  (await native.getConfig()).soundOn;
 }
 void hints;
 // @ts-expect-error caller must explicitly select reply-counter policy
 createViatomBp2({...options,responseCounter:"auto"});
}
void bp2NativeHints;
import{openViatomBp2Recording,viatomBp2RecordingDevice}from"../dist/local/viatom.js";
function bp2StoredHints(bytes:Uint8Array,setup:ViatomBp2NativeOptions){
 const {source,...native}=setup;
 const d=createHealthApi({d:viatomBp2RecordingDevice({ecg:true,heartRate:true,profile:true},{profile:"bp2-sdk139-stored",kind:"ecg",expectedVersion:1,checksum:"preserve",source,native:{...native,fileName:"selected"}})}).device("d");
 const p=createHealthApi({d:viatomBp2RecordingDevice({bloodPressure:true,heartRate:true},{profile:"bp2-sdk139-stored",kind:"blood-pressure",expectedVersion:1,checksum:"preserve",source,open:()=>bytes})}).device("d");
 const reader=openViatomBp2Recording(bytes,{profile:"bp2-sdk139-stored",kind:"ecg",expectedVersion:1,checksum:"preserve"});const words:Int16Array=reader.readBlock().data.values;const rate:125=reader.metadata().sampleRateHz;void[words,rate];
 async function hints(){const e=await d.getEcg();if(e.status==="ok"){const values:Int16Array=e.data.ecg.values;void values;}
  const b=await p.getBloodPressure();if(b.status==="ok"){const sys:number=b.data.bloodPressure.systolicRaw;void sys;}
  const hr=await d.getHeartRate();if(hr.status==="ok"){const origin:"recording-summary"=hr.data.heartRate.origin;void origin;}
  const end:boolean|null=d.api.connection().acquisition()?.close.fileReadClosed??null;void end;
  // @ts-expect-error stored ECG definition has no blood-pressure getter
  d.getBloodPressure();
  // @ts-expect-error stored BP definition has no ECG getter
  p.getEcg();
 }
 void hints;
 // @ts-expect-error explicit file version required
 openViatomBp2Recording(bytes,{profile:"bp2-sdk139-stored",kind:"ecg",checksum:"preserve"});
}
void bp2StoredHints;
import{viatomCheckmeProRecordingName}from"../dist/local/viatom.js";
function proNameHints(bytes:Uint8Array){
 const row=openViatomCheckmeProLog(bytes,{profile:"checkme-pro-fixed-records-v1",selection:{kind:"ecg"},checksum:"preserve"}).readBlock(1).records[0];
 const maybe:string|null=row.recordingName;const name:string=viatomCheckmeProRecordingName(row.calendar);const revalidated:string=viatomCheckmeProRecordingName({...row.calendar,valid:false});void[maybe,name,revalidated];
 const summary=openViatomCheckmeProLog(bytes,{profile:"checkme-pro-fixed-records-v1",selection:{kind:"temperature"},checksum:"preserve"}).readBlock(1).records[0];
 // @ts-expect-error temperature summaries have no established standalone recording file
 summary.recordingName;
 // @ts-expect-error formatter takes civil fields,not epoch milliseconds
 viatomCheckmeProRecordingName(Date.now());
}
void proNameHints;
