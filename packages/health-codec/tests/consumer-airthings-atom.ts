import{airthingsAtomDevice,connectAirthingsAtom}from'health-codec/local/airthings/atom';import type{AirthingsAtomReading,AirthingsAtomQuantity}from'health-codec/local/airthings/atom';import{airthingsDevice,connectAirthings}from'health-codec/local/airthings';import{createHealthApi}from'health-codec/api';
declare const observedService:string;
async function hints(){const o={targetUserId:'owner',connectionId:'session',service:observedService};const room=createHealthApi({room:airthingsAtomDevice('wave-enhance-eu',o)}).device('room');await room.start({});const reading=await room.getTemperature();if(reading.status==='ok'){const q:AirthingsAtomQuantity<'degC'>=reading.data.temperature;const raw:AirthingsAtomReading<'wave-enhance-eu'>=reading.raw;const co2:number|null|undefined=raw.current.co2.value;const native:number|null|undefined=raw.current.noise.value;void[q,co2,native];}await room.getPressure();const native=room.api.connection();const mode:'not-configured'|'smartlink'|'bluetooth'|'unknown'=(await native.connectivity()).mode;void mode;
  const radon=createHealthApi({radon:airthingsAtomDevice('corentium-home2',o)}).device('radon');await radon.start({});const c=await radon.api.connection().current();const zero:number|null|undefined=c.current.radon1Year.value;void zero;
  // @ts-expect-error Corentium does not inherit the Enhance pressure sensor.
  radon.getPressure();
  // @ts-expect-error Corentium raw output has no inherited CO2 field.
  c.current.co2;
  // @ts-expect-error An observed service binding is required,no guessed universal Atom service.
  airthingsAtomDevice('wave-enhance-eu',{targetUserId:'owner',connectionId:'session'});
  // @ts-expect-error Current-only Atom paths do not establish a history endpoint.
  native.history();
  const wave=await connectAirthings({model:'wave-plus',targetUserId:'owner',connectionId:'s',diagnostics:true});const v:number=(await wave.diagnostics()).batteryVolts;const sub:string|null=(await wave.subChipVersion()).version;void[v,sub];
  const mini=await connectAirthings({model:'wave-mini',targetUserId:'owner',connectionId:'m',diagnostics:true});await mini.diagnostics();
  // @ts-expect-error Mini SUB command is not the Plus/Radon command.
  mini.subChipVersion();
  // @ts-expect-error Gen1 diagnostics are not established by the selected Wave protocol.
  airthingsDevice('wave-gen1',{targetUserId:'owner',connectionId:'g',diagnostics:true});
  const atom=await connectAirthingsAtom({...o,model:'wave-enhance-us'});const info=await atom.information('firmware');const b:Uint8Array=info.raw;void b;await atom.close();await wave.close();await mini.close();await radon.disconnect();await room.disconnect();}
void hints;
