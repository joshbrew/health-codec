import {createHealthApi} from 'health-codec/api';
import {polarDevice,standardBleDevice,profileBleDevice,profileSerialDevice,wearDevice} from 'health-codec/api/local-sources';
import {gatewayDevice} from 'health-codec/api/bridges';
import type {BridgeBatch} from 'health-codec/bridges';
import {standardBleProfiles} from 'health-codec/local/standard';
import {createWearClient} from 'health-codec/local/wear';
import {createDeviceDecodeWorker} from 'health-codec/local/devices/worker';
const health=createHealthApi({polar:polarDevice({ecg:{measurement:'ecg',sampleRateHz:130}}),scale:standardBleDevice({weight:standardBleProfiles.weight}),muse:profileBleDevice('muse',{ppg:['ppg2']}),gateway:gatewayDevice(['eeg'],{preserveRaw:true})});
void health.device('polar').getEcg().then(r=>{if(r.status==='ok'){const time:bigint=r.data.ecg.polar.deviceTimeNs;void time;}});
void health.device('scale').getWeight().then(r=>{if(r.status==='ok'){const kg:number|null=r.data.weight.measurement.weight.value;void kg;
// @ts-expect-error Weight profile does not return systolic pressure.
r.data.weight.measurement.systolic;
}});
void health.device('muse').api.connection().write(new Uint8Array([1]));
// @ts-expect-error Device profile session has no PMD settings method.
health.device('muse').api.connection().settings('ecg');
void health.device('gateway').getEeg().then(r=>{if(r.status==='ok'){const raw:BridgeBatch=r.raw, eeg:BridgeBatch=r.data.eeg;void [raw,eeg];}});
void health.device('gateway').api.connection().readWithRaw(0).then(result => {
  if (!result) return;
  const raw: BridgeBatch = result.raw;
  const processed: BridgeBatch | undefined = result.processed;
  void [raw, processed];
});
const watch=createHealthApi({watch:wearDevice(createWearClient({nodes:async()=>({nodes:[]}),exchange:async()=>({})}),{ppg:['samsung.ppg']})}).device('watch');
void watch.getPpg().then(r=>{if(r.status==='ok'){const time:bigint=r.data.ppg.timestamps[0];void time;}});
void watch.api.lastCloseResult?.discardedQueuedSamples;

void health.device('muse').getPpg().then(r=>{if(r.status==='ok'){
  const red:Float64Array=r.data.ppg.packet.samples.red;
  const nativeStream:'muse-ppg2'=r.data.ppg.packet.stream;void red;void nativeStream;
  // @ts-expect-error A literal PPG characteristic does not expose an EEG electrode.
  r.data.ppg.packet.samples.AF7;
}});
const sensors=createHealthApi({
  board:profileSerialDevice('freeeeg32',['eeg','events']),
  nrf:profileBleDevice('nrf5x',{eeg:['eeg2'],ppg:['ppg']}),
});
void sensors.device('board').getEeg().then(r=>{if(r.status==='ok'){
  const last:Float64Array=r.data.eeg.packet.samples.eeg32;void last;
  // @ts-expect-error The 32-channel board does not create a 33rd electrode.
  r.data.eeg.packet.samples.eeg33;
}});
void sensors.device('board').getEvents().then(r=>{if(r.status==='ok'){
  const kind:'status'|'log'|'unknown'=r.data.events.packet.kind;void kind;
}});
void sensors.device('nrf').getEeg().then(r=>{if(r.status==='ok'){
  const bank:Float64Array=r.data.eeg.packet.samples.eeg9;void bank;
  // @ts-expect-error The second bank addresses electrodes 9–16.
  r.data.eeg.packet.samples.eeg1;
}});
void sensors.device('nrf').getPpg().then(r=>{if(r.status==='ok'){
  const temp:number|null=r.data.ppg.packet.metadata.dieTemperatureC;void temp;
}});
// @ts-expect-error Native tools have one canonical property.
health.device('muse').specific;
async function typedWorker(){
  const decoder=await createDeviceDecodeWorker({profile:'muse',streams:['ppg2']});
  const packets=await decoder.decode('ppg2',new Uint8Array(20));
  const red:Float64Array=packets[0].samples.red;void red;
  // @ts-expect-error Custom decoding for a literal native profile must preserve its packet/channel contract.
  health.device('muse').setup({targetUserId:'p',connectionId:'c',streams:['ppg2'],decode:async()=>[{kind:'unknown',stream:'arbitrary',metadata:{},raw:new Uint8Array()}]});
  await health.device('muse').setup({targetUserId:'p',connectionId:'c',streams:['ppg2'],decode:decoder.decode});
}
void typedWorker;
