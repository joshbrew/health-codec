import{airthingsDevice,connectAirthings,decodeAirthingsCurrent,decodeAirthingsGen1}from'health-codec/local/airthings';import type{AirthingsQuantity,AirthingsReading,AirthingsGen1Services,AirthingsWaveModel}from'health-codec/local/airthings';import{createHealthApi}from'health-codec/api';
declare const bytes:Uint8Array,gen1Services:AirthingsGen1Services,selectedModel:AirthingsWaveModel;
async function hints(){const o={targetUserId:'owner',connectionId:'session'};
  const room=createHealthApi({room:airthingsDevice('wave-plus',o)}).device('room');await room.start({bluetoothReady:true});const r=await room.getTemperature();if(r.status==='ok'){const q:AirthingsQuantity<'degC'>=r.data.temperature;const raw:AirthingsReading<'wave-plus'>=r.raw;const co2:number|null=raw.current.co2.value;void[q,co2];}
  const radon=createHealthApi({radon:airthingsDevice('wave-radon',o)}).device('radon');await radon.start({bluetoothReady:true});
  // @ts-expect-error Wave Radon does not inherit a pressure sensor.
  radon.getPressure();
  // @ts-expect-error No physiological waveform is inferred from an environmental profile.
  room.getPpg();
  const gen1=await connectAirthings({...o,model:'wave-gen1',gen1Services,bluetoothReady:true});const old=(await gen1.current()).current;const time:number|undefined=old.calendar?.year;const receipt:number=old.raw.temperature.receivedTimeMs;void[time,receipt];
  // @ts-expect-error Do not guess Gen1 service bindings from characteristic UUIDs.
  airthingsDevice('wave-gen1',o);
  // @ts-expect-error Packed model does not use arbitrary Gen1 services.
  airthingsDevice('wave-plus',{...o,gen1Services});
  const mini=decodeAirthingsCurrent('wave-mini',bytes);const pressureUnit:'hPa'=mini.pressure.unit;void pressureUnit;
  // @ts-expect-error Wave Mini has no inherited radon average.
  mini.radonShortTerm;
  const calendar=decodeAirthingsGen1('calendar',bytes).value;const year:number=calendar.year;void year;
  // @ts-expect-error Calendar parts have no fabricated UTC timestamp.
  calendar.timeMs;
  // @ts-expect-error Atom protocol has not been implemented by this Wave factory.
  airthingsDevice('wave-enhance',o);
  // @ts-expect-error History is still pending,not an invented handle.
  room.api.connection().history();
  await gen1.close();await room.disconnect();await radon.disconnect();}
void[hints,selectedModel];
