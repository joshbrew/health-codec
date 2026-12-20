import {readCsv, readCsvStream, CsvImportError, type CsvReadOptions, type CsvEvent} from '../../files/csv.js';
import {fileBytes, type BinaryFileSource} from '../../files/binary.js';
import {EmpaticaError, empaticaBiomarkers, type EmpaticaCsvInput, type E4Kind, type E4Batch, type E4Header, type EmpaticaBiomarkerKind, type EmpaticaBiomarkerRow} from './models.js';
export interface EmpaticaCsvOptions extends Pick<CsvReadOptions, 'maxBytes'|'maxRows'|'maxChunkBytes'|'maxCellChars'|'maxRowChars'|'maxColumns'|'signal'> {readonly batchSize?: number;}
const limit = (n: number, min: number, max: number) => {if (!Number.isSafeInteger(n) || n < min || n > max) throw new EmpaticaError('input'); return n;};
const numeric = (s: string | undefined, line: number) => {if (s === undefined || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s.trim())) throw new EmpaticaError('format', line); const n = Number(s); if (!Number.isFinite(n)) throw new EmpaticaError('format', line); return n;};
async function* rows(input: EmpaticaCsvInput, options: CsvReadOptions) {
  try {
    if(typeof input==='string'||input instanceof Uint8Array){yield* readCsv(input,options);return;}
    if(typeof Blob!=='undefined'&&input instanceof Blob){yield* readCsvStream(input.stream(),options);return;}
    if(input&&typeof (input as BinaryFileSource).read==='function'){
      const source=input as BinaryFileSource,size=source.size;if(!Number.isSafeInteger(size)||size<0)throw new EmpaticaError('input');
      if(size>(options.maxBytes??16*1024**2))throw new EmpaticaError('capacity');
      const chunks=async function*(){for(let offset=0;offset<size;offset+=65536){if(options.signal?.aborted)throw new EmpaticaError('aborted');yield await fileBytes(source,offset,Math.min(65536,size-offset),options.signal);}};
      yield* readCsvStream(chunks(),options);return;
    }
    yield* readCsvStream(input as AsyncIterable<Uint8Array>,options);
  }
  catch (e) {if (e instanceof CsvImportError) throw new EmpaticaError(['input','format','capacity','aborted'].includes(e.code) ? e.code as 'input'|'format'|'capacity'|'aborted' : 'source', e.line); if(e instanceof EmpaticaError)throw e;throw new EmpaticaError('source');}
}
/** Stream one extracted E4 CSV, not a ZIP. Header timestamps/rates must agree across all ACC axes. EOF is normal iterator completion.
 * Sample indices and decimal headers are retained. No resampling, zero filling, beat repair, artifact removal or BVP LED reconstruction. */
export async function* readEmpaticaE4<K extends E4Kind>(input: EmpaticaCsvInput, kind: K, options: EmpaticaCsvOptions = {}): AsyncGenerator<E4Batch<K>> {
  if (!['ACC','BVP','EDA','TEMP','HR','IBI'].includes(kind)) throw new EmpaticaError('input');
  const o = {...options}, batchSize = limit(o.batchSize ?? 256, 1, 4096), axes = kind === 'ACC' ? 3 : 1;
  let header: E4Header | undefined, start: number | undefined, first = 0, pending: (readonly string[])[] = [], headerRows: (readonly string[])[] = [], previousOffset = -Infinity;
  let samples: number[] = [], detections: {offsetSeconds: number; intervalSeconds: number}[] = [];
  const flush = (): E4Batch<K> => {
    const count = pending.length, rawRows = Object.freeze(pending); pending = [];
    let batch: unknown;
    if (kind === 'IBI') {batch = {type:'intervals',kind,header,firstDetectionIndex:first,detections:Object.freeze(detections),rawRows}; detections = [];}
    else {batch = {type:'samples',kind,header,firstSampleIndex:first,values:kind === 'ACC' ? new Int32Array(samples) : new Float64Array(samples),channels:kind === 'ACC' ? ['x','y','z'] : ['value'],unit:kind === 'ACC' ? 'ADC-count' : kind === 'BVP' ? 'vendor-BVP' : kind === 'EDA' ? 'uS' : kind === 'TEMP' ? 'degC' : 'bpm',rawRows}; samples = [];}
    first += count; return batch as E4Batch<K>;
  };
  for await (const event of rows(input, {...o,kind:'empatica-e4',header:false,columnPolicy:'preserve-ragged',maxColumns:o.maxColumns ?? 3})) {
    if (event.type !== 'row') continue; const cells = event.cells, line = event.lineStart;
    if (start === undefined) {
      if (kind === 'IBI') {if (cells.length !== 2 || cells[1].trim() !== 'IBI') throw new EmpaticaError('format', line);}
      else if (cells.length !== axes) throw new EmpaticaError('format', line);
      start = numeric(cells[0], line); if (start < 0) throw new EmpaticaError('format', line);
      if (kind !== 'IBI' && cells.some(s => numeric(s,line) !== start)) throw new EmpaticaError('format', line);
      headerRows.push(cells);
      if (kind === 'IBI') header = {kind,timestampStartSeconds:start,sampleRateHz:undefined,rawRows:Object.freeze(headerRows)} as E4Header;
      continue;
    }
    if (!header) {
      if (cells.length !== axes) throw new EmpaticaError('format', line); const rate = numeric(cells[0],line);
      if (rate <= 0 || rate > 1000000 || cells.some(s => numeric(s,line) !== rate)) throw new EmpaticaError('format', line);
      headerRows.push(cells); header = {kind,timestampStartSeconds:start,sampleRateHz:rate,rawRows:Object.freeze(headerRows)} as E4Header; continue;
    }
    if (kind === 'IBI') {
      if (cells.length !== 2) throw new EmpaticaError('format', line); const offsetSeconds = numeric(cells[0],line), intervalSeconds = numeric(cells[1],line);
      if (offsetSeconds < 0 || offsetSeconds < previousOffset || intervalSeconds <= 0) throw new EmpaticaError('format', line);
      previousOffset = offsetSeconds; detections.push({offsetSeconds,intervalSeconds});
    } else {
      if (cells.length !== axes) throw new EmpaticaError('format', line);
      for (const cell of cells) {const n = numeric(cell,line); if (kind === 'ACC' && (!Number.isInteger(n) || n < -2147483648 || n > 2147483647)) throw new EmpaticaError('format', line); samples.push(n);}
    }
    pending.push(cells); if (pending.length >= batchSize) yield flush();
  }
  if (!header) throw new EmpaticaError('format'); if (pending.length) yield flush();
}
/** Explicit E4-only projection: native ADC counts / 64 = g. Never applied to EmbracePlus IMU values. */
export function empaticaE4AccelerationG(batch: E4Batch<'ACC'>): Float64Array {
  if (batch.kind !== 'ACC' || batch.type !== 'samples' || !(batch.values instanceof Int32Array)) throw new EmpaticaError('input');
  return Float64Array.from(batch.values, n => n / 64);
}

/** Publicly documented aggregated-per-minute CSVs. Exact columns/cells survive beside the typed numeric projection.
 * Missing/blank cells remain null; unknown columns remain raw strings. Repeated column names are rejected rather than collapsed. */
export async function* readEmpaticaBiomarker<K extends EmpaticaBiomarkerKind>(input: EmpaticaCsvInput, kind: K, options: EmpaticaCsvOptions = {}): AsyncGenerator<EmpaticaBiomarkerRow<K>> {
  if (!Object.hasOwn(empaticaBiomarkers,kind)) throw new EmpaticaError('input');
  const o = {...options}; let columns: readonly string[] | undefined, indices = new Map<string,number>();
  for await (const event of rows(input,{...o,kind:'empatica-biomarker',header:true,columnPolicy:'strict'})) {
    if (event.type === 'header') {
      columns = event.columns; indices = new Map(columns.map((c,i) => [c,i]));
      if (indices.size !== columns.length || ['timestamp_unix','timestamp_iso','participant_full_id','missing_value_reason'].some(k => !indices.has(k)) || !Object.keys(empaticaBiomarkers[kind]).some(k => indices.has(k))) throw new EmpaticaError('format');
      continue;
    }
    if (!columns) throw new EmpaticaError('format',event.lineStart);
    const get = (key:string) => event.cells[indices.get(key)!], timestampUnixMs = numeric(get('timestamp_unix'),event.lineStart);
    if (!Number.isSafeInteger(timestampUnixMs) || timestampUnixMs < 0 || !get('timestamp_iso') || !get('participant_full_id')) throw new EmpaticaError('format',event.lineStart);
    const values: Record<string,number|string|null> = Object.create(null),spec=empaticaBiomarkers[kind] as Readonly<Record<string,string>>;
    for (const field of Object.keys(spec)) if (indices.has(field)) values[field] = get(field).trim() === '' ? null : spec[field]==='code'&&kind!=='sleep-detection'?get(field):numeric(get(field),event.lineStart);
    yield {kind,timestampUnixMs,timestampIso:get('timestamp_iso'),participantFullId:get('participant_full_id'),missingValueReason:get('missing_value_reason') || undefined,values,columns,rawCells:event.cells,line:event.lineStart} as EmpaticaBiomarkerRow<K>;
  }
}
/** Metadata, demographics and heterogeneous daily/weekly reports: positional cells only, with no guessed time/unit conversions. */
export function readEmpaticaTable(input: EmpaticaCsvInput, options: Omit<CsvReadOptions,'kind'> = {}): AsyncGenerator<CsvEvent> {
  return rows(input,{...options,kind:'empatica-table',header:options.header ?? true});
}
