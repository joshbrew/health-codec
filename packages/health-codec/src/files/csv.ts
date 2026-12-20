
export type CsvImportErrorCode='input'|'format'|'capacity'|'aborted'|'deadline'|'worker';
/** Diagnostics contain only codes and positions, never food names, notes or source bytes. */
export class CsvImportError extends Error {
 readonly code:CsvImportErrorCode;readonly line:number;
 constructor(code:CsvImportErrorCode,line=0){super(`CSV import failed: ${code} (line ${line})`);this.name='CsvImportError';this.code=code;this.line=line;}
}
export interface CsvReadOptions {
 readonly kind:string;readonly delimiter?:','|';'|'\t';readonly header?:boolean;readonly columnPolicy?:'strict'|'preserve-ragged';readonly maxBytes?:number;readonly maxRows?:number;
 readonly maxChunkBytes?:number;readonly maxColumns?:number;readonly maxCellChars?:number;readonly maxRowChars?:number;readonly signal?:AbortSignal;
}
export type CsvEvent=
 |{readonly type:'header';readonly kind:string;readonly columns:readonly string[]}
 |{readonly type:'row';readonly kind:string;readonly rowIndex:number;readonly lineStart:number;readonly lineEnd:number;readonly cells:readonly string[]};
const integer=(v:number,min:number,max:number)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw new CsvImportError('input');return v;};
function settings(o:CsvReadOptions,stream=false){if(!o||typeof o.kind!=='string'||!/^[a-z][a-z0-9-]{0,63}$/.test(o.kind)||o.delimiter!==undefined&&![',',';','\t'].includes(o.delimiter)||o.header!==undefined&&typeof o.header!=='boolean'||o.columnPolicy!==undefined&&!['strict','preserve-ragged'].includes(o.columnPolicy))throw new CsvImportError('input');return {kind:o.kind,delimiter:o.delimiter??',',header:o.header!==false,columnPolicy:o.columnPolicy??'strict',maxBytes:integer(o.maxBytes??16*1024*1024,1,stream?8*1024**3:64*1024*1024),maxRows:integer(o.maxRows??1000000,1,stream?1000000000:2000000),maxChunkBytes:integer(o.maxChunkBytes??64*1024**2,1,64*1024**2),maxColumns:integer(o.maxColumns??512,1,4096),maxCellChars:integer(o.maxCellChars??65536,1,1048576),maxRowChars:integer(o.maxRowChars??524288,1,4194304),signal:o.signal};}
function byteLength(s:string){let bytes=0;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c<128)bytes++;else if(c<2048)bytes+=2;else if(c>=0xd800&&c<=0xdbff){const next=s.charCodeAt(++i);if(!(next>=0xdc00&&next<=0xdfff))throw new CsvImportError('format');bytes+=4;}else{if(c>=0xdc00&&c<=0xdfff)throw new CsvImportError('format');bytes+=3;}}return bytes;}
function snapshot(input:Uint8Array|string,max:number){if(typeof input==='string'){if(input.length>max||byteLength(input)>max)throw new CsvImportError('capacity');return input;}if(!(input instanceof Uint8Array)||typeof SharedArrayBuffer!=='undefined'&&input.buffer instanceof SharedArrayBuffer)throw new CsvImportError('input');if(input.byteLength>max)throw new CsvImportError('capacity');return new Uint8Array(input);}
function lexer(o:ReturnType<typeof settings>){let line=1,start=1,row=0,width:number|undefined,cell='',cells:string[]=[],mode:'start'|'plain'|'quoted'|'after'='start',pendingCR=false,quotedCR=false,first=true,touched=false,rowChars=0,ended=false;
 const append=(c:string)=>{cell+=c;if(cell.length>o.maxCellChars)throw new CsvImportError('capacity',line);};
 const field=()=>{if(cells.length>=o.maxColumns)throw new CsvImportError('capacity',line);cells.push(cell);cell='';mode='start';};
 function record():CsvEvent {field();const values=Object.freeze(cells);cells=[];touched=false;rowChars=0;if(width===undefined){width=values.length;if(o.header)return {type:'header',kind:o.kind,columns:values};}if(o.columnPolicy==='strict'&&values.length!==width)throw new CsvImportError('format',start);if(row>=o.maxRows)throw new CsvImportError('capacity',start);return {type:'row',kind:o.kind,rowIndex:row++,lineStart:start,lineEnd:line,cells:values};}
 function* write(text:string):Generator<CsvEvent>{if(ended)throw new CsvImportError('input');for(let i=0;i<text.length;i++){if(o.signal?.aborted)throw new CsvImportError('aborted',line);const c=text[i];if(first){first=false;if(c==='\uFEFF')continue;}if(c==='\0')throw new CsvImportError('format',line);if(pendingCR){pendingCR=false;if(c==='\n'){start=line;continue;}}if(++rowChars>o.maxRowChars)throw new CsvImportError('capacity',line);touched=true;
   if(mode==='quoted'){if(c==='"'){mode='after';quotedCR=false;}else{append(c);if(c==='\r'){line++;quotedCR=true;}else{if(c==='\n'&&!quotedCR)line++;quotedCR=false;}}continue;}
   if(mode==='after'&&c==='"'){append('"');mode='quoted';continue;}
   if(c===o.delimiter){field();continue;}
   if(c==='\r'||c==='\n'){yield record();line++;start=line;if(c==='\r')pendingCR=true;continue;}
   if(mode==='after'||c==='"'&&mode!=='start')throw new CsvImportError('format',line);
   if(c==='"')mode='quoted';else{append(c);mode='plain';}
  }}
 function* finish():Generator<CsvEvent>{if(ended)throw new CsvImportError('input');ended=true;if(o.signal?.aborted)throw new CsvImportError('aborted',line);if(mode==='quoted')throw new CsvImportError('format',line);if(touched||cells.length||cell.length)yield record();if(width===undefined)throw new CsvImportError('format',line);}
 return {write,finish};
}
/** Lossless cells and positional headers: no column-name guessing, numeric coercion, timezone inference or duplicate removal. */
export function readCsv(input:Uint8Array|string,options:CsvReadOptions):Generator<CsvEvent>{const o=settings(options);if(o.signal?.aborted)throw new CsvImportError('aborted');const owned=snapshot(input,o.maxBytes);return (function*(){const l=lexer(o),decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});try{if(typeof owned==='string'){for(let i=0;i<owned.length;i+=32768)yield* l.write(owned.slice(i,i+32768));}else{for(let i=0;i<owned.length;i+=32768)yield* l.write(decoder.decode(owned.subarray(i,i+32768),{stream:true}));yield* l.write(decoder.decode());}yield* l.finish();}catch(e){throw e instanceof CsvImportError?e:new CsvImportError('format');}})();}
/** Incremental UTF-8, O(one chunk + one row) parser memory. Backpressure follows the consumer's next() calls. */
export async function* readCsvStream(input:AsyncIterable<Uint8Array>,options:CsvReadOptions):AsyncGenerator<CsvEvent>{const o=settings(options,true);if(o.signal?.aborted)throw new CsvImportError('aborted');const l=lexer(o),decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});let bytes=0;try{for await(const chunk of input){if(o.signal?.aborted)throw new CsvImportError('aborted');if(!(chunk instanceof Uint8Array)||typeof SharedArrayBuffer!=='undefined'&&chunk.buffer instanceof SharedArrayBuffer)throw new CsvImportError('input');bytes+=chunk.byteLength;if(bytes>o.maxBytes)throw new CsvImportError('capacity');if(chunk.byteLength>o.maxChunkBytes)throw new CsvImportError('capacity');const owned=new Uint8Array(chunk);for(let i=0;i<owned.length;i+=32768)yield* l.write(decoder.decode(owned.subarray(i,i+32768),{stream:true}));}yield* l.write(decoder.decode());yield* l.finish();}catch(e){throw e instanceof CsvImportError?e:new CsvImportError('format');}}
export function csvCells(header:Extract<CsvEvent,{type:'header'}>,row:Extract<CsvEvent,{type:'row'}>,name:string):readonly string[]{if(header.kind!==row.kind||typeof name!=='string')throw new CsvImportError('input');return header.columns.flatMap((h,i)=>h===name&&i<row.cells.length?[row.cells[i]]:[]);}
