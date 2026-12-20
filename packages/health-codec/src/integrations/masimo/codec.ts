import { MasimoError, type MasimoAscii1Options, type MasimoAscii1Packet, type MasimoValue, type MasimoDiagnostics } from './types.js';

const required=['SN','SPO2','BPM','PI','SPCO','SPMET','DESAT','PIDELTA','PVI','ALARM','EXC'] as const;
export function masimoOptions(input: MasimoAscii1Options) {
  if(!input||input.profile!=='radical7-service-4649a'||!['crlf','lf'].includes(input.lineEnding))throw new MasimoError('input');
  const maxLineBytes=input.maxLineBytes??512;
  if(!Number.isSafeInteger(maxLineBytes)||maxLineBytes<128||maxLineBytes>4096)throw new MasimoError('input');
  return {profile:input.profile,lineEnding:input.lineEnding,maxLineBytes};
}
function value<U extends '%'|'beats/min'>(raw:string,unit:U):MasimoValue<U> {
  const native=unit==='%'?(raw.endsWith('%')?raw.slice(0,-1):''):raw;
  if(!/^(?:\d+(?:\.\d+)?|-+(?:\.-+)?)$/.test(native))throw new MasimoError('format');
  const number=native.includes('-')?null:Number(native);
  if(number!==null&&!Number.isFinite(number))throw new MasimoError('format');
  return {value:number,unit,raw,validity:'not-interpreted'};
}
/** Parse one selected service ASCII1 body. Strict ASCII; caller supplies framing separately.
 * Preserves unknown fields and masks. Does not decode proprietary alarm bits or manufacture UTC/PPG.
 */
export function decodeMasimoAscii1(body:Uint8Array,options:MasimoAscii1Options):MasimoAscii1Packet {
  const o=masimoOptions(options);
  if(!(body instanceof Uint8Array)||!(body.buffer instanceof ArrayBuffer)||!body.length||body.length>o.maxLineBytes)throw new MasimoError('capacity');
  for(const c of body)if(c<32||c>126)throw new MasimoError('format');
  const text=new TextDecoder('ascii').decode(body);
  const head=/^(\d{2})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2}) (.+)$/.exec(text);
  if(!head)throw new MasimoError('format');
  const [month,day,yearOfCentury,hour,minute,second]=head.slice(1,7).map(Number);
  const monthDays=[31,yearOfCentury%4===0?29:28,31,30,31,30,31,31,30,31,30,31];
  if(month<1||month>12||day<1||day>monthDays[month-1]||hour>23||minute>59||second>59)throw new MasimoError('format');
  const fields:Record<string,string>=Object.create(null);
  for(const token of head[7].split(' ')) {
    const pair=/^([A-Z][A-Z0-9_]{0,31})=([!-<>-~]{1,64})$/.exec(token);
    if(!pair||Object.hasOwn(fields,pair[1]))throw new MasimoError('format');
    fields[pair[1]]=pair[2];
  }
  if(required.some(key=>!Object.hasOwn(fields,key))||!/^\d{1,32}$/.test(fields.SN))throw new MasimoError('format');
  return {
    profile:o.profile,raw:Uint8Array.from(body),text,
    calendar:{date:text.slice(0,8),time:text.slice(9,17),month,day,yearOfCentury,hour,minute,second,clock:'device-local-unresolved-century'},
    serialNumber:fields.SN,
    oxygenSaturation:value(fields.SPO2,'%'),pulseRate:value(fields.BPM,'beats/min'),perfusionIndex:value(fields.PI,'%'),
    carboxyhemoglobin:value(fields.SPCO,'%'),methemoglobin:value(fields.SPMET,'%'),
    native:{desat:fields.DESAT,piDelta:fields.PIDELTA,pvi:fields.PVI,alarm:fields.ALARM,exception:fields.EXC},
    fields:Object.freeze(fields),integrity:'ascii-record-only',
  };
}
/** Fixed bounded record buffer. Stops exactly after a consumer returns false; retains no following records. */
export function createMasimoAscii1Decoder(input:MasimoAscii1Options) {
  const options=masimoOptions(input),buffer=new Uint8Array(options.maxLineBytes+1);
  let length=0,receivedBytes=0,acceptedPackets=0,feeding=false,terminal:MasimoError|undefined;
  const stats=():MasimoDiagnostics=>({receivedBytes,acceptedPackets,pendingBytes:length,failed:!!terminal});
  return Object.freeze({stats,feed(bytes:Uint8Array,emit:(packet:MasimoAscii1Packet)=>boolean|void):number {
    if(terminal)throw terminal;
    if(feeding)throw new MasimoError('busy');
    if(!(bytes instanceof Uint8Array)||!(bytes.buffer instanceof ArrayBuffer)||typeof emit!=='function')throw new MasimoError('input');
    feeding=true;
    let used=0;
    try {
      for(const byte of bytes) {
        used++;receivedBytes++;
        if(byte===10) {
          const cr=options.lineEnding==='crlf';
          if(cr&&(!length||buffer[length-1]!==13))throw new MasimoError('format');
          const size=length-(cr?1:0);
          if(!size||size>options.maxLineBytes)throw new MasimoError('format');
          const packet=decodeMasimoAscii1(buffer.subarray(0,size),options);
          length=0;acceptedPackets++;
          if(emit(packet)===false)break;
        } else {
          if(byte===13) {
            if(options.lineEnding!=='crlf'||length===0||buffer[length-1]===13)throw new MasimoError('format');
          } else if(byte<32||byte>126||(length&&buffer[length-1]===13))throw new MasimoError('format');
          if(length>=options.maxLineBytes+(byte===13?1:0))throw new MasimoError('capacity');
          buffer[length++]=byte;
        }
      }
      return used;
    } catch(e) {
      terminal=e instanceof MasimoError?e:new MasimoError('transport');throw terminal;
    } finally {feeding=false;}
  }});
}
