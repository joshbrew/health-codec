import {createSource,type SourceIdentity} from '../../core/index.js';
import type {SignalBlock} from '../../processing/processor.js';
import {CortexError,cortexStreams,type CortexStream,type CortexColumn,type CortexDescriptor,type CortexSample,type CortexJson,type CortexHeadset} from './models.js';
export type CortexBatch<K extends CortexStream=CortexStream> = K extends CortexStream ? {
  readonly kind:K;readonly source:SourceIdentity;readonly sessionId:string;readonly sequence:number;
  /** Original subscription descriptor snapshot. Nested contact-quality columns are retained. */
  readonly descriptor:CortexDescriptor;
  /** Original parsed native sample objects and original text; no counter/interpolation/marker/null fields dropped. */
  readonly samples:readonly CortexSample<K>[];readonly frames:readonly string[];
  readonly receivedTimeMs:number;readonly sampleRateHz:number|undefined;
  readonly clock:'cortex-utc-seconds';readonly lossDetection:'native-counter-interpolation-and-quality-only';
}:never;
export function validateCortexColumns(columns:unknown,depth=0):asserts columns is readonly CortexColumn[]{
  if(depth>6||!Array.isArray(columns)||columns.length>512)throw new CortexError('format');const labels=new Set<string>();
  for(const column of columns){if(typeof column==='string'){if(!column||column.length>256||labels.has(column)||['__proto__','constructor','prototype'].includes(column))throw new CortexError('format');labels.add(column);}else validateCortexColumns(column,depth+1);}
}
export function validateCortexDescriptor(value:unknown,sessionId:string):asserts value is CortexDescriptor {
  const d=value as CortexDescriptor;if(!d||typeof d!=='object'||!cortexStreams.includes(d.streamName)||d.sid!==sessionId)throw new CortexError('identity');validateCortexColumns(d.cols);
}
/** A stream sample is validated against its returned layout, never fixed model column offsets. System events keep their native array contract. */
export function validateCortexSample(value:unknown,descriptor:CortexDescriptor):asserts value is CortexSample {
  const row=value as CortexSample;if(!row||typeof row!=='object'||row.sid!==descriptor.sid||typeof row.time!=='number'||!Number.isFinite(row.time))throw new CortexError('identity');
  const data=(row as Record<string,unknown>)[descriptor.streamName];if(!Array.isArray(data)||data.length>4096)throw new CortexError('format');if(descriptor.streamName==='sys')return;
  const visit=(cols:readonly CortexColumn[],values:readonly unknown[])=>{if(cols.length!==values.length)throw new CortexError('format');for(let i=0;i<cols.length;i++){const c=cols[i],v=values[i];if(Array.isArray(c)){if(!Array.isArray(v))throw new CortexError('format');visit(c,v);}else if(c==='MARKERS'){if(!Array.isArray(v)||v.some(m=>!m||typeof m!=='object'||Array.isArray(m)||typeof m.label!=='string'||!['number','string'].includes(typeof m.value)||m.isStop!==undefined&&typeof m.isStop!=='boolean'))throw new CortexError('format');}else{
      const kind=descriptor.streamName,label=c as string,numeric=typeof v==='number'&&Number.isFinite(v),allowed=kind==='met'?(label.endsWith('.isActive')?typeof v==='boolean':numeric||v===null):['com','fac'].includes(kind)?(['act','eyeAct','uAct','lAct'].includes(label)?typeof v==='string':numeric):numeric;if(!allowed)throw new CortexError('format');
    }}};visit(descriptor.cols,data);
}
/** Explicit label-to-value view beside the original sample. Nested column groups become nested views, not flattened/converted values. */
export function cortexSampleView<K extends CortexStream>(sample:CortexSample<K>,descriptor:CortexDescriptor):Readonly<Record<string,CortexJson>> {
  validateCortexSample(sample,descriptor);if(descriptor.streamName==='sys')throw new CortexError('unsupported');
  const values=(sample as Record<string,unknown>)[descriptor.streamName] as readonly CortexJson[],out:Record<string,CortexJson>=Object.create(null);
  const assign=(cols:readonly CortexColumn[],data:readonly CortexJson[],target:Record<string,CortexJson>)=>{for(let i=0;i<cols.length;i++){const label=cols[i];if(typeof label==='string')target[label]=data[i];else{const nested:Record<string,CortexJson>=Object.create(null);assign(label,data[i] as readonly CortexJson[],nested);target[`group:${i}`]=nested;}}};assign(descriptor.cols,values,out);return Object.freeze(out);
}
/** Only EEG/motion time-domain batches. Native channel list/rate must be known; quality/counters/markers stay in raw rather than becoming amplitudes. */
export function cortexBatchToSignalBlock<K extends 'eeg'|'mot'>(batch:CortexBatch<K>,options:{readonly channels:readonly string[];readonly unit:string;readonly allowInterpolated?:boolean;readonly timingToleranceMs?:number}):SignalBlock {
  if(!['eeg','mot'].includes(batch.kind)||!batch.samples.length||!batch.sampleRateHz||!Number.isFinite(batch.sampleRateHz)||batch.sampleRateHz<=0||!options.channels.length||new Set(options.channels).size!==options.channels.length||typeof options.unit!=='string'||!options.unit.trim())throw new CortexError('input');
  const tolerance=options.timingToleranceMs??1.01;if(!Number.isFinite(tolerance)||tolerance<0||tolerance>1000)throw new CortexError('input');
  const cols=batch.descriptor.cols,indexes=options.channels.map(name=>{const i=cols.indexOf(name);if(i<0||['COUNTER','COUNTER_MEMS','INTERPOLATED','INTERPOLATED_MEMS','RAW_CQ','MARKER_HARDWARE','MARKERS'].includes(name))throw new CortexError('input');return i;}),interpolation=cols.indexOf(batch.kind==='eeg'?'INTERPOLATED':'INTERPOLATED_MEMS');
  const first=batch.samples[0].time,channels=indexes.map((index,i)=>({key:options.channels[i],unit:options.unit,values:new Float64Array(batch.samples.length)}));
  for(let n=0;n<batch.samples.length;n++){const sample=batch.samples[n];validateCortexSample(sample,batch.descriptor);const data=(sample as Record<string,unknown>)[batch.kind] as readonly CortexJson[];
    if(Math.abs((sample.time-first)*1000-n*1000/batch.sampleRateHz)>tolerance)throw new CortexError('clock');if(!options.allowInterpolated&&interpolation>=0&&data[interpolation]!==0)throw new CortexError('clock');
    for(let c=0;c<indexes.length;c++){const v=data[indexes[c]];if(typeof v!=='number'||!Number.isFinite(v))throw new CortexError('format');channels[c].values[n]=v;}
  }
  return {source:createSource(batch.source),streamId:`cortex:${batch.kind}`,sequence:batch.sequence,sampleRateHz:batch.sampleRateHz,startTimeMs:first*1000,clockId:`cortex:${batch.sessionId}:utc`,channels};
}
export function cortexSampleRate(headset:CortexHeadset,kind:CortexStream):number|undefined {const n=kind==='eeg'?headset.settings.eegRate:kind==='mot'?headset.settings.memsRate:undefined;return typeof n==='number'&&Number.isFinite(n)&&n>0?n:undefined;}
