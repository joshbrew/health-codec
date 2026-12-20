import {createHealthApi,defineHealthDevice,healthReady,healthAction,healthReading} from 'health-codec/api';
import type {HealthOperationContext} from 'health-codec/api';
interface OpticalSession {readonly serial:string}
interface OpticalPpg {/** Raw photodiode counts; no voltage conversion. */readonly red:Int32Array;readonly sampleRateHz:number}
const optical=defineHealthDevice({id:'fixture-optical',transport:'bluetooth',setup:async(input:{deviceId:string})=>healthReady<OpticalSession>({serial:input.deviceId}),
 getPpg:async(request:{samples:number},context:HealthOperationContext<OpticalSession>)=>healthReading<OpticalPpg>({red:new Int32Array(request.samples),sampleRateHz:100}),
 api:{/** Fixture LED current, in mA. */setLed:(milliamps:number)=>milliamps},
 streams:{ppg:async function*(_request:{samples:number}){yield healthReading<OpticalPpg>({red:new Int32Array(1),sampleRateHz:100});}}});
const cloud=defineHealthDevice({id:'fixture-cloud',transport:'cloud',setup:async()=>healthAction({kind:'login',authorizationUrl:'https://host.invalid/authorize'}),completeLogin:async(_input:{code:string})=>healthReady({accountId:'linked'}),getSleep:async(_request:{date:string})=>healthReading({stages:['asleep'],date:'2026-10-21'})});
const api=createHealthApi({optical,cloud});
void api.device('optical').setup({deviceId:'selected'});void api.device('optical').api.setLed(1);
void api.device('optical').getPpg({samples:128}).then(r=>{if(r.status==='ok'){const samples:Int32Array=r.data.ppg.red;void samples;}});
void api.device('cloud').getSleep({date:'2026-10-21'}).then(r=>{if(r.status==='ok'){const stage:string=r.data.sleep.stages[0];void stage;}});
void api.device('cloud').getData({sleep:{date:'2026-10-21'}}).then(r=>{const stage:string|undefined=r.data.sleep?.stages[0];void stage;});
void api.device('optical').stream('ppg',{samples:32});

const opticalHandle = api.device('optical');
const available = opticalHandle.capabilities();
declare const selectedOptions: unknown;
void opticalHandle.read(available.read[0], selectedOptions);
void opticalHandle.stream(available.stream[0], selectedOptions);
void opticalHandle.subscribe(available.stream[0], (data, reading) => {
  void reading.raw;
  // @ts-expect-error A runtime-selected packet needs narrowing.
  void data.red;
}, selectedOptions);
void opticalHandle.record(available.stream[0], { batchSize: 3 }, selectedOptions);
// @ts-expect-error This driver only streams PPG.
void opticalHandle.subscribe('eeg', () => {});
// @ts-expect-error This driver only records PPG.
void opticalHandle.record('eeg');
// @ts-expect-error Named PPG streams need a sample count.
void opticalHandle.record('ppg', { batchSize: 10 });
void opticalHandle.subscribe('ppg', (data) => {
  const red: Int32Array = data.red;
  void red;
}, { samples: 32 });
// @ts-expect-error A known metric keeps its request type.
void opticalHandle.read('ppg', { samples: '32' });
// @ts-expect-error A named stream requires the driver's actual request.
void opticalHandle.stream('ppg', { samples: '32' });
// @ts-expect-error The selected device retains its exact setup options.
void api.device('optical').setup({code:'oauth-code'});
// @ts-expect-error No unknown device key.
void api.device('unknown');
// @ts-expect-error Cloud-specific methods cannot become optical-only methods.
void api.device('cloud').api.setLed(10);
// @ts-expect-error A sleep request needs the actual source date input.
void api.device('cloud').getSleep({samples:3});
// @ts-expect-error PPG uses a real typed buffer, not an arbitrary string.
const bad:OpticalPpg={red:'data',sampleRateHz:100};
void bad;

const baseDriver = { id: 'test', transport: 'file', setup: () => healthReady({}) };
// @ts-expect-error Setup has to report readiness, an action or a failure.
defineHealthDevice({ ...baseDriver, setup: async () => ({ serial: 'unknown' }) });
// @ts-expect-error A getter must return a reading or a failure.
defineHealthDevice({ ...baseDriver, getPpg: async () => new Int32Array(1) });
// @ts-expect-error Stream items must also be readings or failures.
defineHealthDevice({ ...baseDriver, streams: { ppg: async function* () { yield 42; } } });

// @ts-expect-error Commands must be callable functions, including in directly registered object trees.
createHealthApi({bad:{id:'bad',transport:'test',setup:()=>healthReady({}),commands:{inspect:123}}});
