import {HealthImportError, importInteger, utf8Length, type ImportErrorCode} from './binary.js';
import type {EdfHeader, EdfRecord, EdfOptions} from './edf.js';
import type {XdfEvent, XdfOptions} from './xdf.js';
import type {AppleHealthXmlEvent, FitnessXmlEvent, HealthXmlOptions} from './health-xml.js';
import type {FitWorkerLike, FitWorkerPort} from './fit-worker.js';
import type {AvroEvent, AvroReadOptions} from './avro.js';
import type {EmpaticaCsvOptions, EmbracePlusBlock, E4Batch, E4Kind, EmpaticaBiomarkerRow, EmpaticaBiomarkerKind, EmpaticaReportRow, EmpaticaReportKind} from './empatica.js';
export interface HealthFileEvents {edf:EdfHeader|EdfRecord; xdf:XdfEvent; 'apple-health':AppleHealthXmlEvent; gpx:FitnessXmlEvent; tcx:FitnessXmlEvent; avro:AvroEvent; embraceplus:EmbracePlusBlock; 'empatica-e4':E4Batch; 'empatica-biomarker':EmpaticaBiomarkerRow; 'empatica-report':EmpaticaReportRow}
export interface HealthFileOptions {edf:EdfOptions; xdf:XdfOptions; 'apple-health':HealthXmlOptions; gpx:HealthXmlOptions; tcx:HealthXmlOptions; avro:AvroReadOptions; embraceplus:AvroReadOptions; 'empatica-e4':EmpaticaCsvOptions&{readonly kind:E4Kind}; 'empatica-biomarker':EmpaticaCsvOptions&{readonly kind:EmpaticaBiomarkerKind}; 'empatica-report':EmpaticaCsvOptions&{readonly kind:EmpaticaReportKind}}
export type HealthFileFormat = keyof HealthFileEvents;
export type RecordingInput = Uint8Array | Blob | string;
/** Direct iterator is also useful inside a caller-owned worker. EDF input auto-detects16-bit EDF or24-bit BDF. */
export async function* readHealthFile<F extends HealthFileFormat>(input: RecordingInput, format: F, options: HealthFileOptions[F] = {} as HealthFileOptions[F]): AsyncGenerator<HealthFileEvents[F]> {
  yield* selectReader(input, format, options) as AsyncIterable<HealthFileEvents[F]>;
}

const formats = new Set<HealthFileFormat>(['edf', 'xdf', 'apple-health', 'gpx', 'tcx', 'avro', 'embraceplus', 'empatica-e4', 'empatica-biomarker', 'empatica-report']);
async function* selectReader(input: RecordingInput, format: HealthFileFormat, options: HealthFileOptions[HealthFileFormat], worker = false): AsyncGenerator<HealthFileEvents[HealthFileFormat]> {
  switch (format) {
    case 'edf': {
      if (typeof input === 'string') throw new HealthImportError('input');
      const { openEdf } = await import('./edf.js');
      const file = await openEdf(input, options as EdfOptions);
      yield file.header;
      yield* file.records();
      return;
    }
    case 'xdf': {
      if (typeof input === 'string') throw new HealthImportError('input');
      const { readXdf } = await import('./xdf.js');
      yield* readXdf(input, options as XdfOptions);
      return;
    }
    case 'avro': {
      if (typeof input === 'string') throw new HealthImportError('input');
      const { readAvro } = await import('./avro.js');
      yield* readAvro(input, options as AvroReadOptions);
      return;
    }
    case 'apple-health':
    case 'gpx':
    case 'tcx': {
      const { readAppleHealthXml, readGpx, readTcx } = await import('./health-xml.js');
      const read = { 'apple-health': readAppleHealthXml, gpx: readGpx, tcx: readTcx }[format];
      yield* read(input, options as HealthXmlOptions);
      return;
    }
    case 'embraceplus':
    case 'empatica-e4':
    case 'empatica-biomarker':
    case 'empatica-report':
      yield* readEmpatica(input, format, options, worker);
      return;
    default:
      throw new HealthImportError('input');
  }
}

async function* readEmpatica(input: RecordingInput, format: 'embraceplus' | 'empatica-e4' | 'empatica-biomarker' | 'empatica-report', options: HealthFileOptions[HealthFileFormat], worker: boolean) {
  const readers = await import('./empatica.js');
  try {
    yield* empaticaEvents(readers, input, format, options);
  } catch (error) {
    if (worker && error instanceof readers.EmpaticaError) {
      const { code } = error;
      if (code === 'input' || code === 'format' || code === 'capacity' || code === 'aborted') throw new HealthImportError(code);
    }
    throw error;
  }
}

function empaticaEvents(readers: typeof import('./empatica.js'), input: RecordingInput, format: 'embraceplus' | 'empatica-e4' | 'empatica-biomarker' | 'empatica-report', options: HealthFileOptions[HealthFileFormat]) {
  if (format === 'embraceplus') {
    if (typeof input === 'string') throw new HealthImportError('input');
    return readers.readEmbracePlus(input, options as AvroReadOptions);
  }
  const csv = input instanceof Blob ? input.stream() : input;
  if (format === 'empatica-e4') {
    const config = options as HealthFileOptions['empatica-e4'];
    return readers.readEmpaticaE4(csv, config.kind, config);
  } else if (format === 'empatica-biomarker') {
    const config = options as HealthFileOptions['empatica-biomarker'];
    return readers.readEmpaticaBiomarker(csv, config.kind, config);
  } else {
    const config = options as HealthFileOptions['empatica-report'];
    return readers.readEmpaticaReport(csv, config.kind, config);
  }
}
export interface RecordingWorkerOptions<F extends HealthFileFormat> {
  readonly format:F; readonly options?:Omit<HealthFileOptions[F],'signal'|'decompress'>;
  /** At most one unacknowledged batch. Resolving this callback grants the next batch. */
  readonly onBatch:(events:readonly HealthFileEvents[F][])=>void|Promise<void>;
  readonly batchSize?:number; readonly timeoutMs?:number; readonly signal?:AbortSignal;
  readonly workerFactory?:()=>FitWorkerLike;
}
/** One worker per explicit import. Blob input stays range-read inside the worker; byte input is snapshotted and transferred. Abort/deadline terminates stalled parsing or consumers. */
export function readRecordingInWorker<F extends HealthFileFormat>(input:RecordingInput,options:RecordingWorkerOptions<F>):Promise<void>{
  let batchSize:number,timeoutMs:number;
  try{
    batchSize=importInteger(options.batchSize??16,1,256);timeoutMs=importInteger(options.timeoutMs??30000,1,300000);
    if(!formats.has(options.format)||typeof options.onBatch!=='function'||options.signal?.aborted)throw new HealthImportError(options.signal?.aborted?'aborted':'input');
    const bytes=typeof input==='string'?utf8Length(input):input instanceof Uint8Array?input.byteLength:typeof Blob!=='undefined'&&input instanceof Blob?input.size:NaN;
    const limits=options.options as {maxFileBytes?:number;maxBytes?:number}|undefined,max=limits?.maxFileBytes??limits?.maxBytes??8*1024**3;
    if(!Number.isSafeInteger(bytes)||bytes>max||input instanceof Uint8Array&&typeof SharedArrayBuffer!=='undefined'&&input.buffer instanceof SharedArrayBuffer)throw new HealthImportError('capacity');
  }catch(error){return Promise.reject(error);}
  return new Promise((resolve,reject)=>{
    let worker:FitWorkerLike;try{worker=options.workerFactory?.()??new Worker(new URL('../workers/recording-browser.js',import.meta.url),{type:'module'});}catch{reject(new HealthImportError('worker'));return;}
    let closed=false,consuming=false,sequence=0,timer:ReturnType<typeof setTimeout>;
    const close=(error?:unknown)=>{if(closed)return;closed=true;clearTimeout(timer);options.signal?.removeEventListener('abort',abort);worker.removeEventListener('message',message);worker.removeEventListener('error',failed);worker.removeEventListener('messageerror',failed);worker.terminate();if(error)reject(error);else resolve();};
    const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>close(new HealthImportError('deadline')),timeoutMs);};
    const abort=()=>close(new HealthImportError('aborted')),failed=()=>close(new HealthImportError('worker'));
    const message:EventListener=event=>{const data=(event as MessageEvent).data;if(closed)return;
      if(data?.type==='error'){const codes:ImportErrorCode[]=['input','format','capacity','truncated','unsupported','aborted','deadline','worker'];close(new HealthImportError(codes.includes(data.code)?data.code:'worker',Number.isSafeInteger(data.offset)&&data.offset>=0?data.offset:0));return;}
      if(data?.type==='done'&&!consuming){close();return;}
      if(data?.type!=='batch'||consuming||data.sequence!==sequence||!Array.isArray(data.events)||!data.events.length||data.events.length>batchSize){failed();return;}
      consuming=true;arm();Promise.resolve().then(()=>{if(!closed)return options.onBatch(data.events);}).then(()=>{if(closed)return;consuming=false;sequence++;arm();try{worker.postMessage({type:'ack',sequence:data.sequence});}catch{failed();}},()=>close(new HealthImportError('worker')));
    };
    worker.addEventListener('message',message);worker.addEventListener('error',failed);worker.addEventListener('messageerror',failed);options.signal?.addEventListener('abort',abort,{once:true});
    if(options.signal?.aborted){abort();return;}arm();
    try{const owned=input instanceof Uint8Array?new Uint8Array(input):input;worker.postMessage({type:'start',input:owned,format:options.format,options:options.options??{},batchSize},owned instanceof Uint8Array?[owned.buffer]:[]);}catch{failed();}
  });
}
/** Shared browser/Node worker runtime. Batches stop at16 events by default or a4MiB approximate output target; a single bounded record can exceed that target. */
export function startRecordingWorker(port:FitWorkerPort):void {
  let started=false,closed=false,awaiting=false,pumping=false,sequence=0,batchSize=16,iterator:AsyncIterator<HealthFileEvents[HealthFileFormat]>|undefined;
  const fail=(error:unknown)=>{if(closed)return;closed=true;void Promise.resolve(iterator?.return?.()).catch(()=>{});port.postMessage({type:'error',code:error instanceof HealthImportError?error.code:'format',offset:error instanceof HealthImportError?error.offset:0});};
  const pump=async()=>{if(pumping||closed)return;pumping=true;try{
    const events:HealthFileEvents[HealthFileFormat][]=[],buffers=new Set<ArrayBuffer>();let bytes=0;
    const visit=(value:unknown):void=>{if(ArrayBuffer.isView(value)){const buffer=value.buffer as ArrayBuffer;if(!buffers.has(buffer)){buffers.add(buffer);bytes+=buffer.byteLength;}}else if(typeof value==='string')bytes+=value.length*2;else if(typeof value==='number'||typeof value==='bigint')bytes+=8;else if(value instanceof Map){for(const [k,v]of value){visit(k);visit(v);}}else if(value&&typeof value==='object')for(const [k,v]of Object.entries(value)){/* EmbracePlus repeats a small shared header; keep its buffers owned by the iterator. */if(k!=='header')visit(v);}};
    while(events.length<batchSize&&bytes<4*1024**2){const next=await iterator!.next();if(closed)return;if(next.done)break;visit(next.value);events.push(next.value);}
    if(!events.length){closed=true;port.postMessage({type:'done'});return;}
    awaiting=true;port.postMessage({type:'batch',sequence,events},[...buffers]);
  }catch(error){fail(error);}finally{pumping=false;}};
  port.onMessage(data=>{
    if(closed)return;
    if(data?.type==='ack'&&awaiting&&data.sequence===sequence){awaiting=false;sequence++;void Promise.resolve().then(pump);return;}
    if(data?.type!=='start'||started){fail(new HealthImportError('input'));return;}
    started=true;try{batchSize=importInteger(data.batchSize,1,256);iterator=selectReader(data.input,data.format,data.options??{},true);void pump();}catch(error){fail(error);}
  });
}
