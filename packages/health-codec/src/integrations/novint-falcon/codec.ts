import {snapshotNativeRecord} from '../../local/native-record.js';

/** Reviewed formatter revision,not a claim about the firmware running on a device. */
export const NOVINT_FALCON_PROFILE='libnifalcon-f7c727aa-novint-sdk' as const;
export type NovintFalconProfile=typeof NOVINT_FALCON_PROFILE;
export type NovintFalconTriple=readonly [number,number,number];
export type NovintFalconLedMask=0|2|4|6|8|10|12|14;
export class NovintFalconError extends Error{
 constructor(readonly code:'format'|'capacity'|'closed'){super(`Novint Falcon ${code}`);this.name='NovintFalconError';}
}
function fail(code:NovintFalconError['code']):never{throw new NovintFalconError(code);}
const typed=Object.getPrototypeOf(Uint8Array.prototype),lengthOf=Object.getOwnPropertyDescriptor(typed,'length')!.get!,bufferOf=Object.getOwnPropertyDescriptor(typed,'buffer')!.get!;
/** Owned span copy using intrinsic typed-array access;never invokes iterators,
 * species,constructor/length overrides or element accessors. Shared memory must
 * be snapshotted by its producer before crossing this packet boundary. */
function bytes(input:Uint8Array,max:number):Uint8Array{
 try{
  if(!(input instanceof Uint8Array))return fail('format');
  const length=lengthOf.call(input) as number,buffer=bufferOf.call(input);
  if(!(buffer instanceof ArrayBuffer))return fail('format');
  if(length>max)return fail('capacity');
  const copy=new Uint8Array(length);Uint8Array.prototype.set.call(copy,input);return copy;
 }catch(error){if(error instanceof NovintFalconError)throw error;return fail('format');}
}
function valid(raw:Uint8Array):boolean{
 if(raw.length!==16||raw[0]!==0x3c||raw[15]!==0x3e)return false;
 for(let i=1;i<=12;i++)if(raw[i]<0x41||raw[i]>0x50)return false;
 // Four grip bits + three homing bits. This is not a single printable nibble.
 return raw[13]>=0x41&&raw[13]<=0xc0;
}
export interface NovintFalconFrame{
 readonly profile:NovintFalconProfile;
 /** Three signed16-bit native encoder counts;no sign/axis inversion or meters inferred. */readonly encoders:NovintFalconTriple;
 /** Low four bits of the decoded response status byte. */readonly gripMask:number;
 /** Native3-bit reported homing status,not independent calibration acceptance. */readonly homingMask:number;
 readonly allEncodersReportedHomed:boolean;
 /** Four-button grip bit observations;no edge events or timestamps are synthesized. */readonly buttons:Readonly<{plus:boolean;forward:boolean;center:boolean;minus:boolean}>;
 readonly status:Readonly<{encodedByte:number;value:number}>;
 /** Wire byte14 has no established meaning;all values including NUL/delimiters retained. */readonly unknownByte14:number;
 /** Owned exact16-byte packet,including markers,status and uninterpreted byte14. */readonly raw:Uint8Array;
}
function decodeOwned(raw:Uint8Array):NovintFalconFrame{
 if(!valid(raw))return fail('format');
 const values:number[]=[];
 for(let axis=0;axis<3;axis++){
  const at=1+axis*4;
  const unsigned=(raw[at]-0x41)|((raw[at+1]-0x41)<<4)|((raw[at+2]-0x41)<<8)|((raw[at+3]-0x41)<<12);
  values.push(unsigned>=0x8000?unsigned-0x10000:unsigned);
 }
 const status=raw[13]-0x41,gripMask=status&15,homingMask=(status>>4)&7;
 return Object.freeze({profile:NOVINT_FALCON_PROFILE,encoders:Object.freeze(values) as unknown as NovintFalconTriple,gripMask,homingMask,allEncodersReportedHomed:homingMask===7,buttons:Object.freeze({plus:!!(gripMask&1),forward:!!(gripMask&2),center:!!(gripMask&4),minus:!!(gripMask&8)}),status:Object.freeze({encodedByte:raw[13],value:status}),unknownByte14:raw[14],raw});
}
/** Decode one exact post-FTDI16-byte firmware response. Strict A..P encoder
 * nibbles and known7-bit status layout;byte14 stays opaque. Implements the
 * pinned C++ formatter's signed counts,not its contradictory worked example.
 * No USB access,firmware probing,kinematics,force measurement or output dispatch. */
export function decodeNovintFalconFrame(input:Uint8Array):NovintFalconFrame{return decodeOwned(bytes(input,16));}
export interface NovintFalconCommand{
 /** Native signed16-bit command representation,not N/Nm or a model-approved force range. */readonly motorCommands:NovintFalconTriple;
 /** Raw implementation bits1..3. Header color labels conflict with protocol comments. */readonly ledMask?:NovintFalconLedMask;
 /** Pinned formatInput() uses bit0;protocol comments say bit4. No physical homing claim. */readonly homingMode?:boolean;
}
/** Pure packet encoding only. Never sends or loads anything. Zero commands are
 * representable but are not an acknowledged hardware stop. Future managed
 * output needs separate model/ownership/limits/stop acceptance. Byte14 is fixed
 * to the implementation's zero-reserved value rather than exposing unknown writes. */
export function encodeNovintFalconCommand(input:NovintFalconCommand):Uint8Array{
 const {value}=snapshotNativeRecord(input,{maxBytes:1024,maxValues:24,maxDepth:3,maxArray:3},fail);
 if(!value||typeof value!=='object'||Array.isArray(value))return fail('format');
 const v=value as Record<string,unknown>;
 if(Object.keys(v).some(k=>!['motorCommands','ledMask','homingMode'].includes(k))||!Array.isArray(v.motorCommands)||v.motorCommands.length!==3)return fail('format');
 const led=v.ledMask===undefined?0:v.ledMask,homing=v.homingMode===undefined?false:v.homingMode;
 if(typeof led!=='number'||!Number.isInteger(led)||led<0||led>14||(led&1)!==0||typeof homing!=='boolean')return fail('format');
 const out=new Uint8Array(16).fill(0x41);out[0]=0x3c;out[15]=0x3e;
 for(let i=0;i<3;i++){
  const n=v.motorCommands[i];if(typeof n!=='number'||!Number.isInteger(n)||n< -32768||n>32767)return fail('format');
  const bits=n&65535;for(let j=0;j<4;j++)out[1+i*4+j]=0x41+((bits>>>(j*4))&15);
 }
 out[13]=0x41+(led|(homing?1:0));return out;
}
export interface NovintFalconUsbPacket{
 readonly modemStatus:readonly [number,number];readonly payload:Uint8Array;readonly raw:Uint8Array;
}
/** Strip exactly one native libusb transfer's2 FTDI status bytes. This selected
 * upstream path issues at most64-byte reads. It is not a general arbitrary bulk
 * chunk stripper;FTD2XX/serial payloads have already removed this USB layer.
 * Status-only2-byte transfers yield an empty payload,not disconnect/sample data. */
export function decodeNovintFalconUsbPacket(input:Uint8Array):NovintFalconUsbPacket{
 const raw=bytes(input,64);if(raw.length<2)return fail('format');
 return Object.freeze({modemStatus:Object.freeze([raw[0],raw[1]]) as readonly [number,number],payload:raw.slice(2),raw});
}
export interface NovintFalconFrameDecoderOptions{
 /** Default65536,1..65536. A too-large chunk is rejected before parser state changes. */readonly maxChunkBytes?:number;
 /** Default256,1..4096. Overflow poisons the decoder until reset;no partial batch is returned. */readonly maxFramesPerPush?:number;
}
export interface NovintFalconFrameStats{
 readonly receivedBytes:number;readonly discardedBytes:number;readonly frames:number;readonly malformedFrames:number;
 readonly retainedBytes:number;readonly failed:boolean;readonly closed:boolean;
}
/** Bounded fragment/noise parser for post-FTDI payloads. Retains at most15 bytes
 * between calls;no timers,polling,callbacks or source acquisition. Consumers own
 * downstream backpressure. Preserves all valid frames instead of upstream's
 * last-packet-only state. Counters describe local parsing,not source clocks. */
export class NovintFalconFrameDecoder{
 #tail=new Uint8Array(16);#at=0;#received=0;#discarded=0;#frames=0;#malformed=0;#failed=false;#closed=false;
 readonly #maxChunk:number;readonly #maxFrames:number;
 constructor(options:NovintFalconFrameDecoderOptions={}){
  const {value}=snapshotNativeRecord(options,{maxBytes:1024,maxValues:8,maxDepth:2,maxArray:0},fail);
  if(!value||typeof value!=='object'||Array.isArray(value))fail('format');
  const o=value as Record<string,unknown>;
  if(Object.keys(o).some(k=>!['maxChunkBytes','maxFramesPerPush'].includes(k)))fail('format');
  const chunk=o.maxChunkBytes===undefined?65536:o.maxChunkBytes,frames=o.maxFramesPerPush===undefined?256:o.maxFramesPerPush;
  if(typeof chunk!=='number'||!Number.isInteger(chunk)||chunk<1||chunk>65536||typeof frames!=='number'||!Number.isInteger(frames)||frames<1||frames>4096)fail('capacity');
  this.#maxChunk=chunk;this.#maxFrames=frames;
 }
 push(input:Uint8Array):readonly NovintFalconFrame[]{
  if(this.#closed||this.#failed)return fail('closed');
  const data=bytes(input,this.#maxChunk),out:NovintFalconFrame[]=[];
  if(!Number.isSafeInteger(this.#received+data.length)){this.#failed=true;return fail('capacity');}
  this.#received+=data.length;
  for(const b of data){
   if(!this.#at&&b!==0x3c){this.#discarded++;continue;}
   this.#tail[this.#at++]=b;if(this.#at<16)continue;
   if(valid(this.#tail)){
    if(out.length>=this.#maxFrames||this.#frames===Number.MAX_SAFE_INTEGER){this.#failed=true;this.#at=0;return fail('capacity');}
    out.push(decodeOwned(this.#tail.slice()));this.#frames++;this.#at=0;
   }else{
    this.#malformed++;
    let next=1;while(next<16&&this.#tail[next]!==0x3c)next++;
    this.#discarded+=next;this.#tail.copyWithin(0,next);this.#at=16-next;
   }
  }
  return Object.freeze(out);
 }
 /** End of source. Returns an owned incomplete tail;never pads/invents a frame. */
 finish():Readonly<{tail:Uint8Array;stats:NovintFalconFrameStats}>{
  if(this.#closed||this.#failed)return fail('closed');
  this.#closed=true;const tail=this.#tail.slice(0,this.#at);this.#at=0;
  return Object.freeze({tail,stats:this.stats()});
 }
 stats():NovintFalconFrameStats{return Object.freeze({receivedBytes:this.#received,discardedBytes:this.#discarded,frames:this.#frames,malformedFrames:this.#malformed,retainedBytes:this.#at,failed:this.#failed,closed:this.#closed});}
 reset():void{this.#at=this.#received=this.#discarded=this.#frames=this.#malformed=0;this.#failed=this.#closed=false;this.#tail.fill(0);}
}
