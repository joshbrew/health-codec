import {createHealthApi} from '../dist/api/index.js';
import {empaticaE4Device,empaticaBiomarkerDevice,empaticaRawDevice,readEmpaticaBiomarker,readEmpaticaReport,embracePlusSensors,type EmpaticaBiomarkerRow,type EmbracePlusBlock} from '../dist/files/empatica.js';
import {readRecordingInWorker} from '../dist/files/recording-worker.js';
import {createEmpaticaDataAccess,type EmpaticaObjectDriver} from '../dist/cloud/empatica.js';
declare const file:Blob,driver:EmpaticaObjectDriver,block:EmbracePlusBlock,row:EmpaticaBiomarkerRow;
const health=createHealthApi({e4:empaticaE4Device({BVP:()=>file,ACC:()=>file,IBI:()=>file}),clinical:empaticaBiomarkerDevice({heartRate:{kind:'pulse-rate',open:()=>file},sleep:{kind:'sleep-detection',open:()=>file}}),raw:empaticaRawDevice(['ppg','events'],()=>file)});
const e4=await health.start('e4',{}),ppg=await e4.getPpg();
if(ppg.status==='ok'){const values:Float64Array=ppg.data.ppg.values;const unit:'vendor-BVP'=ppg.data.ppg.unit;const rate:number=ppg.data.ppg.header.sampleRateHz;void [values,unit,rate];}
const acc=await e4.getAccelerometer();if(acc.status==='ok'){const values:Int32Array=acc.data.accelerometer.values;void values;}
const ibi=await e4.getHrv();if(ibi.status==='ok'){const seconds:number=ibi.data.hrv.detections[0].intervalSeconds;const rate:undefined=ibi.data.hrv.header.sampleRateHz;void [seconds,rate];}
const clinical=await health.start('clinical',{}),pulse=await clinical.getHeartRate();if(pulse.status==='ok'){const bpm:number|null|undefined=pulse.data.heartRate.values.pulse_rate_bpm;void bpm;
// @ts-expect-error A pulse-rate CSV is not a sleep CSV.
pulse.data.heartRate.values.sleep_detection_stage;
}
if(row.kind==='sleep-detection'){const stage:number|null|undefined=row.values.sleep_detection_stage;void stage;}
const bvp=embracePlusSensors(block,'bvp'),peak=embracePlusSensors(block,'systolicPeaks');const time:bigint=bvp[0].timestampStart;const nano:bigint=peak[0].peaksTimeNanos[0];void [time,nano];
for await(const report of readEmpaticaReport(file,'sleep-report')){const minutes:readonly string[]|undefined=report.fields.total_sleep_time_min;void minutes;
// @ts-expect-error The sleep report has its own documented field set.
report.fields.gait_speed_95th_centile_mps;
}
if(row.kind==='activity-classification'){const code:string|null|undefined=row.values.activity_class;void code;}
const client=createEmpaticaDataAccess({binding:{bucket:'synthetic-study',prefix:'v2/org/study/site/',ownerId:'owner',targetUserId:'user'},driver,authorize:async binding=>{const user:string=binding.targetUserId;void user;}});
for(const ref of (await client.list()).objects){for await(const sample of readEmpaticaBiomarker(client.file(ref),'pulse-rate')){const value:number|null|undefined=sample.values.pulse_rate_bpm;void value;}}
await readRecordingInWorker(file,{format:'embraceplus',onBatch:batch=>{const nanos:bigint|undefined=batch[0].records[0].rawData.systolicPeaks?.peaksTimeNanos[0];void nanos;}});
await readRecordingInWorker(file,{format:'empatica-biomarker',options:{kind:'pulse-rate'},onBatch:batch=>{if(batch[0].kind==='pulse-rate'){const n:number|null|undefined=batch[0].values.pulse_rate_bpm;void n;}}});
// @ts-expect-error No EEG getter was registered for an E4 export.
e4.getEeg();
// @ts-expect-error E4 raw import advertises only explicitly supplied files.
e4.getTemperature();
// @ts-expect-error Raw EmbracePlus does not invent an EEG recording.
empaticaRawDevice(['eeg'],()=>file);
// @ts-expect-error Named sensor helpers retain the actual raw field set.
embracePlusSensors(block,'eeg');
// @ts-expect-error Native microseconds cannot silently become a Number.
const rounded:number=bvp[0].timestampStart;
void rounded;
