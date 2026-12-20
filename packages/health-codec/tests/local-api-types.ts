import {createHealthApi} from 'health-codec/api';
import {bangleDevice,heartRateDevice,serialDevice,callbackDevice} from 'health-codec/api/local';
import type {LocalCallbacks} from 'health-codec/api/local';
const health=createHealthApi({watch:bangleDevice(),strap:heartRateDevice(),raw:serialDevice(['ppg','accelerometer'])});
void health.device('watch').setup({targetUserId:'owner',connectionId:'watch-session'});
void health.device('strap').setup({targetUserId:'owner',connectionId:'strap-session'});
// @ts-expect-error A BLE setup does not accept a cloud login code.
void health.device('watch').setup({code:'login'});
void health.device('watch').getPpg().then(result=>{if(result.status==='ok'){
  const stream:'ppg'=result.data.ppg.stream;
  const key:'raw'|'filt'|'bpm'|'confidence'=result.data.ppg.channels[0].key;
  const values:Float64Array=result.data.ppg.channels[0].values;void stream;void key;void values;
}});
void health.device('watch').stream('pressure');
const nativeWatch=health.device('watch').api.connection();void nativeWatch.ping();void nativeWatch.start(['magnetometer']);
const discarded:number|undefined=health.device('watch').api.lastStopResult?.discardedSamples;void discarded;
// @ts-expect-error A strap connection has no Bangle companion ping command.
health.device('strap').api.connection().ping();
void health.device('strap').getHeartRate().then(result=>{if(result.status==='ok'){const rr:Float64Array=result.data.heartRate.rrIntervalsMs;const contact:'detected'|'not-detected'|'not-supported'=result.data.heartRate.sensorContact;void rr;void contact;}});
void health.device('raw').getPpg().then(result=>{if(result.status==='ok'){const diagnostics:number=result.data.ppg.processing.invalidSamples;void diagnostics;}});
// @ts-expect-error Serial native setup requires its actual port/worker/profile configuration.
void health.device('raw').setup({targetUserId:'owner',connectionId:'raw-session'});
interface Raw {red:Int32Array;clockId:string;}
const plugin=callbackDevice({id:'typed-callback',transport:'brainflow',connect:async(input:{boardId:number},_events:LocalCallbacks<Raw>,_signal:AbortSignal)=>({closed:false,boardId:input.boardId,close:async()=>{}}),retainedBytes:(value:Raw)=>value.red.buffer.byteLength,routes:{ppg:{select:(value:Raw)=>value}}});
const handle=createHealthApi({board:plugin}).device('board');void handle.setup({boardId:42});
// @ts-expect-error Custom setup retains its board-specific input type.
void handle.setup({deviceId:'bluetooth'});
void handle.getPpg().then(result=>{if(result.status==='ok'){const red:Int32Array=result.data.ppg.red;void red;}});
