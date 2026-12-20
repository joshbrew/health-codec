import {openThinkGearPort,type ThinkGearPortOptions} from './port-session.js';
import {createThinkGearDecoder,thinkGearInteger} from './codec.js';
import {ThinkGearError,type ThinkGearPacket,type ThinkGearSerialBatch,type ThinkGearCloseReport} from './models.js';
import {encodeThinkGearCommand,type ThinkGearHardware,type ThinkGearSerialCommand} from './commands.js';
export interface ThinkGearSerialOptions extends ThinkGearPortOptions {readonly corruption?:'fail'|'resync';readonly hardware?:ThinkGearHardware}
export interface ThinkGearSerialConnection {
  readonly closed:boolean;read():Promise<ThinkGearSerialBatch>;
  /** Explicit hardware/firmware required. At least one valid packet must be read first. Baud/mode changes close this port and require explicit host reopen+valid-packet handshake. sent is not a firmware ACK. */
  configure(command:ThinkGearSerialCommand):Promise<{readonly sent:true;readonly acknowledged:false;readonly requiresReopen:boolean;readonly baudRate?:number}>;
  stats():ReturnType<ReturnType<typeof createThinkGearDecoder>['stats']>;close():Promise<ThinkGearCloseReport>;
}
/** Passive documented UART packet stream. No start/stop byte,model/identity discovery,calibration or hardware timestamp is fabricated. */
export async function connectThinkGearSerial(input:ThinkGearSerialOptions):Promise<ThinkGearSerialConnection>{
  const options={...input,hardware:input.hardware?{...input.hardware}:undefined},decoder=createThinkGearDecoder({corruption:options.corruption}),target=thinkGearInteger(options.batchSamples??32,1,2048),maxBytes=thinkGearInteger(options.maxBatchBytes??65536,173,1048576);
  const session=await openThinkGearPort(options,()=>decoder.stats().pendingBytes);let sequence=0,index=0,generation=0,validSinceCommand=false;
  return Object.freeze({get closed(){return session.closed;},close:session.close,stats:decoder.stats,
    read:()=>session.run(async()=>{const packets:ThinkGearPacket[]=[],raw16:number[]=[],raw8:number[]=[];let bytes=0,receivedTimeMs=0;
      while(packets.length<128&&raw16.length+raw8.length<target){const part=await session.take((chunk,receipt)=>{let value:{packet:ThinkGearPacket;receipt:number}|undefined;const consumed=decoder.feed(chunk,packet=>{value={packet,receipt};return false;});return{consumed,value};});
        const p=part.packet;validSinceCommand=true;bytes+=p.raw.length;if(bytes>maxBytes)throw new ThinkGearError('capacity');packets.push(p);receivedTimeMs=part.receipt;
        for(const row of p.rows){if(row.kind==='raw16')raw16.push(row.value);if(row.kind==='raw8')raw8.push(row.value);}
        if(p.rows.some(r=>r.kind!=='raw16'&&r.kind!=='raw8')||!p.rows.length)break;
      }
      const batch:ThinkGearSerialBatch={protocol:'thinkgear-serial',source:session.source,sequence:sequence++,receivedTimeMs,packets,raw16:Int16Array.from(raw16),raw8:Uint8Array.from(raw8),sampleRateHz:options.sampleRateHz,firstReceivedRaw16Index:index,configurationGeneration:generation,diagnostics:decoder.stats(),clock:'received-order-no-device-clock',lossDetection:'checksum-and-framing-only-no-sample-counter'};index+=raw16.length;return batch;
    }),
    configure:async(command:ThinkGearSerialCommand)=>{
      session.check();if(!options.hardware||!validSinceCommand)throw new ThinkGearError('unsupported');const encoded=encodeThinkGearCommand(options.hardware,command);
      const result=await session.run(async()=>{await session.write(Uint8Array.of(encoded.byte));validSinceCommand=false;generation++;return{sent:true as const,acknowledged:false as const,requiresReopen:encoded.baudRate!==undefined,...(encoded.baudRate!==undefined?{baudRate:encoded.baudRate}:{})};});if(result.requiresReopen)await session.close();return result;
    },
  });
}
