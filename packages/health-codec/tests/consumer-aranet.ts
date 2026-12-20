import{aranetDevice,connectAranet,decodeAranetCurrent,decodeAranetAdvertisement,decodeAranetHistory}from'health-codec/local/aranet';
import type{Aranet4Current,AranetRadiationCurrent,AranetQuantity,AranetReading,AranetModel}from'health-codec/local/aranet';
import{createHealthApi}from'health-codec/api';
declare const bytes:Uint8Array;
declare const selectedModel:AranetModel;
async function hints(){const options={targetUserId:'owner',connectionId:'session',smartHomeEnabled:true};
  const room=createHealthApi({room:aranetDevice('aranet4',options)}).device('room');await room.start({});const r=await room.getTemperature();if(r.status==='ok'){const value:AranetQuantity<'degC'>=r.data.temperature;const raw:AranetReading<'aranet4'>=r.raw;const co2:number|null=raw.current.co2.value;void[value,co2];}
  const p=await room.getProfile();if(p.status==='ok'){const model:'aranet4'=p.data.profile.model;void model;}
  const native:Aranet4Current=(await room.api.connection().current()).current;void native;
  // @ts-expect-error Ambient sensor has no heart rate getter.
  room.getHeartRate();
  const radiation=createHealthApi({dose:aranetDevice('radiation',options)}).device('dose');await radiation.start({});const exact:AranetRadiationCurrent=(await radiation.api.connection().current()).current;const integral:bigint=exact.doseTotalNSv;void integral;
  // @ts-expect-error Radiation device has no ambient temperature sensor.
  radiation.getTemperature();
  const one=await connectAranet({...options,model:'radon-one'});const radon=(await one.current()).current;
  // @ts-expect-error Radon One does not inherit Plus temperature channels.
  radon.temperature;
  // @ts-expect-error One does not inherit Plus temperature history.
  one.history('temperature');
  for await(const page of radiation.api.connection().history('doseTotal',{maxRecords:100})){const value:bigint|null=page.values[0].value;const original:Uint8Array=page.frame.raw;void[value,original];
    // @ts-expect-error Exact uint64 values are not coerced to number.
    const lossy:number=page.values[0].raw;void lossy;
  }
  // @ts-expect-error Aranet4 does not invent radiation history.
  room.api.connection().history('doseTotal');
  const history=decodeAranetHistory('temperature',bytes);const unit:'degC'=history.values[0].unit;void unit;
  const advertised=decodeAranetAdvertisement('radiation',{manufacturerId:0x0702,data:bytes});if(advertised.values){const total:number=advertised.values.doseTotalNSv;void total;}
  const oneAd=decodeAranetAdvertisement('radon-one',{manufacturerId:0x0702,data:bytes});if(oneAd.values){
    // @ts-expect-error Passive One records do not gain Plus temperature or GATT averages.
    oneAd.values.temperature;
  }
  const packet:Aranet4Current=decodeAranetCurrent('aranet4',bytes);void packet;
  const selected=createHealthApi({selected:aranetDevice(selectedModel,options)}).device('selected');await selected.start({});await selected.getProfile();
  // @ts-expect-error An arbitrary selected model does not guarantee ambient temperature support.
  selected.getTemperature();
  const notification=await connectAranet({...options,model:'aranet2',notificationHistory:true});for await(const page of notification.notificationHistory('humidity2',{windowRecords:16})){const protocol:'v1'=page.frames[0].protocol;const unit:'%'=page.values[0].unit;void[protocol,unit];
    // @ts-expect-error Native notification headers do not invent v2 clock/total fields.
    page.frames[0].header.ageSeconds;
  }
  const interval=await notification.setMeasurementInterval(5);const seconds:number=interval.observed.seconds;void seconds;
  const range=await notification.setBluetoothRange('extended');const mode:'normal'|'extended'=range.observed.bluetoothRange;void mode;
  // @ts-expect-error Unreviewed measurement intervals are absent from the type domain.
  notification.setMeasurementInterval(3);
  // @ts-expect-error Fixed-cadence radiation does not inherit adjustable interval control.
  radiation.api.connection().setMeasurementInterval(5);
  // @ts-expect-error Wider radiation payloads have no established v1 notification contract.
  connectAranet({...options,model:'radiation',notificationHistory:true});
  // @ts-expect-error No guessed model acceptance.
  aranetDevice('any-aranet',options);
  await notification.close();await one.close();await room.disconnect();await radiation.disconnect();await selected.disconnect();}
void hints;
