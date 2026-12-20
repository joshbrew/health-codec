/** ANT serial/USB framing only. No ANT+ network key,licensed device profile,channel negotiation or guessed health metrics. */
export interface AntFrame {readonly messageId:number;readonly payload:Uint8Array;readonly raw:Uint8Array}
export class AntFrameError extends Error {constructor(readonly code:'input'|'sync'|'checksum'|'truncated'){super(`ANT frame: ${code}`);this.name='AntFrameError';}}
export function encodeAntFrame(messageId:number,payload:Uint8Array):Uint8Array {
  if(!Number.isInteger(messageId)||messageId<0||messageId>255||!(payload instanceof Uint8Array)||payload.length>255||typeof SharedArrayBuffer!=='undefined'&&payload.buffer instanceof SharedArrayBuffer)throw new AntFrameError('input');
  const frame=new Uint8Array(payload.length+4);frame.set([0xa4,payload.length,messageId]);frame.set(payload,3);let checksum=0;for(let i=0;i<frame.length-1;i++)checksum^=frame[i];frame[frame.length-1]=checksum;return frame;
}
/** Constant259-byte state,arbitrary chunk splits,strict checksum. Corruption fails visibly rather than silently skipping bytes or samples. */
export function createAntFrameDecoder(){
  const buffer=new Uint8Array(259);let used=0,expected=0;
  return {
    get pendingBytes(){return used;},
    reset(){used=expected=0;},
    feed(chunk:Uint8Array,onFrame:(frame:AntFrame)=>void){
      if(!(chunk instanceof Uint8Array)||typeof onFrame!=='function'||typeof SharedArrayBuffer!=='undefined'&&chunk.buffer instanceof SharedArrayBuffer)throw new AntFrameError('input');
      for(const byte of chunk){
        if(!used&&byte!==0xa4)throw new AntFrameError('sync');buffer[used++]=byte;if(used===2)expected=byte+4;
        if(expected&&used===expected){let checksum=0;for(let i=0;i<used;i++)checksum^=buffer[i];const raw=buffer.slice(0,used);used=expected=0;if(checksum)throw new AntFrameError('checksum');onFrame({messageId:raw[2],payload:raw.slice(3,-1),raw});}
      }
    },
    finish(){if(used)throw new AntFrameError('truncated');}
  };
}
