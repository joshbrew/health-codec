import {NeonError,neonEyeStateFields,neonEyelidFields,neonMonocularFields,type NeonGaze,type NeonEyeEvent,type NeonImu,type NeonVector,type NeonQuaternion,type NeonRtpPacket,type NeonSenderReport,type NeonClockAnchor} from './models.js';
export function neonInteger(n:number,min:number,max:number){if(!Number.isSafeInteger(n)||n<min||n>max)throw new NeonError('input');return n;}
export function neonBytes(input:Uint8Array,max=1024*1024):Uint8Array<ArrayBuffer>{if(!(input instanceof Uint8Array)||typeof SharedArrayBuffer!=='undefined'&&input.buffer instanceof SharedArrayBuffer)throw new NeonError('input');if(input.byteLength>max)throw new NeonError('capacity');return new Uint8Array(input);}
export function decodeNeonGaze(input:Uint8Array):NeonGaze {
  const bytes=neonBytes(input,4096),len=bytes.length;if(![9,17,25,65,89,105].includes(len))throw new NeonError('unsupported');const d=new DataView(bytes.buffer),out:Record<string,unknown>={worn:bytes[8]===255,wornByte:bytes[8],byteLength:len};
  const x=d.getFloat32(0),y=d.getFloat32(4);if(len===17)return {...out,format:'dual-monocular',left:{x,y},right:{x:d.getFloat32(9),y:d.getFloat32(13)}} as NeonGaze;
  Object.assign(out,{x,y,format:len===9?'binocular':len===25?'binocular-dual-monocular':len===65?'eyestate':len===89?'eyestate-eyelid':'eyestate-eyelid-dual-monocular'});
  const fields=len===25?neonMonocularFields:len===9?[]:[...neonEyeStateFields,...(len>=89?neonEyelidFields:[]),...(len===105?neonMonocularFields:[])];fields.forEach((f,i)=>out[f]=d.getFloat32(9+4*i));return out as unknown as NeonGaze;
}
export function decodeNeonEyeEvent(input:Uint8Array):NeonEyeEvent {
  const b=neonBytes(input,65536);if(b.length<4)throw new NeonError('format');const d=new DataView(b.buffer),type=d.getInt32(0),length=type<2&&type>=0?60:type===2||type===3?12:type===4?20:type===5?4:undefined;
  if(length===undefined)return {kind:'unknown',event_type:type,raw:b};if(b.length!==length)throw new NeonError('format');if(type===5)return {kind:'keepalive',event_type:5};const out:Record<string,unknown>={kind:['saccade','fixation','saccade-onset','fixation-onset','blink'][type],event_type:type,start_time_ns:d.getBigInt64(4)};
  if(type<2||type===4)out.end_time_ns=d.getBigInt64(12);
  if(type<2)['start_gaze_x','start_gaze_y','end_gaze_x','end_gaze_y','mean_gaze_x','mean_gaze_y','amplitude_pixels','amplitude_angle_deg','mean_velocity','max_velocity'].forEach((key,i)=>out[key]=d.getFloat32(20+i*4));return out as unknown as NeonEyeEvent;
}
/** Small independent protobuf wire reader for the published ImuPacket descriptor. Unknown fields retained; groups unsupported explicitly. */
export function decodeNeonImu(input:Uint8Array):NeonImu {
  const b=neonBytes(input,65536);let fields=0;
  function message(bytes:Uint8Array,kind:'root'|'vector'|'quaternion'):Record<string,unknown>{let offset=0;const out:Record<string,unknown>={},unknown:Uint8Array[]=[];
    const take=(n:number)=>{if(n<0||offset+n>bytes.length)throw new NeonError('format');const p=offset;offset+=n;return p;};
    const varint=()=>{let u=0n;for(let i=0;i<10;i++){const v=bytes[take(1)];if(i===9&&v>1)throw new NeonError('format');u|=BigInt(v&127)<<BigInt(7*i);if(!(v&128))return u;}throw new NeonError('format');};
    while(offset<bytes.length){if(++fields>4096)throw new NeonError('capacity');const start=offset,tag=varint();if(tag>0xffffffffn||tag<8n)throw new NeonError('format');const id=Number(tag>>3n),wire=Number(tag&7n);let value:unknown,body:Uint8Array|undefined;
      if(wire===0)value=varint();else if(wire===1)value=bytes.subarray(take(8),offset);else if(wire===2){const n=varint();if(n>BigInt(bytes.length))throw new NeonError('format');const p=take(Number(n));body=bytes.subarray(p,offset);value=body;}else if(wire===5){const p=take(4);value=new DataView(bytes.buffer,bytes.byteOffset+p,4).getFloat32(0,true);}else throw new NeonError('unsupported');
      const known=kind==='root'&&id<=4||kind==='vector'&&id<=4||kind==='quaternion'&&id<=5;
      if(!known){unknown.push(bytes.slice(start,offset));continue;}
      if(kind==='root'){if(id===1){if(wire!==0)throw new NeonError('format');out.tsNs=value;}else{if(wire!==2)throw new NeonError('format');const key=['','', 'accelData','gyroData','rotVecData'][id],previous=out[key] as Record<string,unknown>|undefined,next=message(body!,id===4?'quaternion':'vector');/* proto3 merges repeated singular submessages, including preserved unknown fields. */out[key]={...previous,...next,unknownFields:[...(previous?.unknownFields as Uint8Array[]??[]),...(next.unknownFields as Uint8Array[])]};}}
      else {const key=(kind==='quaternion'?['','w','x','y','z','reserved']:['','x','y','z','reserved'])[id];if(wire!==(kind==='vector'&&id===4?0:5))throw new NeonError('format');out[key]=typeof value==='bigint'?Number(BigInt.asIntN(32,value)):value;}
    }
    out.unknownFields=unknown;return out;
  }
  return message(b,'root') as unknown as NeonImu;
}
export function decodeNeonRtp(input:Uint8Array):NeonRtpPacket {
  const b=neonBytes(input),d=new DataView(b.buffer);if(b.length<12||b[0]>>6!==2)throw new NeonError('format');let p=12+(b[0]&15)*4;if(p>b.length)throw new NeonError('format');const csrc=Array.from({length:b[0]&15},(_,i)=>d.getUint32(12+4*i));let extension:NeonRtpPacket['extension'];
  if(b[0]&16){if(p+4>b.length)throw new NeonError('format');const size=d.getUint16(p+2)*4;if(p+4+size>b.length)throw new NeonError('format');extension={profile:d.getUint16(p),bytes:b.subarray(p+4,p+4+size)};p+=4+size;}
  const pad=b[0]&32?b.at(-1)!:0;if(b[0]&32&&(!pad||pad>b.length-p))throw new NeonError('format');
  return {payloadType:b[1]&127,marker:!!(b[1]&128),sequence:d.getUint16(2),timestamp:d.getUint32(4),ssrc:d.getUint32(8),csrc,extension,payload:b.subarray(p,b.length-pad),raw:b};
}
/** Parse complete compound RTCP; sender report bodies retain all bytes, including receiver reports/extensions. */
export function decodeNeonRtcp(input:Uint8Array):readonly NeonSenderReport[]{const b=neonBytes(input),d=new DataView(b.buffer),reports:NeonSenderReport[]=[];let p=0;if(b.length<4)throw new NeonError('format');
  while(p<b.length){if(p+4>b.length||b[p]>>6!==2)throw new NeonError('format');const size=(d.getUint16(p+2)+1)*4;if(p+size>b.length)throw new NeonError('format');let content=size;
    if(b[p]&32){const pad=b[p+size-1];if(p+size!==b.length||!pad||pad>size-4)throw new NeonError('format');content-=pad;}
    if(b[p+1]===200){if(content<28+24*(b[p]&31))throw new NeonError('format');reports.push({ssrc:d.getUint32(p+4),ntpSeconds:d.getUint32(p+8),ntpFraction:d.getUint32(p+12),rtpTimestamp:d.getUint32(p+16),packetCount:d.getUint32(p+20),octetCount:d.getUint32(p+24),raw:b.slice(p,p+size)});}p+=size;
  }return reports;
}
/** Nearest signed32-bit RTP delta, exact rational NTP-to-nanosecond floor. Caller must supply an explicit NTP era and matching SSRC. */
export function neonUnixNanoseconds(packet:NeonRtpPacket,anchor:NeonClockAnchor,clockRate:number):bigint {
  neonInteger(clockRate,1,1000000000);neonInteger(anchor.ntpEra,0,100);if(packet.ssrc!==anchor.ssrc)throw new NeonError('ownership');
  for(const value of [packet.timestamp,packet.ssrc,anchor.rtpTimestamp,anchor.ntpSeconds,anchor.ntpFraction,anchor.ssrc])neonInteger(value,0,0xffffffff);
  const delta=(packet.timestamp-anchor.rtpTimestamp)|0,denominator=4294967296n*BigInt(clockRate),n=(BigInt(anchor.ntpFraction)*BigInt(clockRate)+BigInt(delta)*4294967296n)*1000000000n;let q=n/denominator;if(n<0n&&n%denominator)q--;
  return ((BigInt(anchor.ntpEra)*4294967296n+BigInt(anchor.ntpSeconds)-2208988800n)*1000000000n)+q;
}
