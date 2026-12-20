import {
  viatomBp2Device,viatomBp2RecordingDevice,
  createViatom,openViatomCheckmeProLog,viatomCheckmeProRecordingName,
  viatomDevice,
  viatomRecordingDevice,
  viatomEcgDevice,
  viatomEcgRecordingDevice,
  viatomEcgLogDevice,
  viatomPc80Device,
  createViatomPc80,
  viatomPc80RecordingDevice,
  viatomCheckmeLeLogDevice,
  viatomCheckmeLeRecordingDevice,
  viatomCheckmePodDevice,
  viatomCheckmePodLogDevice,
  viatomCheckmeMonitorDevice,
  viatomCheckmeProLiveDevice,
  viatomCheckmeProRecordingDevice,viatomCheckmeProSleepDevice,
  viatomCheckmeProLogDevice,
  createViatomEcg,
} from "health-codec/local/viatom";
import { fixture, recording, source } from "./fixtures/viatom.mjs";
import{bp2Stored,bp2Files,bp2StoredOptions}from"./fixtures/viatom-bp2-recordings.mjs";
import{bp2Native}from"./fixtures/viatom-bp2-native.mjs";
import{bp2Payload}from"./fixtures/viatom-bp2.mjs";
import { fileFixture, nativeName } from "./fixtures/viatom-files.mjs";
import { authFixture } from "./fixtures/viatom-auth.mjs";
import { hidFixture } from "./fixtures/viatom-hid.mjs";
import { cipherFixture, fixtureKey } from "./fixtures/viatom-cipher.mjs";
import { createViatomNodeCipher } from "health-codec-node/viatom";
import { createCipheriv, createDecipheriv } from "node:crypto";
import { ecgFixture } from "./fixtures/viatom-ecg.mjs";
import { monitorSessionFixture } from "./fixtures/viatom-monitor-session.mjs";
import {
  defineHealthDevice,
  healthReady,
  healthReading,
} from "health-codec/api";
import {ecgRecording,fileOptions} from "./fixtures/viatom-ecg-recording.mjs";
import {logProfiles,logOptions,ecgLog} from "./fixtures/viatom-ecg-logs.mjs";
import {pc80fixture} from "./fixtures/viatom-pc80.mjs";
import {pc80native} from "./fixtures/viatom-pc80-native.mjs";
import {pc80recordnative,scpOptions} from "./fixtures/viatom-pc80-recording.mjs";
import {logKinds as checkmeKinds,logOptions as checkmeOptions,recordOptions as checkmeRecordOptions,checkmeLog,checkmeRecording}from"./fixtures/viatom-checkme-le.mjs";
import {nativeCheckme,checkmeName}from"./fixtures/viatom-checkme-le-native.mjs";
import{podNative,podLogOptions}from"./fixtures/viatom-checkme-pod.mjs";
import{monitorNative}from"./fixtures/viatom-checkme-monitor.mjs";
import{proKinds,proOptions,proLog}from"./fixtures/viatom-checkme-pro.mjs";
import{nativePro}from"./fixtures/viatom-checkme-pro-native.mjs";
import{proLiveNative}from"./fixtures/viatom-checkme-pro-live.mjs";
import{proRecordingOptions,proSleepOptions,proRecording,proSleep,proRecordingNames,nativeProRecordings}from"./fixtures/viatom-checkme-pro-recordings.mjs";
const peer = {
  encrypt(p) {
    const c = createCipheriv("aes-128-ecb", fixtureKey, null);
    return new Uint8Array(Buffer.concat([c.update(p), c.final()]));
  },
  decrypt(p) {
    const c = createDecipheriv("aes-128-ecb", fixtureKey, null);
    return new Uint8Array(Buffer.concat([c.update(p), c.final()]));
  },
};
const encryptedOptions = () => {
  const f = cipherFixture(peer);
  return {
    ...f.options,
    fileAccess: {
      ...f.options.fileAccess,
      createCipher: createViatomNodeCipher,
    },
  };
};
export function createDevices() {
  const devices = Object.fromEntries(
    ["oxy", "oxy2"].flatMap((family) => [
      [
        family,
        {
          device: viatomDevice(
            {
              heartRate: true,
              oxygenSaturation: true,
              ppg: true,
              profile: true,
            },
            fixture(family).options,
          ),
          setup: {},
        },
      ],
      [
        family + "-file",
        {
          device: viatomRecordingDevice(
            {
              heartRate: true,
              oxygenSaturation: true,
              events: true,
              profile: true,
            },
            { family, source, open: () => recording(family), batchSamples: 1 },
          ),
          setup: {},
        },
      ],
      [
        family + "-downloaded",
        {
          device: viatomRecordingDevice(
            { heartRate: true, profile: true },
            {
              family,
              source,
              batchSamples: 1,
              open: async (signal) => {
                const c = createViatom({
                  ...fileFixture(family).options,
                  signal,
                });
                await c.ready;
                try {
                  const names = await c.listFiles();
                  if (names.files[0].name !== nativeName)
                    throw Error("native filename");
                  return (await c.readFile(nativeName, { signal })).bytes;
                } finally {
                  const r = await c.close();
                  if (r.fileReadClosed !== true) throw Error("native END");
                }
              },
            },
          ),
          setup: {},
        },
      ],
    ]),
  );
  devices["oxy2-native"] = {
    device: viatomDevice(
      { profile: true, heartRate: true },
      authFixture().options,
    ),
    setup: {},
  };
  devices["oxy2-native-downloaded"] = {
    device: viatomRecordingDevice(
      { heartRate: true, profile: true },
      {
        family: "oxy2",
        source,
        batchSamples: 1,
        open: async (signal) => {
          const c = createViatom({ ...authFixture().options, signal });
          try {
            await c.ready;
            return (await c.readFile(nativeName, { signal })).bytes;
          } finally {
            const r = await c.close();
            if (
              r.autoRtSwitch !== "zero-acknowledged" ||
              r.fileReadClosed !== true
            )
              throw Error("native receipt");
          }
        },
      },
    ),
    setup: {},
  };
  devices["oxy2-hid"] = {
    device: viatomDevice(
      { profile: true, heartRate: true, ppg: true },
      hidFixture({ native: true }).options,
    ),
    setup: {},
  };
  devices["oxy2-hid-downloaded"] = {
    device: viatomRecordingDevice(
      { profile: true, heartRate: true },
      {
        family: "oxy2",
        source: { ...source, transport: "web-hid" },
        batchSamples: 1,
        open: async (signal) => {
          const f = hidFixture({ native: true }),
            c = createViatom({ ...f.options, signal });
          try {
            await c.ready;
            return (await c.readFile(nativeName, { signal })).bytes;
          } finally {
            const r = await c.close();
            if (
              !r.fileReadClosed ||
              r.autoRtSwitch !== "zero-acknowledged" ||
              f.device.opened
            )
              throw Error("HID close receipt");
          }
        },
      },
    ),
    setup: {},
  };
  devices["oxy2-encrypted"] = {
    device: viatomDevice(
      { profile: true, heartRate: true, ppg: true },
      encryptedOptions(),
    ),
    setup: {},
  };
  devices["oxy2-encrypted-downloaded"] = {
    device: viatomRecordingDevice(
      { profile: true, heartRate: true },
      {
        family: "oxy2",
        source,
        batchSamples: 1,
        open: async (signal) => {
          const c = createViatom({ ...encryptedOptions(), signal });
          try {
            await c.ready;
            return (await c.readFile(nativeName, { signal })).bytes;
          } finally {
            const r = await c.close();
            if (!r.cipherClosed || !r.fileReadClosed || r.forced)
              throw Error("cipher receipt");
          }
        },
      },
    ),
    setup: {},
  };
  for (const family of ["er1", "er2"])
    devices[family] = {
      device: viatomEcgDevice(
        { ecg: true, heartRate: true, profile: true },
        {
          ...ecgFixture(family).options,
          calibration:
            family === "er1" ? "documented-0.002467" : "native-counts",
        },
      ),
      setup: {},
    };
  for (const family of ["er3", "lepod"]) {
    const options = () => {
      const o = monitorSessionFixture(family).options;
      o.decode.wave.calibration = "sdk-0.00244140625";
      return o;
    };
    devices[family] = {
      device: viatomEcgDevice({ecg:true, heartRate:true, oxygenSaturation:true,
        temperature:true, respiration:true, profile:true}, options()), setup:{}
    };
    // Trusted test-only download route; no production recording decoder is implied.
    devices[family + "-downloaded"] = {
      device: defineHealthDevice({id: family + "-downloaded", transport:"bluetooth",
        setup:async()=>healthReady({}),
        getProfile:async()=>{
          const c=createViatomEcg(options());
          try {
            await c.ready;
            const file=await c.readFile(nativeName);
            return healthReading(file,file);
          } finally {
            const r=await c.close();
            if(r.fileReadClosed!==true)throw Error("monitor END");
          }
        }
      }), setup:{}
    };
  }
  for(const family of ["er1","er2"])
    devices[family+"-recording"]={device:viatomEcgRecordingDevice({ecg:true,profile:true},
      {...fileOptions(family),source,open:()=>ecgRecording(),batchSamples:3,calibration:"documented-0.002467"}),setup:{}};
  for(const profile of logProfiles)devices[profile]={device:viatomEcgLogDevice({heartRate:true,events:true,profile:true},
    {...logOptions(profile),source,open:()=>ecgLog(profile),batchRecords:2}),setup:{}};
  devices.pc80={device:viatomPc80Device({ecg:true,heartRate:true,events:true,profile:true},
    {...pc80fixture().options,calibration:"documented-centered-1/330"}),setup:{}};
  devices["pc80-scp"]={device:viatomPc80RecordingDevice({ecg:true,profile:true},{
    ...scpOptions,source,batchSamples:4096,
    open:async(signal)=>{
      const client=createViatomPc80({...pc80recordnative().options,signal});
      try { await client.ready;return (await client.readRecording({signal})).bytes; }
      finally { const receipt=await client.close();if(receipt.forced||!receipt.linkClosed)throw Error("PC80 fixture cleanup failed"); }
    },
  }),setup:{}};
  devices["pc80-native"]={device:viatomPc80Device({ecg:true,heartRate:true,events:true,profile:true},
    {...pc80native({live:true}).options,calibration:"documented-centered-1/330"}),setup:{}};
  for(const kind of checkmeKinds){const metrics=kind==="ecg"?{events:true}:kind==="temperature"?{temperature:true}:{heartRate:true,oxygenSaturation:true};
    devices[`checkme-le-${kind}`]={device:viatomCheckmeLeLogDevice({...metrics,profile:true},{...checkmeOptions(kind),source,open:()=>checkmeLog(kind),batchRecords:2}),setup:{}};
  }
  devices["checkme-le-recording"]={device:viatomCheckmeLeRecordingDevice({ecg:true,heartRate:true,profile:true},{...checkmeRecordOptions,source,open:()=>checkmeRecording(),batchSamples:2,calibration:"documented-4033/3145632"}),setup:{}};
  for(const recording of[false,true]){
    const f=nativeCheckme(),{source:nativeSource,...native}=f.options;
    const definition=recording?viatomCheckmeLeRecordingDevice({ecg:true,heartRate:true,profile:true},{...checkmeRecordOptions,source:nativeSource,native:{...native,fileName:checkmeName}}):viatomCheckmeLeLogDevice({heartRate:true,profile:true},{...checkmeOptions("daily-check"),source:nativeSource,native});
    devices[recording?"checkme-le-native-recording":"checkme-le-native-log"]={device:{...definition,setup:async(...args)=>{
      const r=await definition.setup(...args),receipt=r.session.acquisition();
      if(!receipt.close.fileReadClosed||!receipt.close.linkClosed||receipt.download.end.status!==0||!f.link.closed)throw Error("Checkme native fixture END/close");return r;
    }},setup:{}};
  }
  devices["checkme-pod-live"]={device:viatomCheckmePodDevice({heartRate:true,oxygenSaturation:true,temperature:true,ppg:true,profile:true},podNative().options),setup:{}};
  const pod=podNative(),{source:podSource,...podOptions}=pod.options;
  const storedPod=viatomCheckmePodLogDevice({heartRate:true,temperature:true,profile:true},{...podLogOptions,source:podSource,native:podOptions});
  devices["checkme-pod-log"]={device:{...storedPod,setup:async(...args)=>{const r=await storedPod.setup(...args),receipt=r.session.acquisition();if(receipt.close.fileReadClosed!==true||!receipt.close.linkClosed||!pod.link.closed)throw Error("Pod log END/close");return r;}},setup:{}};
  const monitor=monitorNative({initialFrames:5});
  for(const kind of proKinds){const metric={users:"events",ecg:"events",oximetry:"heartRate",temperature:"temperature",sleep:"sleep","blood-pressure":"bloodPressure","daily-check":"oxygenSaturation",pedometer:"steps",glucose:"glucose"}[kind];
    devices["checkme-pro-"+kind]={device:viatomCheckmeProLogDevice({[metric]:true,profile:true},{...proOptions(kind),source,open:()=>proLog(kind),batchRecords:2}),setup:{}};
  }
  for(const kind of proKinds){const f=nativePro(),{source,...native}=f.options,metric={users:"events",ecg:"events",oximetry:"heartRate",temperature:"temperature",sleep:"sleep","blood-pressure":"bloodPressure","daily-check":"oxygenSaturation",pedometer:"steps",glucose:"glucose"}[kind];
    devices["checkme-pro-native-"+kind]={device:viatomCheckmeProLogDevice({[metric]:true,profile:true},{...proOptions(kind),source,native,batchRecords:2}),setup:{}};
  }
  for(const mode of["file","native"])for(const kind of["ecg","sleep"]){const f=nativeProRecordings(),{source,...native}=f.options,config=mode==="native"?{native:{...native,fileName:proRecordingNames[kind]}}:{open:()=>kind==="ecg"?proRecording():proSleep()};
    devices["checkme-pro-recording-"+kind+"-"+mode]={device:kind==="ecg"?viatomCheckmeProRecordingDevice({ecg:true,heartRate:true,profile:true},{...proRecordingOptions,source,...config,calibration:"sdk-4033/3145632",batchSamples:2}):viatomCheckmeProSleepDevice({sleep:true,heartRate:true,oxygenSaturation:true,profile:true},{...proSleepOptions,source,...config,batchPoints:2}),setup:{}};
  }
  devices["checkme-pro-live"]={device:viatomCheckmeProLiveDevice({ecg:true,ppg:true,heartRate:true,oxygenSaturation:true,events:true,profile:true},{...proLiveNative({initialFrames:5}).options,calibration:"sdk-4033/393204*1.05"}),setup:{}};
  devices["checkme-monitor"]={device:viatomCheckmeMonitorDevice({ecg:true,ppg:true,heartRate:true,oxygenSaturation:true,events:true,profile:true},{...monitor.options,calibration:"sdk-4033/393204*1.05"}),setup:{}};
  devices["bp2-ecg"]={device:viatomBp2Device({ecg:true,heartRate:true,profile:true},{...bp2Native().options,calibration:"sdk-0.003098"}),setup:{}};
  devices["bp2-bp"]={device:viatomBp2Device({bloodPressure:true,heartRate:true,events:true,profile:true},bp2Native({payload:bp2Payload({type:1})}).options),setup:{}};
  for(const kind of["ecg","blood-pressure"])for(const mode of["file","native"]){const f=bp2Files(kind),{source,...native}=f.options,config=mode==="native"?{native:{...native,fileName:f.fileName}}:{open:()=>bp2Stored(kind)},metric=kind==="ecg"?"ecg":"bloodPressure";
    const definition=viatomBp2RecordingDevice({[metric]:true,heartRate:true,profile:true},{...bp2StoredOptions(kind),source,...config,calibration:"sdk-0.003098"});
    devices["bp2-stored-"+kind+"-"+mode]={device:{...definition,setup:async(...args)=>{const r=await definition.setup(...args);if(mode==="native"&&(!f.link.closed||r.session.acquisition().close.fileReadClosed!==true))throw Error("BP2 stored END/close");return r;}},setup:{}};
  }
  for(const kind of["ecg","sleep"]){const index=openViatomCheckmeProLog(proLog(kind),proOptions(kind)),row=index.readBlock(1).records[0],name=row.recordingName;if(name!==viatomCheckmeProRecordingName(row.calendar))throw Error("Pro native name projection");index.close();
    const f=nativePro({files:{[name]:kind==="ecg"?proRecording():proSleep()}}),{source,...native}=f.options,config={native:{...native,fileName:name}},definition=kind==="ecg"?viatomCheckmeProRecordingDevice({ecg:true,profile:true},{...proRecordingOptions,source,...config}):viatomCheckmeProSleepDevice({sleep:true,profile:true},{...proSleepOptions,source,...config});
    devices["checkme-pro-named-"+kind]={device:{...definition,setup:async(...args)=>{const r=await definition.setup(...args);if(r.session.acquisition().download.name!==name||!f.link.closed)throw Error("Pro named END/close");return r;}},setup:{}};
  }
  return devices;
}
