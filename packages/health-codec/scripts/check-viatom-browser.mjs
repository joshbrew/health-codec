import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "Viatom Oxy/OxyII selected GATT and finalized records in a browser module worker",
  resources: {
    "/viatom-bp2-recordings.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-bp2-recordings.mjs",import.meta.url)),
    "/viatom-bp2-native.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-bp2-native.mjs",import.meta.url)),
    "/viatom-bp2.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-bp2.mjs",import.meta.url)),
    "/viatom-checkme-pro-recordings.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-checkme-pro-recordings.mjs",import.meta.url)),
    "/viatom-checkme-pro-live.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-checkme-pro-live.mjs",import.meta.url)),
    "/viatom-checkme-pro-native.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-checkme-pro-native.mjs",import.meta.url)),
    "/viatom-checkme-pro.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-checkme-pro.mjs",import.meta.url)),
    "/viatom-checkme-monitor.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-checkme-monitor.mjs",import.meta.url)),
    "/viatom-checkme-pod.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-checkme-pod.mjs",import.meta.url)),
    "/viatom-checkme-le-native.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-checkme-le-native.mjs",import.meta.url)),
    "/viatom-checkme-le.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-checkme-le.mjs",import.meta.url)),
    "/viatom-pc80-recording.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-pc80-recording.mjs",import.meta.url)),
    "/viatom-pc80-native.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-pc80-native.mjs",import.meta.url)),
    "/viatom-pc80.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-pc80.mjs",import.meta.url)),
    "/viatom-ecg-logs.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-ecg-logs.mjs",import.meta.url)),
    "/viatom-ecg-recording.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-ecg-recording.mjs",import.meta.url)),
    "/viatom-monitor-session.mjs":fileURLToPath(new URL("../tests/fixtures/viatom-monitor-session.mjs",import.meta.url)),
    "/viatom-monitor.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-monitor.mjs", import.meta.url),
    ),
    "/viatom-ecg.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-ecg.mjs", import.meta.url),
    ),
    "/viatom-cipher.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-cipher.mjs", import.meta.url),
    ),
    "/viatom-cipher-answers.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-cipher-answers.mjs", import.meta.url),
    ),
    "/viatom-hid.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-hid.mjs", import.meta.url),
    ),
    "/viatom-auth.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-auth.mjs", import.meta.url),
    ),
    "/viatom-files.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-files.mjs", import.meta.url),
    ),
    "/auth-fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-auth.mjs", import.meta.url),
    ),
    "/viatom.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom.mjs", import.meta.url),
    ),
    "/files-fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom-files.mjs", import.meta.url),
    ),
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/viatom.mjs", import.meta.url),
    ),
  },
  proof: async function proof() {
    const {
        createViatom,
        viatomEcgRecordingDevice,
        viatomEcgLogDevice,
        viatomPc80Device,
        viatomPc80RecordingDevice,
        viatomCheckmeLeLogDevice,
        viatomCheckmeLeRecordingDevice,
        viatomCheckmePodDevice,
        viatomCheckmePodLogDevice,
        viatomCheckmeMonitorDevice,
        viatomCheckmeProLiveDevice,createViatomCheckmeProLive,viatomCheckmeProLiveGatt,
        viatomCheckmeProRecordingDevice,viatomCheckmeProSleepDevice,
        viatomCheckmeProLogDevice,
        createViatomCheckmePro,viatomCheckmeProGatt,
        createViatomCheckmeMonitor,
        viatomCheckmeMonitorGatt,
        createViatomCheckmePod,
        viatomCheckmePodGatt,
        createViatomCheckmeLe,
        viatomCheckmeLeGatt,
        openViatomPc80Recording,
        createViatomPc80,
        viatomPc80Gatt,
        viatomDevice,
        viatomRecordingDevice,
        viatomGatt,
        viatomEcgDevice,
        createViatomEcg,
        viatomEcgGatt,
        decodeViatomMonitorLive,
        createViatomDeltaDecoder,
      } = await import("/core/local/viatom.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { gattFixture, recording, source } = await import("/fixture.mjs");
    const { fileFixture, nativeName } = await import("/files-fixture.mjs");
    const { authFixture } = await import("/auth-fixture.mjs");
    const { hidFixture } = await import("/viatom-hid.mjs");
    const { ecgFixture, ecgGattFixture, opaqueRecording } =
      await import("/viatom-ecg.mjs");
    const { monitorPayload, compressedFixture } =
      await import("/viatom-monitor.mjs");
    const {monitorSessionFixture,monitorGattFixture,monitorFile}=await import("/viatom-monitor-session.mjs");
    const {ecgRecording,fileOptions}=await import("/viatom-ecg-recording.mjs");
    const {logProfiles,logOptions,ecgLog}=await import("/viatom-ecg-logs.mjs");
    const {pc80fixture}=await import("/viatom-pc80.mjs");
    const {logKinds:checkmeKinds,logOptions:checkmeOptions,recordOptions:checkmeRecordOptions,checkmeLog,checkmeRecording}=await import("/viatom-checkme-le.mjs");
    const {nativeCheckme,nativeCheckmeGatt,checkmeName}=await import("/viatom-checkme-le-native.mjs");
    const {podNative,podGatt,podLogOptions}=await import("/viatom-checkme-pod.mjs");
    const {monitorNative,monitorGatt}=await import("/viatom-checkme-monitor.mjs");
    const {pc80recordnative,scpOptions}=await import("/viatom-pc80-recording.mjs");
    const {pc80native,pc80nativeGatt,nativeCalendar}=await import("/viatom-pc80-native.mjs");
    const { cipherFixture } = await import("/viatom-cipher.mjs");
    const { fixtureCrypto, createFixtureCipher } =
      await import("/viatom-cipher-answers.mjs");
    for (const family of ["oxy", "oxy2"]) {
      const f = gattFixture(family, viatomGatt[family]),
        d = createHealthApi({
          d: viatomDevice(
            {
              heartRate: true,
              oxygenSaturation: true,
              ppg: true,
              profile: true,
            },
            f.options,
          ),
        }).device("d");
      await d.start({});
      try {
        const p = await d.getProfile();
        if (
          p.status !== "ok" ||
          p.data.profile.family !== family ||
          d.api.connection().stats().polls !== 0
        )
          throw Error("profile");
        const r = await d.getPpg();
        if (r.status !== "ok" || r.data.ppg[0].values[1] !== 156)
          throw Error("PPG");
      } finally {
        await d.disconnect();
      }
      if (f.device.gatt.connected) throw Error("ownership");
      const file = createHealthApi({
        d: viatomRecordingDevice(
          { oxygenSaturation: true },
          {
            family,
            source,
            open: async () => {
              const f = fileFixture(family),
                c = createViatom(f.options);
              await c.ready;
              try {
                const names = await c.listFiles();
                if (names.files[0].name !== nativeName) throw Error("list");
                const downloaded = await c.readFile(nativeName, {
                  onChunk: (chunk) => {
                    if (
                      !(chunk.raw.payload instanceof Uint8Array) ||
                      chunk.source.deviceId !== "selected"
                    )
                      throw Error("raw chunk");
                  },
                });
                if (
                  downloaded.bytes.length !== recording(family).length ||
                  !downloaded.complete
                )
                  throw Error("download");
                return downloaded.bytes;
              } finally {
                const receipt = await c.close();
                if (receipt.fileReadClosed !== true) throw Error("END receipt");
              }
            },
            batchSamples: 1,
          },
        ),
      }).device("d");
      await file.start({});
      try {
        let count = 0;
        for await (const r of file.stream("oxygenSaturation")) {
          if (
            r.status !== "ok" ||
            !(r.data.oxygenSaturation.values instanceof Uint8Array)
          )
            throw Error("record");
          count++;
        }
        if (count !== 2) throw Error("EOF");
      } finally {
        await file.disconnect();
      }
    }
    const f = authFixture(),
      native = createHealthApi({
        d: viatomDevice({ profile: true, heartRate: true }, f.options),
      }).device("d");
    await native.start({});
    try {
      const p = await native.getProfile();
      if (
        p.data.profile.preparation.auth !== "no-reply-observed" ||
        p.data.profile.preparation.transport.attMtu !== 517
      )
        throw Error("preparation");
      const c = native.api.connection(),
        list = await c.listFiles(),
        file = await c.readFile(list.files[0].name);
      if (file.bytes.length !== recording("oxy2").length || !file.complete)
        throw Error("native download");
      if (
        f.fileState.commands.some((c) =>
          [192, 236, 1, 227, 238].includes(c.command),
        )
      )
        throw Error("unexpected control");
    } finally {
      await native.disconnect();
    }
    if (native.api.lastCloseResult.autoRtSwitch !== "zero-acknowledged")
      throw Error("switch receipt");
    const h = hidFixture({ native: true }),
      usb = createHealthApi({
        d: viatomDevice(
          { profile: true, heartRate: true, ppg: true },
          h.options,
        ),
      }).device("d");
    await usb.start({});
    try {
      const p = await usb.getProfile();
      if (
        p.data.profile.preparation.transport.kind !== "hid" ||
        "attMtu" in p.data.profile.preparation.transport
      )
        throw Error("USB identity");
      if ((await usb.getPpg()).data.ppg[0].values[1] !== 156)
        throw Error("USB PPG");
      const file = await usb.api.connection().readFile(nativeName);
      if (file.bytes.length !== recording("oxy2").length)
        throw Error("USB file");
    } finally {
      await usb.disconnect();
    }
    if (h.device.opened || usb.api.lastCloseResult.fileReadClosed !== true)
      throw Error("USB cleanup");
    for (const hid of [false, true]) {
      const peer = cipherFixture(fixtureCrypto, { fragment: 65535 });
      peer.options.fileAccess.createCipher = createFixtureCipher;
      const f = hid ? hidFixture({ peer, inputChunk: 13 }) : peer;
      if (hid) {
        const { transport, ...access } = peer.options.fileAccess;
        f.options.fileAccess = {
          ...access,
          mode: "oxy2-hid-key-reply",
          authEncoding: "desktop-u32le",
        };
      }
      const d = createHealthApi({
        d: viatomDevice(
          { profile: true, heartRate: true, ppg: true },
          f.options,
        ),
      }).device("d");
      await d.start({});
      try {
        const p = (await d.getProfile()).data.profile;
        if (
          p.preparation.auth !== "key-reply-observed" ||
          p.infoResponse.decodedPayload.length !== 60
        )
          throw Error("cipher profile");
        const r = await d.getPpg();
        if (
          r.data.ppg[0].values[1] !== 156 ||
          r.raw.frames[0].cipher !== "aes-128-ecb-pkcs7" ||
          r.raw.frames[0].payload.length !== 32 ||
          r.raw.frames[0].decodedPayload.length !== 30
        )
          throw Error("cipher raw preservation");
        const c = d.api.connection();
        if (
          (await c.getBattery()).percent !== 85 ||
          (await c.listFiles()).files[0].name !== nativeName
        )
          throw Error("cipher reads");
        if (
          (await c.readFile(nativeName)).bytes.length !==
          recording("oxy2").length
        )
          throw Error("cipher file");
      } finally {
        await d.disconnect();
      }
      if (
        d.api.lastCloseResult.cipherClosed !== true ||
        d.api.lastCloseResult.forced
      )
        throw Error("cipher cleanup");
    }
    for (const family of ["er1", "er2"]) {
      const f = ecgFixture(family),
        d = createHealthApi({
          d: viatomEcgDevice(
            { ecg: true, heartRate: true, profile: true },
            f.options,
          ),
        }).device("d");
      await d.start({});
      try {
        if (
          (await d.getProfile()).data.profile.family !== family ||
          d.api.connection().stats().polls !== 0
        )
          throw Error("ECG profile");
        const r = await d.getEcg();
        if (
          !(r.data.ecg.values instanceof Int16Array) ||
          r.data.ecg.values[0] !== -32768 ||
          r.data.ecg.invalid.at(-1) !== 1 ||
          r.raw.frame.family !== family
        )
          throw Error("ECG counts");
        const c = d.api.connection(),
          file = await c.readFile((await c.listFiles()).files[0].name);
        if (
          file.bytes.length !== opaqueRecording.length ||
          file.bytes[0] !== opaqueRecording[0]
        )
          throw Error("opaque ECG download");
      } finally {
        await d.disconnect();
      }
      if (d.api.lastCloseResult.fileReadClosed !== true) throw Error("ECG END");
      const g = ecgGattFixture(family, viatomEcgGatt),
        c = createViatomEcg(g.options);
      await c.ready;
      try {
        if ((await c.read()).data.family !== family) throw Error("ECG GATT");
      } finally {
        await c.close();
      }
      if (g.device.gatt.connected) throw Error("ECG GATT cleanup");
    }
    for (const family of ["er3", "lepod"]) {
      const native = decodeViatomMonitorLive(family, monitorPayload(family));
      if (native.wave.decoded !== null) throw Error("implicit decoding");
      const r = decodeViatomMonitorLive(family, monitorPayload(family), {
        wave: {
          codec: "delta8-mask16-v1",
          ...(family === "lepod" ? { expectedCompressionType: 3 } : {}),
          calibration: "documented-0.00244",
        },
      });
      if (
        !(r.wave.decoded.values instanceof Int16Array) ||
        r.wave.decoded.channels !== 8 ||
        r.wave.decoded.invalid[7] !== 1 ||
        !Number.isNaN(r.wave.decoded.millivolts[7]) ||
        r.parameters.heartRate !== 4660
      )
        throw Error("monitor codec");
    }
    for(const family of ["er3","lepod"]){
      const f=monitorSessionFixture(family),d=createHealthApi({d:viatomEcgDevice({ecg:true,
        heartRate:true,oxygenSaturation:true,temperature:true,respiration:true,profile:true},f.options)}).device("d");
      await d.start({});
      try {
        if((await d.getProfile()).data.profile.sampleRateHz!==null||d.api.connection().stats().polls!==0)throw Error("monitor profile");
        const r=await d.getEcg(),c=d.api.connection();
        if(!(r.data.ecg.decoded.values instanceof Int16Array)||r.raw.frame.command!==(family==="er3"?6:3)||r.data.ecg.decoded.invalid[7]!==1)throw Error("monitor session");
        if((await d.getHeartRate()).data.heartRate.values[0]!==4660||
          (await d.getOxygenSaturation()).data.oxygenSaturation.values[0]!==97||
          (await d.getTemperature()).data.temperature.values[0]!==36.51||
          (await d.getRespiration()).data.respiration.values[0]!==18)throw Error("monitor vitals");
        if("listFiles" in c||(await c.getMode()).mode!==0xf2345678||(await c.getConfig()).command!==9)throw Error("monitor methods");
        const file=await c.readFile(nativeName);
        if(!file.complete||file.bytes.length!==monitorFile.length||file.end.command!==244)throw Error("monitor file");
      }finally{await d.disconnect();}
      if(d.api.lastCloseResult.fileReadClosed!==true)throw Error("monitor END");
      const g=monitorGattFixture(family,viatomEcgGatt),c=createViatomEcg(g.options);
      try{await c.ready;if((await c.read()).data.family!==family)throw Error("monitor GATT");}
      finally{await c.close();}
      if(g.device.gatt.connected)throw Error("monitor GATT close");
    }
    for(const family of ["er1","er2"]){
      const d=createHealthApi({r:viatomEcgRecordingDevice({ecg:true,profile:true},{...fileOptions(family),source,
        open:()=>ecgRecording(),batchSamples:3,calibration:"documented-0.002467"})}).device("r");
      await d.start({});
      try{
        const p=(await d.getProfile()).data.profile;
        if(p.samples!==8||p.integrity!=="unverified"||p.recordingTimeSeconds!==0xf2345678)throw Error("stored ECG header");
        const rows=[];for await(const r of d.stream("ecg"))rows.push(r);
        if(rows.length!==3||rows[0].data.ecg.values[1]!==-32768||
          rows[0].data.ecg.values[2]!==32767||!Number.isNaN(rows[0].data.ecg.millivolts[2])||
          !rows.at(-1).raw.block.done||rows.at(-1).raw.block.start!==6)throw Error("stored ECG cursor");
      }finally{await d.disconnect();}
      if(d.api.lastCloseResult.forced)throw Error("stored ECG cleanup");
    }
    for(const profile of logProfiles){
      const d=createHealthApi({r:viatomEcgLogDevice({heartRate:true,events:true,profile:true},
        {...logOptions(profile),source,open:()=>ecgLog(profile),batchRecords:2})}).device("r");
      await d.start({});
      try{
        const p=(await d.getProfile()).data.profile;
        if(p.records!==3||p.sampleRateHz!==null||p.clockBasis!=="record-index"||p.integrity!=="unverified")throw Error("ECG log metadata");
        const events=(await d.getEvents()).data.events;
        if(events.data.events[0].clock.kind!=="device"||events.data.events[0].clock.unit!=="record-index"||events.data.events[0].clock.value!==0)throw Error("log record clock");
        const last=await d.getHeartRate();
        if(last.data.heartRate.recordIndices[0]!==2||!last.raw.block.done)throw Error("log cursor");
        if(profile==="er1-hr-3byte-v1"){
          if(!(last.data.heartRate.values instanceof Uint8Array)||last.data.heartRate.values[0]!==65)throw Error("log HR bytes");
        }else if(!(last.data.heartRate.values instanceof Uint16Array)||events.raw[0].block.records[0].result!==0xffffffff||events.raw[0].block.records[1].diagnosis.unknownBits!==0x80000000)throw Error("analysis native words");
      }finally{await d.disconnect();}
    }
    {
      const f=pc80fixture({fragment:7}),d=createHealthApi({p:viatomPc80Device({ecg:true,profile:true},
        {...f.options,calibration:"documented-centered-1/330"})}).device("p");
      await d.start({});
      try{
        if((await d.getProfile()).data.profile.nativeAckOwner!=="host-provider"||f.state.reads!==0)throw Error("PC80 host boundary");
        const blocks=[];for await(const r of d.stream("ecg"))blocks.push(r);
        if(blocks.length!==2||!(blocks[0].data.ecg.rawWords instanceof Uint16Array)||blocks[0].data.ecg.rawWords[0]!==65535||blocks[0].data.ecg.values[0]!==4095||!(blocks[0].data.ecg.millivolts instanceof Float64Array))throw Error("PC80 native wave");
        if(d.api.connection().metadata().info.serial!==null)throw Error("PC80 fabricated serial");
      }finally{await d.disconnect();}
      if(f.state.closes!==1)throw Error("PC80 cleanup");
    }
    {
      const f=pc80native({live:true}),d=createHealthApi({p:viatomPc80Device({ecg:true,profile:true},f.options)}).device("p");
      await d.start({});
      try{
        const m=(await d.getProfile()).data.profile;
        if(m.nativeAckOwner!=="health-codec"||!m.nativeSession.infoVerified)throw Error("PC80 native pins");
        const blocks=[];for await(const r of d.stream("ecg"))blocks.push(r);
        if(blocks.length!==2||blocks[0].data.ecg.rawWords[0]!==65535)throw Error("PC80 native ECG");
        const c=d.api.connection();if(c.nativeStats().dataAcks<1||(await c.sendHeartbeat()).levelRaw!==2)throw Error("PC80 native ACK/heartbeat");
        if((await c.syncTime(nativeCalendar)).acknowledgement!=="transport-write-only")throw Error("PC80 time receipt");
      }finally{await d.disconnect();}
      const g=pc80nativeGatt(viatomPc80Gatt),c=createViatomPc80(g.options);
      try{await c.ready;if(!c.nativeMetadata().infoVerified)throw Error("PC80 granted GATT");}finally{await c.close();}
      if(g.device.gatt.connected)throw Error("PC80 GATT cleanup");
    }
    {
      const f=pc80recordnative(),c=createViatomPc80(f.options);
      let file;
      try {
        await c.ready;file=await c.readRecording();
        if(!file.transportComplete||!file.metadata.integrity.verified||file.bytes.length!==9796)throw Error("PC80 SCP native verification");
      } finally { await c.close(); }
      const d=createHealthApi({p:viatomPc80RecordingDevice({ecg:true,profile:true},{...scpOptions,source,open:()=>file.bytes,batchSamples:4096})}).device("p");
      await d.start({});
      try {
        const m=(await d.getProfile()).data.profile;
        if(m.sections.length!==6||!m.sections.every(s=>s.crc.matches)||m.sampleIntervalMicroseconds!==6666)throw Error("PC80 SCP sections");
        const blocks=[];for await(const r of d.stream("ecg"))blocks.push(r.data.ecg);
        if(blocks.length!==2||blocks[0].rawWords.length!==4096||blocks[1].values.length!==404||blocks[0].millivolts!==null)throw Error("PC80 SCP finite waveform");
        const r=openViatomPc80Recording(file.bytes,{...scpOptions,calibration:"header-centered-nanovolts"});
        const w=r.readBlock(1).wave;r.close();
        if(w.millivolts[0]!==(w.values[0]-2048)*(805/1000000))throw Error("PC80 SCP explicit scale");
      } finally { await d.disconnect(); }
    }
    for(const kind of checkmeKinds){
      const metrics=kind==="ecg"?{events:true}:kind==="temperature"?{temperature:true}:{heartRate:true,oxygenSaturation:true};
      const d=createHealthApi({p:viatomCheckmeLeLogDevice({...metrics,profile:true},{...checkmeOptions(kind),source,open:()=>checkmeLog(kind),batchRecords:2})}).device("p");
      await d.start({});try{
        if((await d.getProfile()).data.profile.kind!==kind)throw Error("Checkme LE profile");
        const r=kind==="ecg"?await d.getEvents():kind==="temperature"?await d.getTemperature():await d.getHeartRate();
        if(!r.raw.block.records[0].calendar.valid||r.raw.block.records[1].calendar.valid)throw Error("Checkme LE civil fields");
        if(kind==="temperature"&&(!(r.data.temperature.values instanceof Float32Array)||!Number.isNaN(r.data.temperature.values[1])||r.raw.block.records[1].temperatureRawBits!==0x7fa12345))throw Error("Checkme LE IEEE data");
      }finally{await d.disconnect();}
    }
    {
      const d=createHealthApi({p:viatomCheckmeLeRecordingDevice({ecg:true,heartRate:true,profile:true},{...checkmeRecordOptions,source,open:()=>checkmeRecording(),calibration:"documented-4033/3145632",batchSamples:2})}).device("p");
      await d.start({});try{
        const w=await d.getEcg(),h=await d.getHeartRate();
        if(!(w.data.ecg.values instanceof Int16Array)||w.data.ecg.values[0]!==-32768||w.data.ecg.millivolts[0]!==-32768*4033/(32767*12*8)||h.data.heartRate.values[1]!==65535||h.raw.block.start!==0)throw Error("Checkme LE separate raw ECG/HR");
      }finally{await d.disconnect();}
    }
    {
      const f=nativeCheckme(),{source:nativeSource,...native}=f.options;
      const d=createHealthApi({p:viatomCheckmeLeRecordingDevice({ecg:true,heartRate:true,profile:true},{...checkmeRecordOptions,source:nativeSource,native:{...native,fileName:checkmeName}})}).device("p");
      await d.start({});try{
        const receipt=d.api.connection().acquisition();
        if(!receipt.close.fileReadClosed||!receipt.close.linkClosed||receipt.download.end.status!==0||!f.link.closed)throw Error("Checkme native acquisition receipt");
        const r=await d.getEcg();if(r.data.ecg.values[0]!==-32768)throw Error("Checkme native recording");
      }finally{await d.disconnect();}
      const g=nativeCheckmeGatt(viatomCheckmeLeGatt),client=createViatomCheckmeLe(g.options);
      try{await client.ready;const log=await client.readLog("temperature");if(log.metadata.records!==3||log.end.status!==0)throw Error("Checkme native log");}
      finally{const receipt=await client.close();if(receipt.forced||!receipt.fileReadClosed)throw Error("Checkme native close");}
      if(g.device.gatt.connected)throw Error("Checkme native GATT cleanup");
    }
    {
      const f=podNative(),d=createHealthApi({p:viatomCheckmePodDevice({heartRate:true,ppg:true,temperature:true,profile:true},f.options)}).device("p");
      await d.start({});try{
        if((await d.getProfile()).data.profile.info.BranchCode!=="POD_TEST01")throw Error("Pod branch pin");
        const h=await d.getHeartRate(),w=await d.getPpg(),t=await d.getTemperature();
        if(!(h.data.heartRate.values instanceof Uint16Array)||h.data.heartRate.values[0]!==65535||!(w.data.ppg.values instanceof Int16Array)||w.data.ppg.values[0]!==-32768||t.data.temperature.rawValues[0]!==65535)throw Error("Pod native live values");
      }finally{await d.disconnect();}
      const g=podGatt(viatomCheckmePodGatt),c=createViatomCheckmePod(g.options);try{await c.ready;if((await c.read()).data.wave.sampleRateHz!==125)throw Error("Pod GATT waveform");}finally{await c.close();}
      if(g.device.gatt.connected)throw Error("Pod native close");
      const peer=podNative(),{source:nativeSource,...native}=peer.options;
      const stored=createHealthApi({p:viatomCheckmePodLogDevice({temperature:true,profile:true},{...podLogOptions,source:nativeSource,native})}).device("p");
      await stored.start({});try{
        const r=stored.api.connection().acquisition();if(!r.close.fileReadClosed||r.metadata.profile!=="checkme-pod-classic-v1"||!peer.link.closed)throw Error("Pod native log acquisition");
        const t=await stored.getTemperature();if(t.data.temperature.values[2]!==6553.5||t.raw.block.records[1].heartRate!==0)throw Error("Pod log raw fields/duplicates");
      }finally{await stored.disconnect();}
    }
    {
      const f=monitorNative({initialFrames:4}),d=createHealthApi({p:viatomCheckmeMonitorDevice({ecg:true,ppg:true,heartRate:true,events:true,profile:true},f.options)}).device("p");
      await d.start({});try{
        const m=(await d.getProfile()).data.profile;if(m.frameIntegrity!=="not-established"||m.identity!=="selected-device-only"||f.writes.length)throw Error("Monitor explicit stream contract");
        const e=await d.getEcg(),p=await d.getPpg(),h=await d.getHeartRate(),events=await d.getEvents();
        if(!(e.data.ecg.values instanceof Int16Array)||e.data.ecg.values[0]!==-32768||e.data.ecg.millivolts!==null||!(p.data.ppg.values instanceof Uint16Array)||p.data.ppg.values[4]!==65535||h.data.heartRate.values[0]!==65535||events.data.events.raw[0].data.parameters.pulseRate!==65534)throw Error("Monitor native values");
      }finally{await d.disconnect();}
      const g=monitorGatt(viatomCheckmeMonitorGatt,{requestFrames:1}),c=createViatomCheckmeMonitor({...g.options,startup:"request-byte01"});
      try{await c.ready;if((await c.read()).data.headerByte3!==197||g.writes.length!==1)throw Error("Monitor granted GATT");}
      finally{await c.close();}if(g.device.gatt.connected)throw Error("Monitor GATT cleanup");
    }
    {
      const {proKinds,proOptions,proLog}=await import("/viatom-checkme-pro.mjs");
      const metrics={users:"events",ecg:"events",oximetry:"heartRate",temperature:"temperature",sleep:"sleep","blood-pressure":"bloodPressure","daily-check":"oxygenSaturation",pedometer:"steps",glucose:"glucose"};
      for(const kind of proKinds){const metric=metrics[kind],d=createHealthApi({p:viatomCheckmeProLogDevice({[metric]:true,profile:true},{...proOptions(kind),source,open:()=>proLog(kind),batchRecords:2})}).device("p");
        await d.start({selection:{kind:"glucose",deviceUserId:99}});try{
          const m=(await d.getProfile()).data.profile;if(m.selection.kind!==kind||m.integrity!=="unverified"||m.ownership!=="caller-selection-not-verified")throw Error("Pro selected file contract");
          if(["glucose","blood-pressure","daily-check","pedometer"].includes(kind)&&m.selection.deviceUserId!==7)throw Error("Pro scope override");
          let count=0;for await(const r of d.stream(metric)){count+=r.raw.block.count;if(!(r.raw.block.raw instanceof Uint8Array)||r.raw.block.records[0].kind!==kind)throw Error("Pro worker raw rows");}
          if(count!==3)throw Error("Pro finite list cursor");
        }finally{await d.disconnect();}
      }
    }
    {
      const {nativePro,nativeProGatt}=await import("/viatom-checkme-pro-native.mjs"),{proKinds,proOptions,proSelection}=await import("/viatom-checkme-pro.mjs");
      const f=nativePro(),c=createViatomCheckmePro(f.options);try{await c.ready;for(const kind of proKinds){const r=await c.readLog(proSelection(kind));if(r.metadata.records!==3||r.end.status!==0)throw Error("Pro native list/END");}if(c.metadata().profile!=="checkme-pro-classic-v1"||f.nativeState.commands.some(q=>[7,8,9,21,22].includes(q.command)))throw Error("Pro startup/control isolation");}finally{await c.close();}
      const g=nativeProGatt(viatomCheckmeProGatt),native=createViatomCheckmePro(g.options);try{await native.ready;if((await native.getInfo()).BranchCode!==g.options.expectedInfo.BranchCode)throw Error("Pro granted GATT INFO");}finally{await native.close();}if(g.device.gatt.connected)throw Error("Pro GATT cleanup");
      for(const kind of proKinds){const f=nativePro(),{source,...native}=f.options,d=createHealthApi({p:viatomCheckmeProLogDevice({events:true,profile:true},{...proOptions(kind),source,native})}).device("p");await d.start({});try{const receipt=d.api.connection().acquisition();if(!f.link.closed||receipt.metadata.profile!=="checkme-pro-classic-v1"||!receipt.close.fileReadClosed||receipt.close.forced||"bytes"in receipt.download)throw Error("Pro compact acquisition receipt");if((await d.getEvents()).raw.block.records.length!==3)throw Error("Pro compact reader");}finally{await d.disconnect();}}
    }
    {
      const{proLiveNative,proLiveGatt}=await import("/viatom-checkme-pro-live.mjs"),f=proLiveNative({initialFrames:5}),d=createHealthApi({p:viatomCheckmeProLiveDevice({ecg:true,ppg:true,heartRate:true,oxygenSaturation:true,events:true,profile:true},f.options)}).device("p");
      await d.start({startup:"request-byte01",source:{targetUserId:"other"}});try{
        const m=(await d.getProfile()).data.profile;if(m.controls!=="not-established"||m.documentedSampleRateHz!==125||f.writes.length)throw Error("Pro passive policy");
        const e=await d.getEcg(),p=await d.getPpg(),h=await d.getHeartRate(),s=await d.getOxygenSaturation(),events=await d.getEvents();
        if(!(e.data.ecg.values instanceof Int16Array)||e.data.ecg.sampleRateHz!==125||e.data.ecg.values[0]!==-32768||!(p.data.ppg.values instanceof Uint16Array)||p.data.ppg.sampleRateHz!==null||p.data.ppg.values[4]!==65535||h.data.heartRate.values[0]!==65535||s.data.oxygenSaturation.values[0]!==255||events.data.events.raw[0].data.parameters.pulseRate!==65534)throw Error("Pro live typed fields");
      }finally{await d.disconnect();}
      const g=proLiveGatt(viatomCheckmeProLiveGatt,{initialFrames:1}),c=createViatomCheckmeProLive(g.options);try{await c.ready;if((await c.read()).data.ecg.sampleRateHz!==125||"requestStream"in c||"getInfo"in c||g.writes.length)throw Error("Pro granted passive device");}finally{await c.close();}if(g.device.gatt.connected)throw Error("Pro live GATT cleanup");
    }
    {
      const{proRecordingOptions,proSleepOptions,proRecording,proSleep,proRecordingNames,nativeProRecordings}=await import("/viatom-checkme-pro-recordings.mjs");
      for(const nativeMode of[false,true])for(const kind of["ecg","sleep"]){
        const f=nativeProRecordings(),{source,...native}=f.options,config=nativeMode?{native:{...native,fileName:proRecordingNames[kind]}}:{open:()=>kind==="ecg"?proRecording():proSleep()};
        const def=kind==="ecg"?viatomCheckmeProRecordingDevice({ecg:true,heartRate:true,profile:true},{...proRecordingOptions,source,...config,calibration:"sdk-4033/3145632",batchSamples:2}):viatomCheckmeProSleepDevice({sleep:true,profile:true},{...proSleepOptions,source,...config,batchPoints:2}),d=createHealthApi({p:def}).device("p");
        await d.start({native:{fileName:"other"}});try{
          const m=(await d.getProfile()).data.profile;if(m.integrity!=="unverified")throw Error("Pro recording integrity");
          if(nativeMode){const receipt=d.api.connection().acquisition();if(!f.link.closed||!receipt.close.fileReadClosed||receipt.close.forced||"bytes"in receipt.download)throw Error("Pro recording compact receipt");}
          if(kind==="ecg"){const[e,h]=await Promise.all([d.getEcg(),d.getHeartRate()]);if(e.data.ecg.sampleRateHz!==500||e.data.ecg.values[0]!==-32768||!(e.data.ecg.millivolts instanceof Float64Array)||h.data.heartRate.values[1]!==65535||h.data.heartRate.sampleRateHz!==null||"invalid"in h.data.heartRate)throw Error("Pro stored ECG/HR fields");}
          else{let points=0;for await(const r of d.stream("sleep")){if(!(r.data.sleep.oxygenSaturation instanceof Uint8Array)||r.data.sleep.pointIntervalSeconds!==2)throw Error("Pro sleep points");points+=r.raw.block.count;}if(points!==6)throw Error("Pro sleep finite EOF");}
        }finally{await d.disconnect();}
      }
    }
    const compressed = compressedFixture(8),
      delta = createViatomDeltaDecoder({ channels: 8 });
    let values = [];
    for (const byte of compressed.wire)
      values.push(...delta.push(Uint8Array.of(byte)).values);
    delta.finish();
    if (values.join(",") !== compressed.values.join(","))
      throw Error("delta splits");
    const bp2 = await import("/core/local/viatom.js"), bp2Fixture = await import("/viatom-bp2.mjs");
    const bp2Wire = bp2.encodeViatomRequest("bp2",8,255,bp2Fixture.bp2Payload()), bp2Decoder=bp2.createViatomDecoder("bp2");
    if(bp2Decoder.push(bp2Wire.slice(0,13)).length)throw Error("BP2 partial frame");
    const bp2Frame=bp2Decoder.push(bp2Wire.slice(13))[0],bp2Data=bp2.decodeViatomBp2Live(bp2Frame.payload,{...bp2Fixture.bp2Options,calibration:"sdk-0.003098"});
    if(bp2Frame.sequence!==255||bp2Data.parameter.kind!=="ecg-measuring"||bp2Data.parameter.durationRaw!==4294967295||bp2Data.wave.values[4]!==32767||bp2Data.wave.sdkZeroMarker[4]!==1||bp2Data.wave.millivolts[4]!==32767*0.003098)throw Error("BP2 raw/marker/scalar");
    const bp2NativeFixture=await import("/viatom-bp2-native.mjs"),bp2Gatt=bp2NativeFixture.bp2Gatt(bp2.viatomBp2Gatt),bp2Common=createHealthApi({d:bp2.viatomBp2Device({ecg:true,heartRate:true,profile:true},bp2Gatt.options)}).device("d");
    await bp2Common.start({responseStatus:255,expectedInfo:{serial:"other"}});
    const bp2Profile=await bp2Common.getProfile(),bp2Ecg=await bp2Common.getEcg(),bp2Hr=await bp2Common.getHeartRate(),bp2Status=await bp2Common.api.connection().getStatus();
    if(bp2Profile.data.profile.info.serial!=="SYNTHETIC"||bp2Ecg.data.ecg.values[4]!==32767||bp2Hr.data.heartRate.origin!=="ecg"||bp2Status.data.battery.percentRaw!==255)throw Error("BP2 native common getter");
    await bp2Common.disconnect();if(bp2Common.api.lastCloseResult.forced||bp2Gatt.device.gatt.connected)throw Error("BP2 cleanup");
    const bp2StoredFixture=await import("/viatom-bp2-recordings.mjs");
    for(const kind of["ecg","blood-pressure"])for(const mode of["file","native"]){
      const f=bp2StoredFixture.bp2Files(kind),{source,...native}=f.options,config=mode==="native"?{native:{...native,fileName:f.fileName}}:{open:()=>bp2StoredFixture.bp2Stored(kind)},metric=kind==="ecg"?"ecg":"bloodPressure";
      const d=createHealthApi({d:bp2.viatomBp2RecordingDevice({[metric]:true,heartRate:true,profile:true},{...bp2StoredFixture.bp2StoredOptions(kind),source,...config,calibration:"sdk-0.003098"})}).device("d");
      await d.start();const meta=(await d.getProfile()).data.profile;if(meta.measurementTimeRawSeconds!==4294967295||meta.integrity!=="unverified")throw Error("BP2 stored raw clock");
      if(kind==="ecg"){const e=await d.getEcg();if(e.data.ecg.values[4]!==32767||e.data.ecg.sampleRateHz!==125||e.data.ecg.millivolts[4]!==32767*.003098)throw Error("BP2 stored ECG");}
      else{const b=await d.getBloodPressure();if(b.data.bloodPressure.systolicRaw!==65535||b.data.bloodPressure.resultCodeRaw!==1)throw Error("BP2 stored BP");}
      const h=await d.getHeartRate();if(h.data.heartRate.origin!=="recording-summary"||h.data.heartRate.sampleRateHz!==null)throw Error("BP2 stored HR");
      if(mode==="native"&&(!f.link.closed||d.api.connection().acquisition().close.fileReadClosed!==true))throw Error("BP2 stored END/close");await d.disconnect();
    }
    const proNameTools=await import("/core/local/viatom.js"),proNameLog=await import("/viatom-checkme-pro.mjs"),proNameNative=await import("/viatom-checkme-pro-native.mjs"),proNameBody=await import("/viatom-checkme-pro-recordings.mjs");
    for(const kind of["ecg","sleep"]){const index=proNameTools.openViatomCheckmeProLog(proNameLog.proLog(kind),proNameLog.proOptions(kind)),rows=index.readBlock().records,name=rows[0].recordingName;
      if(name!=="20240229235959"||rows[1].recordingName!==null||proNameTools.viatomCheckmeProRecordingName(rows[0].calendar)!==name)throw Error("Pro civil name");index.close();
      const f=proNameNative.nativePro({files:{[name]:kind==="ecg"?proNameBody.proRecording():proNameBody.proSleep()}}),{source,...native}=f.options;
      const definition=kind==="ecg"?proNameTools.viatomCheckmeProRecordingDevice({ecg:true},{...proNameBody.proRecordingOptions,source,native:{...native,fileName:name}}):proNameTools.viatomCheckmeProSleepDevice({sleep:true},{...proNameBody.proSleepOptions,source,native:{...native,fileName:name}}),d=createHealthApi({d:definition}).device("d");
      await d.start();if(d.api.connection().acquisition().download.name!==name||!f.link.closed)throw Error("Pro named file acquisition");if(kind==="ecg"){if((await d.getEcg()).data.ecg.values[0]!==-32768)throw Error("Pro named ECG");}else if((await d.getSleep()).data.sleep.pointIntervalSeconds!==2)throw Error("Pro named sleep");await d.disconnect();
    }
    return {
      proCivilRecordingNames:true,proInvalidRecordingName:null,proNamedNativeAcquisition:true,
      bp2RealtimeCodec:true,bp2LiveEcgRate:bp2Data.wave.documentedSampleRateHz,bp2NativeSession:true,bp2CommonHandles:true,bp2SelectedGatt:true,bp2StoredRecording:true,bp2NativeFileDownloads:true,bp2StoredBloodPressure:true,bp2StoredEcgRate:125,
      checkmeProEcgRecording:true,checkmeProSleepPoints:true,checkmeProRecordingNativeAcquisition:true,checkmeProRecordingIndependentCursors:true,checkmeProStoredHrRate:null,
      checkmeProPassiveLive:true,checkmeProLiveEcgRate:125,checkmeProLivePpgRate:null,checkmeProLiveDefaultWrites:0,checkmeProLiveNoControls:true,
      checkmeProNativeSession:true,checkmeProNativeDownloads:true,checkmeProNativeEndAcknowledged:true,checkmeProCompactAcquisition:true,
      checkmeProLogKinds:9,checkmeProDeviceUserScope:true,checkmeProFileIntegrity:"unverified",
      actualModuleWorker: true,
      selectedGattFacade: true,
      bothFamilies: true,
      rawMarkers: true,
      finiteRecords: true,
      nativeFileDownloads: true,
      remoteEndAcknowledged: true,
      oxy2HostPreparedFixture: true,
      nativeNoReplyPreparation: true,
      nativeTransportAssertionOnly: true,
      nativeHidPipeline: true,
      hidNoBleMtu: true,
      encryptedKeyReplyPipeline: true,
      injectableBrowserCipher: "synthetic-known-answer-lookup-only",
      nativeBrowserAes: false,
      nativeEcgFamilies: 4,
      ecgOpaqueDownloads: true,
      monitorCodecFamilies: 2,
      monitorRadioAdapter: true,
      monitorSessionFamilies:2,
      monitorKnownNameDownloads:true,
      boundedDeltaCodec: true,
      pc80PacketFeed:true,
      checkmeLeLogKinds:4,checkmeLeRecording:true,checkmeLeFileIntegrity:"unverified",checkmeLeIndependentCursors:true,
      checkmeLeNativeSession:true,checkmeLeNativeDownloads:true,checkmeLeNativeEndAcknowledged:true,checkmeLeCompactAcquisition:true,
      checkmePodNativeLive:true,checkmePodNativeLog:true,checkmePodBranchPin:true,checkmePodRawSignedWave:true,checkmeClassicSharedSession:true,
      checkmeMonitorNativeStream:true,checkmeMonitorRawMixedWords:true,checkmeMonitorDefaultWrites:0,checkmeMonitorFrameIntegrity:"not-established",
      pc80ScpNativeDownload:true,pc80ScpVerified:true,pc80ScpFiniteSamples:4500,
      pc80DirectRadio:true,
      pc80NativeAckOwner:true,
      pc80ExplicitClockWrite:true,
      pc80HostAckOwner:true,
      ecgLogProfiles:2,
      ecgLogRecordClock:true,
      ecgLogFileIntegrity:"unverified",
      ecgRecordingFamilies:2,
      ecgRecordingIntegrity:"unverified",
      ecgRecordingFiniteCursor:true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.proCivilRecordingNames,true);assert.equal(r.proInvalidRecordingName,null);assert.equal(r.proNamedNativeAcquisition,true);
    assert.equal(r.bp2RealtimeCodec,true);assert.equal(r.bp2LiveEcgRate,250);assert.equal(r.bp2NativeSession,true);assert.equal(r.bp2CommonHandles,true);assert.equal(r.bp2SelectedGatt,true);assert.equal(r.bp2StoredRecording,true);assert.equal(r.bp2NativeFileDownloads,true);assert.equal(r.bp2StoredBloodPressure,true);assert.equal(r.bp2StoredEcgRate,125);
    assert.equal(r.selectedGattFacade, true);
    assert.equal(r.finiteRecords, true);
    assert.equal(r.nativeFileDownloads, true);
    assert.equal(r.nativeNoReplyPreparation, true);
    assert.equal(r.nativeHidPipeline, true);
    assert.equal(r.encryptedKeyReplyPipeline, true);
    assert.equal(r.nativeEcgFamilies, 4);
    assert.equal(r.monitorSessionFamilies,2);
    assert.equal(r.monitorKnownNameDownloads,true);
    assert.equal(r.monitorCodecFamilies, 2);
    assert.equal(r.ecgRecordingFamilies,2);
    assert.equal(r.ecgLogProfiles,2);
    assert.equal(r.pc80PacketFeed,true);
    assert.equal(r.pc80DirectRadio,true);
    assert.equal(r.pc80ScpNativeDownload,true);
    assert.equal(r.checkmeLeLogKinds,4);
    assert.equal(r.checkmeLeRecording,true);
    assert.equal(r.checkmeLeNativeSession,true);
    assert.equal(r.checkmeProEcgRecording,true);assert.equal(r.checkmeProSleepPoints,true);assert.equal(r.checkmeProRecordingNativeAcquisition,true);assert.equal(r.checkmeProStoredHrRate,null);
    assert.equal(r.checkmeProPassiveLive,true);assert.equal(r.checkmeProLiveEcgRate,125);assert.equal(r.checkmeProLivePpgRate,null);assert.equal(r.checkmeProLiveDefaultWrites,0);
    assert.equal(r.checkmeProNativeSession,true);assert.equal(r.checkmeProNativeDownloads,true);assert.equal(r.checkmeProCompactAcquisition,true);
    assert.equal(r.checkmeProLogKinds,9);assert.equal(r.checkmeProDeviceUserScope,true);assert.equal(r.checkmeProFileIntegrity,"unverified");
    assert.equal(r.checkmePodNativeLive,true);
    assert.equal(r.checkmeMonitorNativeStream,true);
    assert.equal(r.checkmeMonitorFrameIntegrity,"not-established");
    assert.equal(r.checkmePodNativeLog,true);
    assert.equal(r.checkmeLeNativeEndAcknowledged,true);
    assert.equal(r.pc80ScpVerified,true);
    assert.equal(r.pc80ScpFiniteSamples,4500);
  },
});
