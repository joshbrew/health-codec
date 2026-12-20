import {createHealthApi} from 'health-codec/api';
import {brainAliveDevice,createBrainAliveDecoder,type NotificationConnection} from 'health-codec/local/brainalive';
import {aavaaV3Device,createAavaaV3Decoder} from 'health-codec/local/aavaa';
declare const connection:NotificationConnection&{readFirmware():Promise<{version:string}>;stop():Promise<{writeCompleted:true}>};
const brain=createHealthApi({brain:brainAliveDevice({async connect(input:{deviceId:string},callbacks,signal){void input.deviceId;void callbacks;void signal;return connection;}})}).device('brain');
const result=await brain.getEeg();if(result.status==='ok'){const counts:Int32Array=result.data.eeg.counts;const raw:Uint8Array=result.raw.raw;void counts;void raw;}
const firmware:Promise<{version:string}>=brain.api.connection().readFirmware();void firmware;
// @ts-expect-error Concrete host setup is preserved.
brain.setup({deviceAddress:123});
const board=createHealthApi({board:aavaaV3Device('emg',{floatByteOrder:'little',tickByteOrder:'little',async connect(input:{address:string},callbacks){void input;void callbacks;return connection;}})}).device('board');
const emg=await board.getEmg();if(emg.status==='ok'){const values:Float32Array=emg.data.emg.values;const ticks:Uint32Array|undefined=emg.raw.batch?.ticks;void values;void ticks;}
const trailing:number|undefined=board.api.lastStopResult?.decoder?.pendingBytes;
const stopped:true|undefined=board.api.lastStopResult?.native.writeCompleted;void trailing;void stopped;
// @ts-expect-error The host must explicitly pin float and uint32 wire byte orders.
createAavaaV3Decoder({});
// @ts-expect-error AAVAA signal-role mapping cannot invent oxygen saturation.
aavaaV3Device('oxygenSaturation',{floatByteOrder:'little',tickByteOrder:'little',async connect(){return connection;}});
const parsed=createBrainAliveDecoder().decode(new Uint8Array(220));if(parsed.kind==='configuration'){const ref:number=parsed.referenceRaw;void ref;}
