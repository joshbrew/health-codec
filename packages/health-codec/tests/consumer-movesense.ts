import {createHealthApi} from '../dist/api/index.js';
import {movesenseDevice,movesenseStreams,movesenseResources,movesenseResource,readMovesenseLog,decodeMovesenseHeatshrink,type MovesenseLogField,type MovesenseOptions,type MovesenseExpectedResponses} from '../dist/local/movesense.js';
declare const setup:Pick<MovesenseOptions,'source'|'expectedSerial'|'openLink'>;
const board=createHealthApi({sensor:movesenseDevice({ecg:movesenseStreams.ecg(125,{samples:16}),accelerometer:movesenseStreams.motion('accelerometer',104,{samples:8})},setup)}).device('sensor');
await board.start({});const reading=await board.getEcg();if(reading.status==='ok'){const counts:Int32Array=reading.data.ecg.Samples;const raw:Uint8Array=reading.raw.payload;void counts;void raw;}
const motion=await board.getAccelerometer();if(motion.status==='ok'){const x:number=motion.data.accelerometer.ArrayAcc[0].x;void x;}
const logs=await board.api.connection().get(movesenseResources.logEntries);const exact:bigint|undefined=logs.data.elements[0]?.Size;void exact;
const custom=await board.api.connection().get(movesenseResource('/Custom',{fields:[['word','u64'],['values',{array:'f32'}]]}));const word:bigint=custom.data.word;const samples:readonly number[]=custom.data.values;void word;void samples;
await board.api.connection().setUtcTime(1700000000000000n);
// @ts-expect-error Never round an exact native64-bit UTC word through number.
await board.api.connection().setUtcTime(1700000000000000);
// @ts-expect-error Logging state is explicit ready2 or logging3.
await board.api.connection().setLoggerState(99);
const mv=movesenseStreams.ecg(125,{samples:16,unit:'mV'});const native=await mv.decode(new Uint8Array(68));const physical:Float32Array=native.Samples;void physical;
type E=MovesenseExpectedResponses['GET /Mem/DataLogger/State'];declare const expected:E;const state:1|2|3=expected.data;void state;

const download=await board.api.connection().fetchLog(1,{expectedBytes:1024n});
for(const record of readMovesenseLog(download.bytes)){
  const exactBytes:Uint8Array=record.raw.payload;
  if(record.kind==='data'){
    const first:MovesenseLogField|undefined=record.data.fields[0];
    const path:string|undefined=first?.descriptor.path;
    const value:number|bigint|boolean|string|null|undefined=first?.value;
    void path;void value;
  }else{const descriptorId:number=record.data.id;void descriptorId;}
  void exactBytes;
}
decodeMovesenseHeatshrink(download.bytes,{windowBits:11,lookaheadBits:4,maxOutputBytes:16*1024**2});
// @ts-expect-error Firmware compression parameters and a decompressed size bound are mandatory.
decodeMovesenseHeatshrink(download.bytes,{});
// @ts-expect-error Do not silently use transport file Size64 as a numeric decompressed length.
decodeMovesenseHeatshrink(download.bytes,{windowBits:11,lookaheadBits:4,maxOutputBytes:1024n});
