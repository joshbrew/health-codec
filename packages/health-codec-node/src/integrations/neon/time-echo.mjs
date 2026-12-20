import {openTcpPort} from '../../transports/network/tcp-port.mjs';
import {NeonError,encodeNeonTimeEcho,decodeNeonTimeEcho} from 'health-codec/local/neon';
/** One explicit selected-host sample. Whole transaction deadline includes every fragmented byte, no periodic clock mutation. */
export async function measureNeonTimeOffset(options) {
  const o={...options},timeout=o.timeoutMs??5000;if(!Number.isSafeInteger(timeout)||timeout<1||timeout>300000)throw new NeonError('input');if(o.signal?.aborted)throw new NeonError('aborted');
  const controller=new AbortController(),abort=()=>controller.abort();o.signal?.addEventListener('abort',abort,{once:true});let expired=false;const timer=setTimeout(()=>{expired=true;controller.abort();},timeout),clock=o.clockMs??(()=>BigInt(Date.now()));let port;
  try {port=openTcpPort({host:o.host,port:o.port,signal:controller.signal,timeoutMs:timeout,maxPacketBytes:16,maxBufferedBytes:65536});await port.ready;const t1=clock();await port.write(encodeNeonTimeEcho(t1));const raw=new Uint8Array(16);let used=0;
    while(used<16){const part=await port.read();if(used+part.bytes.length>16)throw new NeonError('format');raw.set(part.bytes,used);used+=part.bytes.length;}
    return decodeNeonTimeEcho(raw,t1,clock());
  }catch(e){if(expired)throw new NeonError('deadline');if(o.signal?.aborted)throw new NeonError('aborted');throw e instanceof NeonError?e:new NeonError('transport');}finally{clearTimeout(timer);o.signal?.removeEventListener('abort',abort);controller.abort();await port?.close().catch(()=>{});}
}
