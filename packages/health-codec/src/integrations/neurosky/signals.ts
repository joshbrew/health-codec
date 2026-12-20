import type {SignalBlock} from '../../processing/processor.js';
import {ThinkGearError,type NeuroSkyBatch} from './models.js';
/** Explicit received-order nominal clock. Neither protocol has sample counters/acquisition timestamps,so continuity cannot be verified.
 * Host anchors/clock ID and consent to this timing approximation are required; units stay native counts. No µV scaling is guessed.
 */
export function neuroSkyBatchToSignalBlock(batch:NeuroSkyBatch,options:{readonly channels:readonly string[];readonly startTimeMs:number;readonly clockId:string;readonly allowUnverifiedContinuity:true}):SignalBlock {
  if(options.allowUnverifiedContinuity!==true||!Number.isFinite(options.startTimeMs)||typeof options.clockId!=='string'||!options.clockId.trim()||!batch.sampleRateHz||!Number.isFinite(batch.sampleRateHz)||batch.sampleRateHz<=0||!options.channels.length||new Set(options.channels).size!==options.channels.length)throw new ThinkGearError('input');
  let channels:SignalBlock['channels'];
  if(batch.protocol==='thinkgear-serial'){
    if(options.channels.length!==1||!['raw16','raw8'].includes(options.channels[0]))throw new ThinkGearError('input');if(batch.diagnostics.checksumFailures||batch.diagnostics.headerFailures||batch.diagnostics.payloadFailures)throw new ThinkGearError('clock');const values=options.channels[0]==='raw16'?batch.raw16:batch.raw8;if(!values.length)throw new ThinkGearError('input');channels=[{key:options.channels[0],unit:'counts',values:Float64Array.from(values)}];
  }else{
    if(options.channels.some(c=>!['rawEeg','ch1','ch2','ch3','ch4','ch5','ch6','ch7','ch8'].includes(c)))throw new ThinkGearError('input');const rows=batch.messages.map(m=>m.native).filter(n=>n.rawEeg!==undefined||n.rawEegMulti!==undefined);if(!rows.length)throw new ThinkGearError('input');channels=options.channels.map(key=>{const values=Float64Array.from(rows.map(n=>{const v=key==='rawEeg'?n.rawEeg:n.rawEegMulti?.[key];if(typeof v!=='number'||!Number.isFinite(v))throw new ThinkGearError('format');return v;}));return{key,unit:'counts',values};});
  }
  return{source:batch.source,sequence:batch.sequence,streamId:`${batch.protocol}:${options.channels.join(',')}`,sampleRateHz:batch.sampleRateHz,startTimeMs:options.startTimeMs,clockId:options.clockId,channels};
}
