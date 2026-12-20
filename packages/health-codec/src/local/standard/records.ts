import {Reader} from './values.js';
/** Report/count only. Sequence values are GLS sequence numbers or CGM session-relative minutes, selected by the service. No delete/calibration/therapy opcodes. */
export type RecordAccessQuery={readonly mode:'records'|'count'}&(
  {readonly operator?:'all'|'first'|'last'}|
  {readonly operator:'less-or-equal'|'greater-or-equal';readonly value:number}|
  {readonly operator:'within';readonly minimum:number;readonly maximum:number});
export interface RecordAccessResponse {readonly opcode:5|6;readonly operator:0;readonly count?:number;readonly requestedOpcode?:number;readonly responseCode?:number;}
const word=(n:number)=>{if(!Number.isSafeInteger(n)||n<0||n>65535)throw new RangeError('Record filter must be uint16');return n;};
export function encodeRecordAccessQuery(query:RecordAccessQuery):Uint8Array{
  if(!query||!['records','count'].includes(query.mode))throw new TypeError('Read-only record query required');
  const op=query.mode==='records'?1:4,operator=query.operator??'all';
  if(['all','first','last'].includes(operator))return Uint8Array.of(op,operator==='all'?1:operator==='first'?5:6);
  const values:number[]=operator==='within'?[word((query as {minimum:number}).minimum),word((query as {maximum:number}).maximum)]:['less-or-equal','greater-or-equal'].includes(operator)?[word((query as {value:number}).value)]:(()=>{throw new TypeError('Invalid record operator');})();
  if(values.length===2&&values[0]>values[1])throw new RangeError('Record interval is reversed');
  const bytes=new Uint8Array(3+values.length*2),view=new DataView(bytes.buffer);bytes[0]=op;bytes[1]=operator==='within'?4:operator==='less-or-equal'?2:3;bytes[2]=1;values.forEach((v,i)=>view.setUint16(3+i*2,v,true));return bytes;
}
export function decodeRecordAccessResponse(data:DataView):RecordAccessResponse{
  const r=new Reader(data),opcode=r.u8(),operator=r.u8();if(operator!==0)throw new Error('Invalid record response operator');
  if(opcode===5){const count=r.u16();r.end();return {opcode,operator,count};}
  if(opcode===6){const requestedOpcode=r.u8(),responseCode=r.u8();r.end();return {opcode,operator,requestedOpcode,responseCode};}
  throw new Error('Unsupported record response opcode');
}
