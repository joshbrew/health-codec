import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyViatom() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./viatom-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: [
      "checkme-pro-named-ecg","checkme-pro-named-sleep",
      "bp2-ecg","bp2-bp","bp2-stored-ecg-file","bp2-stored-ecg-native","bp2-stored-blood-pressure-file","bp2-stored-blood-pressure-native",
      "checkme-pro-users","checkme-pro-ecg","checkme-pro-oximetry","checkme-pro-temperature","checkme-pro-sleep","checkme-pro-blood-pressure","checkme-pro-daily-check","checkme-pro-pedometer","checkme-pro-glucose",
      "checkme-pro-native-users","checkme-pro-native-ecg","checkme-pro-native-oximetry","checkme-pro-native-temperature","checkme-pro-native-sleep","checkme-pro-native-blood-pressure","checkme-pro-native-daily-check","checkme-pro-native-pedometer","checkme-pro-native-glucose",
      "checkme-pro-recording-ecg-file","checkme-pro-recording-ecg-native","checkme-pro-recording-sleep-file","checkme-pro-recording-sleep-native",
      "checkme-pro-live",
      "checkme-monitor",
      "checkme-pod-live","checkme-pod-log",
      "checkme-le-native-log","checkme-le-native-recording",
      "checkme-le-ecg","checkme-le-oximetry","checkme-le-daily-check","checkme-le-temperature","checkme-le-recording",
      "pc80-scp",
      "pc80-native",
      "pc80",
      "er1-hr-3byte-v1","er2-analysis-32byte-v1",
      "er1-recording","er2-recording",
      "er3", "lepod", "er3-downloaded", "lepod-downloaded",
      "er1",
      "er2",
      "oxy2-encrypted",
      "oxy2-encrypted-downloaded",
      "oxy2-hid",
      "oxy2-hid-downloaded",
      "oxy2-native",
      "oxy2-native-downloaded",
      "oxy",
      "oxy2",
      "oxy-file",
      "oxy2-file",
      "oxy-downloaded",
      "oxy2-downloaded",
    ],
    allowedOrigins: [],
    sockets: false,
  });
  let client, d;
  try {
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    for (const family of ["oxy", "oxy2"]) {
      d = await client.start(family, {
        family: "other",
        expectedDeviceId: "other",
        source: { targetUserId: "other" },
      });
      const p = await d.getProfile();
      assert.equal(p.status, "ok");
      assert.equal(p.data.profile.family, family);
      const r = await d.getHeartRate();
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.ok(r.data.heartRate.values instanceof Uint16Array);
      assert.equal(r.data.heartRate.values.at(-1), 65);
      const w = await d.getPpg();
      assert.equal(w.data.ppg[0].values[1], 156);
      assert.ok(w.raw.frames[0].raw instanceof Uint8Array);
      await d.disconnect();
      d = await client.start(family + "-file", {});
      const a = await d.getOxygenSaturation(),
        b = await d.getOxygenSaturation();
      assert.equal(a.data.oxygenSaturation.values[0], 97);
      assert.equal(b.data.oxygenSaturation.invalid[0], 1);
      assert.equal(b.raw.block.done, true);
      await d.disconnect();
      d = await client.start(family + "-downloaded", {
        name: "other",
        source: { targetUserId: "other" },
      });
      const meta = await d.getProfile();
      assert.equal(meta.data.profile.samples, 2);
      const first = await d.getHeartRate(),
        last = await d.getHeartRate();
      assert.equal(first.data.heartRate.values[0], 65);
      assert.equal(first.raw.source.targetUserId, "fixture-owner");
      assert.equal(last.data.heartRate.invalid[0], 1);
      assert.equal(last.raw.block.done, true);
      await d.disconnect();
    }
    d = await client.start("oxy2-native", {
      fileAccess: { mode: "other" },
      expectedDeviceId: "other",
    });
    const native = await d.getProfile();
    assert.equal(native.data.profile.preparation.profile, "t8520-no-reply");
    assert.equal(native.data.profile.preparation.auth, "no-reply-observed");
    assert.equal(native.data.profile.preparation.transport.attMtu, 517);
    assert.ok(
      native.data.profile.preparation.configurationRaw.payload instanceof
        Uint8Array,
    );
    assert.equal(
      Object.hasOwn(native.data.profile.preparation, "token"),
      false,
    );
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65);
    await d.disconnect();
    d = await client.start("oxy2-native-downloaded", {});
    assert.equal((await d.getProfile()).data.profile.samples, 2);
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65);
    await d.disconnect();
    d = await client.start("oxy2-hid", {
      hid: { id: "other" },
      expectedDeviceId: "other",
    });
    const hid = await d.getProfile();
    assert.equal(hid.data.profile.hid.vendorId, 0x1915);
    assert.equal(hid.data.profile.preparation.profile, "o2rings-hid-no-reply");
    assert.equal(hid.data.profile.preparation.transport.kind, "hid");
    assert.equal("attMtu" in hid.data.profile.preparation.transport, false);
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65);
    assert.equal((await d.getPpg()).data.ppg[0].values[1], 156);
    await d.disconnect();
    d = await client.start("oxy2-hid-downloaded", {});
    assert.equal((await d.getProfile()).data.profile.samples, 2);
    const usb = await d.getHeartRate();
    assert.equal(usb.raw.source.transport, "web-hid");
    assert.equal(usb.data.heartRate.values[0], 65);
    await d.disconnect();
    d = await client.start("oxy2-encrypted", {
      fileAccess: { createCipher: "other" },
      expectedDeviceId: "other",
    });
    const cipher = (await d.getProfile()).data.profile;
    assert.equal(cipher.mode, "file-sync-encrypted");
    assert.equal(cipher.preparation.auth, "key-reply-observed");
    assert.ok(cipher.infoResponse.payload instanceof Uint8Array);
    assert.ok(cipher.infoResponse.decodedPayload instanceof Uint8Array);
    assert.equal(cipher.infoResponse.decodedPayload.length, 60);
    assert.equal(Object.hasOwn(cipher.preparation, "key"), false);
    const encryptedPpg = await d.getPpg();
    assert.equal(encryptedPpg.data.ppg[0].values[1], 156);
    assert.equal(encryptedPpg.raw.frames[0].payload.length, 32);
    assert.equal(encryptedPpg.raw.frames[0].decodedPayload.length, 30);
    assert.equal(encryptedPpg.raw.frames[0].cipher, "aes-128-ecb-pkcs7");
    await d.disconnect();
    d = await client.start("oxy2-encrypted-downloaded", {});
    assert.equal((await d.getProfile()).data.profile.samples, 2);
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65);
    await d.disconnect();
    for (const family of ["er1", "er2"]) {
      d = await client.start(family, {
        family: "other",
        expectedDeviceId: "other",
        source: { targetUserId: "other" },
      });
      const p = await d.getProfile();
      assert.equal(p.data.profile.family, family);
      assert.equal(
        p.data.profile.info.headerProfile,
        "lepu-info-maxlen31-serial38",
      );
      const r = await d.getEcg();
      assert.ok(r.data.ecg.values instanceof Int16Array);
      assert.equal(r.data.ecg.values[0], -32768);
      assert.equal(r.data.ecg.values.at(-1), 32767);
      assert.equal(r.data.ecg.invalid.at(-1), 1);
      if (family === "er1") {
        assert.ok(r.data.ecg.millivolts instanceof Float64Array);
        assert.equal(r.data.ecg.millivolts[0], -32768 * 0.002467);
        assert.ok(Number.isNaN(r.data.ecg.millivolts.at(-1)));
      } else assert.equal(r.data.ecg.millivolts, null);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.frame.family, family);
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      assert.equal((await d.getHeartRate()).data.heartRate.values[0], 4660);
      await d.disconnect();
    }
    for (const family of ["er3", "lepod"]) {
      d = await client.start(family, {family:"other", expectedBranch:"other",
        decode:{wave:"preserve"}, source:{targetUserId:"other"}});
      const p=(await d.getProfile()).data.profile;
      assert.equal(p.family,family);
      assert.equal(p.sampleRateHz,null);
      assert.equal(p.decode.wave.calibration,"sdk-0.00244140625");
      const r = await d.getEcg();
      assert.equal(r.raw.data.family, family);
      assert.equal(r.raw.source.targetUserId,"fixture-owner");
      assert.equal(r.raw.frame.command,family==="er3"?6:3);
      assert.equal(r.raw.data.parameters.temperatureCelsius, 36.51);
      assert.equal(r.data.ecg.firstIndexRaw, 0xf1234567);
      assert.equal(r.data.ecg.decoded.channels, 8);
      assert.ok(r.data.ecg.decoded.values instanceof Int16Array);
      assert.equal(r.data.ecg.decoded.invalid[7], 1);
      assert.ok(Number.isNaN(r.data.ecg.decoded.millivolts[7]));
      assert.ok(r.data.ecg.compressed instanceof Uint8Array);
      assert.equal((await d.getHeartRate()).data.heartRate.values[0],4660);
      assert.equal((await d.getOxygenSaturation()).data.oxygenSaturation.values[0],97);
      const t=(await d.getTemperature()).data.temperature;
      assert.ok(t.values instanceof Float64Array);
      assert.equal(t.values[0],36.51);
      assert.equal(t.rawValues[0],3651);
      assert.equal((await d.getRespiration()).data.respiration.values[0],18);
      await d.disconnect();
      d=await client.start(family+"-downloaded",{name:"other"});
      const file=(await d.getProfile()).data.profile;
      assert.equal(file.family,family);
      assert.equal(file.complete,true);
      assert.equal(file.bytes.length,137);
      assert.equal(file.bytes[0],5);
      assert.ok(file.bytes instanceof Uint8Array);
      assert.equal(file.end.command,244);
      await d.disconnect();
    }
    for(const family of ["er1","er2"]){
      d=await client.start(family+"-recording",{expectedMagic:0,source:{targetUserId:"other"}});
      const p=(await d.getProfile()).data.profile;
      assert.equal(p.family,family);assert.equal(p.samples,8);assert.equal(p.integrity,"unverified");
      assert.equal(p.recordingTimeSeconds,0xf2345678);assert.ok(p.header instanceof Uint8Array);
      const a=await d.getEcg();assert.ok(a.data.ecg.values instanceof Int16Array);
      assert.equal(a.data.ecg.values[1],-32768);assert.equal(a.data.ecg.values[2],32767);
      assert.ok(Number.isNaN(a.data.ecg.millivolts[2]));assert.equal(a.raw.source.targetUserId,"fixture-owner");
      assert.equal(a.raw.metadata.clockBasis,"sample-index");
      const b=await d.getEcg(),last=await d.getEcg();
      assert.equal(b.raw.block.start,3);assert.equal(last.raw.block.start,6);assert.equal(last.raw.block.done,true);
      await d.disconnect();
    }
    for(const profile of ["er1-hr-3byte-v1","er2-analysis-32byte-v1"]){
      d=await client.start(profile,{profile:"other",expectedVersion:99,source:{targetUserId:"other"}});
      const p=(await d.getProfile()).data.profile;
      assert.equal(p.profile,profile);assert.equal(p.records,3);assert.equal(p.clockBasis,"record-index");
      assert.equal(p.sampleRateHz,null);assert.equal(p.integrity,"unverified");
      const events=(await d.getEvents()).data.events;
      assert.equal(events.data.events[0].clock.unit,"record-index");assert.equal(events.data.events[0].clock.value,0);
      assert.equal(events.raw[0].source.targetUserId,"fixture-owner");
      assert.ok(events.raw[0].block.raw instanceof Uint8Array);
      const last=await d.getHeartRate();assert.equal(last.raw.block.start,2);assert.equal(last.raw.block.done,true);
      assert.equal(last.data.heartRate.validity,"not-specified");assert.equal(last.data.heartRate.recordIndices[0],2);
      if(profile==="er1-hr-3byte-v1"){
        assert.ok(last.data.heartRate.values instanceof Uint8Array);assert.equal(last.data.heartRate.values[0],65);
        assert.equal(events.data.events[0].code.value,127);
      }else{
        assert.ok(last.data.heartRate.values instanceof Uint16Array);assert.equal(last.data.heartRate.values[0],123);
        const rows=events.raw[0].block.records;
        assert.equal(rows[0].result,0xffffffff);assert.equal(rows[0].diagnosis.status,"poor-signal");
        assert.equal(rows[1].diagnosis.unknownBits,0x80000000);assert.equal(rows[0].stRaw,-32768);
      }
      await d.disconnect();
    }
    d=await client.start("pc80",{initialTransferMode:"recording",source:{targetUserId:"other"}});
    const pcMeta=(await d.getProfile()).data.profile;
    assert.equal(pcMeta.nativeAckOwner,"host-provider");assert.equal(pcMeta.transferMode,"unknown");
    assert.equal((await d.getEvents()).data.events.data.events[0].code.value,85);
    const pcHr=await d.getHeartRate();assert.equal(pcHr.data.heartRate.values[0],65);
    assert.equal(pcHr.raw.source.targetUserId,"fixture-owner");assert.equal(pcHr.raw.packet.sequence,255);
    const pcWave=await d.getEcg();assert.ok(pcWave.data.ecg.rawWords instanceof Uint16Array);
    assert.equal(pcWave.data.ecg.rawWords[0],65535);assert.equal(pcWave.data.ecg.values[0],4095);
    assert.ok(pcWave.data.ecg.millivolts instanceof Float64Array);assert.equal(pcWave.raw.packet.displayGain,4);
    const result=(await d.getEvents()).raw.packet.result;assert.ok(result.calendarBcd instanceof Uint8Array);
    assert.equal(result.heartRate,90);assert.equal(result.resultCode,16);
    assert.equal((await d.getEvents()).data.events.done,true);
    assert.equal((await d.getProfile()).data.profile.info.serial,null);await d.disconnect();
    d=await client.start("pc80-native",{session:"other",expectedDeviceType:9,expectedSerialBytes:[0],source:{targetUserId:"other"}});
    const nativePc=(await d.getProfile()).data.profile;
    assert.equal(nativePc.nativeAckOwner,"health-codec");assert.equal(nativePc.nativeSession.infoVerified,true);
    assert.equal(nativePc.nativeSession.nativeAckOwner,"health-codec");assert.equal(nativePc.info.serial,null);
    const nativePcHr=await d.getHeartRate();assert.equal(nativePcHr.data.heartRate.values[0],65);
    assert.equal(nativePcHr.raw.source.targetUserId,"fixture-owner");
    const nativePcWave=await d.getEcg();assert.ok(nativePcWave.data.ecg.rawWords instanceof Uint16Array);
    assert.equal(nativePcWave.data.ecg.rawWords[0],65535);assert.ok(nativePcWave.data.ecg.millivolts instanceof Float64Array);
    const endNative=[];for await(const r of d.stream("events"))endNative.push(r.data.events);
    assert.equal(endNative.at(-1).done,true);assert.equal((await d.getProfile()).data.profile.nativeSession.serialVerified,true);
    await d.disconnect();
    d=await client.start("pc80-scp",{profile:"other",source:{targetUserId:"other"}});
    const scp=(await d.getProfile()).data.profile;
    assert.equal(scp.integrity.verified,true);assert.equal(scp.integrity.policy,"require");
    assert.equal(scp.sections.length,6);assert.equal(scp.samples,4500);
    assert.equal(scp.sampleIntervalMicroseconds,6666);assert.equal(scp.amplitudeNanovoltsPerUnit,805);
    assert.equal(scp.sections.every(s=>s.crc.matches),true);
    const scpFirst=await d.getEcg(),scpLast=await d.getEcg();
    assert.equal(scpFirst.raw.source.targetUserId,"fixture-owner");
    assert.ok(scpFirst.data.ecg.rawWords instanceof Uint16Array);
    assert.ok(scpLast.data.ecg.values instanceof Uint16Array);
    assert.equal(scpFirst.data.ecg.rawWords.length,4096);assert.equal(scpLast.data.ecg.values.length,404);
    assert.equal(scpLast.raw.block.done,true);assert.equal(scpFirst.data.ecg.millivolts,null);
    await d.disconnect();
    for(const kind of["ecg","oximetry","daily-check","temperature"]){
      d=await client.start(`checkme-le-${kind}`,{kind:"other",source:{targetUserId:"other"}});
      assert.equal((await d.getProfile()).data.profile.kind,kind);
      const r=kind==="ecg"?await d.getEvents():kind==="temperature"?await d.getTemperature():await d.getHeartRate();
      assert.equal(r.raw.source.targetUserId,"fixture-owner");assert.equal(r.raw.block.records[0].calendar.valid,true);
      if(kind==="temperature"){assert.ok(r.data.temperature.values instanceof Float32Array);assert.ok(Number.isNaN(r.data.temperature.values[1]));assert.equal(r.raw.block.records[1].temperatureRawBits,0x7fa12345);}
      if(kind==="daily-check")assert.ok(r.data.heartRate.values instanceof Uint16Array);
      if(kind==="oximetry"){assert.ok(r.data.heartRate.values instanceof Uint8Array);assert.equal(r.data.heartRate.invalid[0],1);}
      if(kind==="ecg")assert.equal(r.data.events.data.events[0].clock.unit,"record-index");
      await d.disconnect();
    }
    d=await client.start("checkme-le-recording",{profile:"other"});
    const checkmeMeta=(await d.getProfile()).data.profile;assert.equal(checkmeMeta.samples,7);assert.equal(checkmeMeta.integrity,"unverified");
    const checkmeWave=await d.getEcg(),checkmeHr=await d.getHeartRate();
    assert.ok(checkmeWave.data.ecg.values instanceof Int16Array);assert.ok(checkmeWave.data.ecg.millivolts instanceof Float64Array);
    assert.equal(checkmeWave.data.ecg.values[0],-32768);assert.equal(checkmeWave.data.ecg.millivolts[0],-32768*4033/(32767*12*8));
    assert.ok(checkmeHr.data.heartRate.values instanceof Uint16Array);assert.equal(checkmeHr.data.heartRate.values[1],65535);
    assert.equal(checkmeHr.raw.block.start,0);assert.equal(checkmeWave.raw.source.targetUserId,"fixture-owner");await d.disconnect();
    for(const recording of[false,true]){
      d=await client.start(recording?"checkme-le-native-recording":"checkme-le-native-log",{native:{expectedInfo:{SN:"other"}},source:{targetUserId:"other"}});
      const r=recording?await d.getEcg():await d.getHeartRate();
      assert.equal(r.raw.source.targetUserId,"fixture-owner");assert.equal(r.raw.source.deviceId,"selected");
      if(recording){assert.ok(r.data.ecg.values instanceof Int16Array);assert.equal(r.data.ecg.values[0],-32768);assert.equal((await d.getHeartRate()).data.heartRate.values[1],65535);}
      else{assert.ok(r.data.heartRate.values instanceof Uint16Array);assert.equal(r.data.heartRate.values[1],65535);}
      await d.disconnect();
    }
    d=await client.start("checkme-pod-live",{expectedInfo:{BranchCode:"other"},source:{targetUserId:"other"}});
    assert.equal((await d.getProfile()).data.profile.info.BranchCode,"POD_TEST01");
    const podHr=await d.getHeartRate(),podPpg=await d.getPpg(),podTemp=await d.getTemperature();
    assert.ok(podHr.data.heartRate.values instanceof Uint16Array);assert.equal(podHr.data.heartRate.values[0],65535);assert.equal(podHr.raw.source.targetUserId,"fixture-owner");
    assert.ok(podPpg.data.ppg.values instanceof Int16Array);assert.equal(podPpg.data.ppg.values[0],-32768);assert.equal(podPpg.data.ppg.sampleRateHz,125);
    assert.equal(podTemp.data.temperature.rawValues[0],65535);assert.equal(podTemp.data.temperature.values[0],6553.5);await d.disconnect();
    d=await client.start("checkme-pod-log",{native:{expectedInfo:{SN:"other"}}});
    assert.equal((await d.getProfile()).data.profile.records,3);const storedPodHr=await d.getHeartRate();
    assert.ok(storedPodHr.data.heartRate.values instanceof Uint8Array);assert.deepEqual(storedPodHr.data.heartRate.values,Uint8Array.of(0,0,255));assert.equal(storedPodHr.raw.block.records[2].calendar.valid,false);await d.disconnect();
    d=await client.start("checkme-monitor",{startup:"other",headerByte3:0,source:{targetUserId:"other"}});
    const monitorMeta=(await d.getProfile()).data.profile;assert.equal(monitorMeta.frameIntegrity,"not-established");assert.equal(monitorMeta.identity,"selected-device-only");
    const monitorEcg=await d.getEcg(),monitorPpg=await d.getPpg(),monitorHr=await d.getHeartRate(),monitorSat=await d.getOxygenSaturation(),monitorEvents=await d.getEvents();
    assert.ok(monitorEcg.data.ecg.values instanceof Int16Array);assert.equal(monitorEcg.data.ecg.values[0],-32768);assert.ok(monitorEcg.data.ecg.millivolts instanceof Float64Array);assert.equal(monitorEcg.data.ecg.millivolts[0],(-32768*4033/393204)*1.05);
    assert.ok(monitorPpg.data.ppg.values instanceof Uint16Array);assert.equal(monitorPpg.data.ppg.values[4],65535);assert.equal(monitorHr.data.heartRate.values[0],65535);assert.equal(monitorHr.raw.source.targetUserId,"fixture-owner");
    assert.equal(monitorSat.data.oxygenSaturation.values[0],255);assert.equal(monitorEvents.data.events.raw[0].data.parameters.pulseRate,65534);assert.equal(monitorEcg.data.ecg.sampleRateHz,25);await d.disconnect();
    for(const [kind,metric]of Object.entries({users:"events",ecg:"events",oximetry:"heartRate",temperature:"temperature",sleep:"sleep","blood-pressure":"bloodPressure","daily-check":"oxygenSaturation",pedometer:"steps",glucose:"glucose"})){
      d=await client.start("checkme-pro-"+kind,{source:{targetUserId:"other"},selection:{kind:"glucose",deviceUserId:99}});
      const m=(await d.getProfile()).data.profile;assert.equal(m.selection.kind,kind);assert.equal(m.integrity,"unverified");assert.equal(m.ownership,"caller-selection-not-verified");
      if(["glucose","blood-pressure","daily-check","pedometer"].includes(kind))assert.equal(m.selection.deviceUserId,7);
      const rows=[];for await(const r of d.stream(metric)){assert.equal(r.raw.source.targetUserId,"fixture-owner");assert.ok(r.raw.block.raw instanceof Uint8Array);rows.push(...r.raw.block.records);}
      assert.equal(rows.length,3);assert.equal(rows[0].kind,kind);assert.ok(rows[0].raw instanceof Uint8Array);
      if(kind==="users"){assert.equal(rows[0].deviceUserId,0);assert.equal(rows[0].name,"José");assert.ok(rows[0].nameRaw instanceof Uint8Array);}
      if(kind==="temperature")assert.equal(rows[1].temperatureCelsius,6553.5);
      if(kind==="sleep"){assert.equal(rows[0].durationRaw,4294967295);assert.equal(rows[0].durationNativeInt,-1);}
      if(kind==="daily-check")assert.ok(rows[0].bloodPressureRaw instanceof Uint8Array);
      if(kind==="glucose")assert.equal(rows[0].reserved.length,23);
      if(kind==="pedometer")assert.equal(rows[0].steps,4294967295);
      await d.disconnect();
    }
    for(const [kind,metric]of Object.entries({users:"events",ecg:"events",oximetry:"heartRate",temperature:"temperature",sleep:"sleep","blood-pressure":"bloodPressure","daily-check":"oxygenSaturation",pedometer:"steps",glucose:"glucose"})){
      d=await client.start("checkme-pro-native-"+kind,{source:{targetUserId:"other"},native:{expectedInfo:{SN:"other"}},selection:{kind:"glucose",deviceUserId:99}});
      const m=(await d.getProfile()).data.profile;assert.equal(m.selection.kind,kind);assert.equal(m.integrity,"unverified");if(["glucose","blood-pressure","daily-check","pedometer"].includes(kind))assert.equal(m.selection.deviceUserId,7);
      let count=0;for await(const r of d.stream(metric)){assert.equal(r.raw.source.targetUserId,"fixture-owner");assert.ok(r.raw.block.raw instanceof Uint8Array);assert.equal(r.raw.block.records[0].kind,kind);count+=r.raw.block.count;}assert.equal(count,3);await d.disconnect();
    }
    d=await client.start("checkme-pro-live",{startup:"request-byte01",profile:"checkme-monitor-a55a43-v1",source:{targetUserId:"other"}});
    const proLiveMeta=(await d.getProfile()).data.profile;assert.equal(proLiveMeta.controls,"not-established");assert.equal(proLiveMeta.documentedSampleRateHz,125);assert.equal(proLiveMeta.frameIntegrity,"not-established");assert.equal(proLiveMeta.identity,"selected-device-only");
    const proE=await d.getEcg(),proP=await d.getPpg(),proH=await d.getHeartRate(),proS=await d.getOxygenSaturation(),proEvents=await d.getEvents();
    assert.ok(proE.data.ecg.values instanceof Int16Array);assert.equal(proE.data.ecg.values[0],-32768);assert.ok(proE.data.ecg.millivolts instanceof Float64Array);assert.equal(proE.data.ecg.millivolts[0],(-32768*4033/393204)*1.05);assert.equal(proE.data.ecg.sampleRateHz,125);assert.equal(proE.raw.source.targetUserId,"fixture-owner");
    assert.ok(proP.data.ppg.values instanceof Uint16Array);assert.equal(proP.data.ppg.values[4],65535);assert.equal(proP.data.ppg.sampleRateHz,null);assert.equal(proH.data.heartRate.values[0],65535);assert.equal(proS.data.oxygenSaturation.values[0],255);assert.equal(proEvents.data.events.raw[0].data.parameters.pulseRate,65534);await d.disconnect();
    for(const mode of["file","native"])for(const kind of["ecg","sleep"]){
      d=await client.start("checkme-pro-recording-"+kind+"-"+mode,{native:{fileName:"other"},source:{targetUserId:"other"}});const m=(await d.getProfile()).data.profile;assert.equal(m.integrity,"unverified");
      if(kind==="ecg"){assert.equal(m.samples,7);assert.equal(m.heartRateSampleRateHz,null);assert.equal(m.summary.qrsRaw,65534);const[e,h]=await Promise.all([d.getEcg(),d.getHeartRate()]);assert.ok(e.data.ecg.values instanceof Int16Array);assert.equal(e.data.ecg.values[0],-32768);assert.equal(e.data.ecg.sampleRateHz,500);assert.ok(e.data.ecg.millivolts instanceof Float64Array);assert.equal(e.data.ecg.millivolts[0],-32768*4033/3145632);assert.ok(h.data.heartRate.values instanceof Uint16Array);assert.equal(h.data.heartRate.values[1],65535);assert.equal(h.data.heartRate.sampleRateHz,null);assert.equal("invalid"in h.data.heartRate,false);assert.equal(e.raw.source.targetUserId,"fixture-owner");}
      else{const s=await d.getSleep(),h=await d.getHeartRate(),o=await d.getOxygenSaturation();assert.ok(s.data.sleep.oxygenSaturation instanceof Uint8Array);assert.deepEqual([...s.data.sleep.pulseRate],[0,255]);assert.equal(s.data.sleep.pointIntervalSeconds,2);assert.equal(h.data.heartRate.startPoint,2);assert.equal(o.data.oxygenSaturation.startPoint,4);assert.equal(s.raw.source.targetUserId,"fixture-owner");}
      await d.disconnect();
    }
    d=await client.start("bp2-ecg",{responseStatus:255,source:{targetUserId:"other"}});const bp2Meta=(await d.getProfile()).data.profile,bp2E=await d.getEcg(),bp2H=await d.getHeartRate();
    assert.equal(bp2Meta.profile,"bp2-sdk139-rt");assert.equal(bp2Meta.automaticPolling,false);assert.equal(bp2Meta.info.serial,"SYNTHETIC");assert.ok(bp2E.data.ecg.values instanceof Int16Array);assert.equal(bp2E.data.ecg.values[4],32767);assert.ok(bp2E.data.ecg.sdkZeroMarker instanceof Uint8Array);assert.equal(bp2E.data.ecg.sdkZeroMarker[4],1);assert.equal(bp2E.data.ecg.millivolts[4],32767*0.003098);assert.equal(bp2E.raw.source.targetUserId,"fixture-owner");assert.equal(bp2E.raw.frame.command,8);assert.equal(bp2H.data.heartRate.origin,"ecg");assert.equal(bp2H.data.heartRate.values[0],65535);await d.disconnect();
    d=await client.start("bp2-bp",{});const bp2B=await d.getBloodPressure(),bp2P=await d.getHeartRate();assert.equal(bp2B.data.bloodPressure.kind,"bp-result");assert.equal(bp2B.data.bloodPressure.pressureUnit,"native");assert.ok(bp2B.raw.data.parameter.raw instanceof Uint8Array);assert.equal(bp2P.data.heartRate.origin,"pulse");await d.disconnect();
    for(const kind of["ecg","blood-pressure"])for(const mode of["file","native"]){d=await client.start("bp2-stored-"+kind+"-"+mode,{native:{fileName:"other"},source:{targetUserId:"other"}});const meta=(await d.getProfile()).data.profile;assert.equal(meta.kind,kind);assert.equal(meta.integrity,"unverified");assert.equal(meta.measurementTimeRawSeconds,4294967295);
      if(kind==="ecg"){const e=await d.getEcg();assert.ok(e.data.ecg.values instanceof Int16Array);assert.equal(e.data.ecg.values[4],32767);assert.equal(e.data.ecg.sampleRateHz,125);assert.equal(e.data.ecg.millivolts[4],32767*.003098);assert.equal(e.raw.source.targetUserId,"fixture-owner");}
      else{const b=await d.getBloodPressure();assert.equal(b.data.bloodPressure.systolicRaw,65535);assert.equal(b.data.bloodPressure.sdkArrhythmia,true);assert.ok(b.data.bloodPressure.raw instanceof Uint8Array);}
      const h=await d.getHeartRate();assert.ok(h.data.heartRate.values instanceof Uint16Array);assert.equal(h.data.heartRate.origin,"recording-summary");assert.equal(h.data.heartRate.sampleRateHz,null);await d.disconnect();
    }
    for(const kind of["ecg","sleep"]){d=await client.start("checkme-pro-named-"+kind,{native:{fileName:"other"}});if(kind==="ecg")assert.equal((await d.getEcg()).data.ecg.values[0],-32768);else assert.equal((await d.getSleep()).data.sleep.pointIntervalSeconds,2);await d.disconnect();}
    return {
      proCivilRecordingNames:true,proNamedNativeAcquisition:true,
      bp2StoredRecording:true,bp2NativeFileDownloads:true,bp2StoredBloodPressure:true,bp2StoredEcgRate:125,
      bp2NativeSession:true,bp2CommonHandles:true,bp2RawMarkers:true,bp2BloodPressure:true,
      checkmeProEcgRecording:true,checkmeProSleepPoints:true,checkmeProRecordingNativeAcquisition:true,checkmeProRecordingIndependentCursors:true,checkmeProStoredHrRate:null,
      checkmeProPassiveLive:true,checkmeProLiveEcgRate:125,checkmeProLivePpgRate:null,checkmeProLiveDefaultWrites:0,
      checkmeProNativeSession:true,checkmeProNativeDownloads:true,checkmeProNativeEndAcknowledged:true,checkmeProCompactAcquisition:true,
      checkmeProLogKinds:9,checkmeProDeviceUserScope:true,checkmeProFileIntegrity:"unverified",
      checkmeMonitorNativeStream:true,checkmeMonitorRawMixedWords:true,checkmeMonitorDefaultWrites:0,checkmeMonitorFrameIntegrity:"not-established",
      checkmePodNativeLive:true,checkmePodNativeLog:true,checkmePodBranchPin:true,checkmePodRawSignedWave:true,checkmeClassicSharedSession:true,
      checkmeLeNativeSession:true,checkmeLeNativeDownloads:true,checkmeLeNativeEndAcknowledged:true,checkmeLeCompactAcquisition:true,
      checkmeLeLogKinds:4,checkmeLeRecording:true,checkmeLeFileIntegrity:"unverified",checkmeLeIndependentCursors:true,
      pc80ScpNativeDownload:true,pc80ScpVerified:true,pc80ScpFiniteSamples:4500,
      pc80PacketFeed:true,
      pc80DirectRadio:true,
      pc80NativeAckOwner:true,
      pc80HeartbeatDefault:false,
      pc80HostAckOwner:true,
      ecgLogProfiles:2,
      ecgLogRecordClock:true,
      ecgLogFileIntegrity:"unverified",
      ecgRecordingFamilies:2,
      ecgRecordingIntegrity:"unverified",
      ecgRecordingFiniteCursor:true,
      workerHttp: true,
      bothFamilies: true,
      exactTypedWire: true,
      finiteRecords: true,
      nativeFileDownloads: true,
      remoteEndAcknowledged: true,
      nativeNoReplyPreparation: true,
      nativeTransportAssertionOnly: true,
      nativeHidPipeline: true,
      hidNoBleMtu: true,
      encryptedKeyReplyPipeline: true,
      lazyNodeCipher: true,
      nativeEcgFamilies: 4,
      ecgSignedCounts: true,
      monitorCodecFamilies: 2,
      monitorRadioAdapter: true,
      monitorSessionFamilies: 2,
      monitorKnownNameDownloads: true,
      pinnedHostSelection: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await d?.disconnect();
    await client?.close();
    await host.close();
  }
}
