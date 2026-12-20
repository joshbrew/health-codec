import {openEdf,type BinaryFileSource} from 'health-codec/files/edf';
import {readXdf} from 'health-codec/files/xdf';
import {readAppleHealthXml,readGpx} from 'health-codec/files/health-xml';
import {readRecordingInWorker} from 'health-codec/files/recording-worker';
declare const source:BinaryFileSource;
const file=await openEdf(source);for await(const record of file.records()){const counts:Int16Array|Int32Array=record.signals[0].digital;void counts;}
for await(const event of readXdf(source))if(event.kind==='samples'){
  if(event.format==='int64'){const exact:BigInt64Array=event.values;void exact;
    // @ts-expect-error int64 samples are never lossy number arrays
    const lossy:Float64Array=event.values;void lossy;
  }else if(event.format==='string'){const strings:readonly string[]=event.values;void strings;}
}
for await(const event of readAppleHealthXml('<HealthData/>'))if(event.kind==='record'){const offsetDate:string=event.attributes.startDate;void offsetDate;}
for await(const event of readGpx(new Blob()))if(event.kind==='point'){const coordinate:number|undefined=event.point.latitude;void coordinate;}
void readRecordingInWorker(new Blob(),{format:'xdf',onBatch:events=>{for(const e of events)if(e.kind==='samples'&&e.format==='int64'){const v:bigint=e.values[0];void v;}}});
// @ts-expect-error no guessed universal file format
void readRecordingInWorker(new Blob(),{format:'unknown',onBatch:()=>{}});
// @ts-expect-error EDF does not have an XML DTD setting
void openEdf(source,{allowInternalDoctype:true});
