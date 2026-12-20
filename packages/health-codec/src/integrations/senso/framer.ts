import {SensoError} from './error.js';
import {decodeOptions,limit,byteView} from './options.js';
import {decodeOwnedSensoMessage} from './reader.js';
import type {SensoDecoderOptions,SensoDecodeOptions,SensoDecoderStats,SensoFrame,SensoProtocol} from './types.js';
/** Newline-delimited TCP JSON. O(bytes),geometric retained buffer,owned frame bytes and no assumption about TCP/UTF8 boundaries.
 * Complete UDP packets use decodeSensoMessage directly. Errors latch until a new decoder is created;EOF requires a newline.
 */
export class SensoDecoder<P extends SensoProtocol=SensoProtocol>{
 readonly #options:SensoDecodeOptions<P>;readonly #max:number;readonly #chunk:number;readonly #perPush:number;
 #buffer:Uint8Array;#used=0;#bytes=0;#frames=0;#unknown=0;#empty=0;#finished=false;#error:SensoError|undefined;
 constructor(options:SensoDecoderOptions<P>){
  const o=decodeOptions(options,['maxChunkBytes','maxFramesPerPush']);
  this.#options={protocol:o.protocol as P,maxFrameBytes:o.maxFrameBytes,maxValues:o.maxValues,maxDepth:o.maxDepth};this.#max=o.maxFrameBytes;
  this.#chunk=limit(o.maxChunkBytes,1048576,16777216);this.#perPush=limit(o.maxFramesPerPush,256,16384);this.#buffer=new Uint8Array(Math.min(4096,this.#max));
 }
 #append(bytes:Uint8Array){
  const n=this.#used+bytes.length;if(n>this.#max)throw new SensoError('capacity');
  if(n>this.#buffer.length){const next=new Uint8Array(Math.min(this.#max,Math.max(n,this.#buffer.length*2)));next.set(this.#buffer.subarray(0,this.#used));this.#buffer=next;}
  this.#buffer.set(bytes,this.#used);this.#used=n;
 }
 push(bytes:Uint8Array):readonly SensoFrame<P>[]{
  if(this.#error)throw this.#error;if(this.#finished)throw new SensoError('closed');
  bytes=byteView(bytes);
  try{
   if(bytes.length>this.#chunk||this.#bytes>Number.MAX_SAFE_INTEGER-bytes.length)throw new SensoError('capacity');this.#bytes+=bytes.length;
   const out:SensoFrame<P>[]=[];let start=0;
   for(let i=0;i<bytes.length;i++)if(bytes[i]===10){
    this.#append(bytes.subarray(start,i));start=i+1;
    if(this.#buffer.subarray(0,this.#used).every(b=>b===13||b===32||b===9)){this.#empty++;this.#used=0;continue;}
    if(out.length>=this.#perPush)throw new SensoError('capacity');
    const frame=decodeOwnedSensoMessage(this.#buffer.slice(0,this.#used),this.#options);this.#used=0;this.#frames++;if(frame.kind==='unknown')this.#unknown++;out.push(frame);
   }
   this.#append(bytes.subarray(start));return Object.freeze(out);
  }catch(error){this.#error=error instanceof SensoError?error:new SensoError('format');throw this.#error;}
 }
 finish():void{
  if(this.#error)throw this.#error;if(this.#finished)return;this.#finished=true;if(this.#used){this.#error=new SensoError('truncated');throw this.#error;}
 }
 stats():SensoDecoderStats{return Object.freeze({bytes:this.#bytes,frames:this.#frames,unknownFrames:this.#unknown,emptyFrames:this.#empty,bufferedBytes:this.#used,finished:this.#finished,failed:this.#error!==undefined});}
}
