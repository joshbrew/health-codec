import {createHealthApi} from '../dist/api/index.js';
import {neuroskyDevice,type ThinkGearPortOptions,type ThinkGearConnectorOptions,type ThinkGearSerialOptions,encodeThinkGearCommand} from '../dist/local/neurosky.js';
import {openSerialBytePort,type SerialPortLike} from '../dist/local/serial-port.js';
declare const serial:ThinkGearSerialOptions,connector:ThinkGearConnectorOptions,native:SerialPortLike;
const health=createHealthApi({wave:neuroskyDevice('serial',{eeg:'raw',events:'telemetry',heartRate:'heartRate'},serial),bridge:neuroskyDevice('connector',{eeg:'raw',events:'all'},connector)});
const wave=await health.start('wave',{}),reading=await wave.getEeg();
if(reading.status==='ok'){const values:Int16Array=reading.data.eeg.raw16;const row=reading.raw.packets[0].rows[0];if(row.kind==='rrInterval'){const milliseconds:number=row.value;void milliseconds;}void values;}
await wave.api.connection().configure({firmware:'1.7',page:'mode',mode:'raw57600'});
const bridge=health.device('bridge'),result=await bridge.api.connection().call('getSession',{sessionId:1});
const value:number|undefined=result.reply.native.data[0].rawEeg;void value;
const appNames=await bridge.api.connection().call('getApplications',{});const names:readonly string[]|null=appNames.reply.native.appNames;void names;
const sent=await bridge.api.connection().call('startRecording',{record:{rawEeg:true}});const acknowledged:false=sent.acknowledged;void acknowledged;
const port:ThinkGearPortOptions['openPort']=signal=>openSerialBytePort(native,{baudRate:57600,signal});void port;
// @ts-expect-error Only the connector exposes JSON recording/history native calls.
wave.api.connection().call('getUsers',{});
// @ts-expect-error Direct serial has no documented hardware blink field.
neuroskyDevice('serial',{events:'blink'},serial);
// @ts-expect-error The connector does not invent a serial RR-interval API.
neuroskyDevice('connector',{hrv:'rrInterval'},connector);
// @ts-expect-error Sample rate is host-declared numeric metadata.
const bad:ThinkGearSerialOptions={...serial,sampleRateHz:'512'};
// @ts-expect-error ThinkGear ASIC does not support the old TGEM 1.6 command pages.
encodeThinkGearCommand({family:'tgam',firmware:'1.6'},{firmware:'1.6',page:'test',enabled:true});
// @ts-expect-error Native user delete requires both name and ID.
bridge.api.connection().call('deleteUser',{userName:'Test'});
void bad;
