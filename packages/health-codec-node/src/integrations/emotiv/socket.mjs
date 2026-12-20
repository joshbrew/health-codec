import {loadNodeBackend} from '../../backends/load.mjs';
import {cortexEndpoint,CortexError} from 'health-codec/local/emotiv';
/** Native secure WebSocket factory. Explicit CA is optional; certificate/hostname verification is always enabled. No global trust/environment mutation. */
export function createCortexNodeSocketFactory(input={}){
  const options={...input},maxPayload=options.maxMessageBytes??1048576,timeout=options.handshakeTimeoutMs??10000;
  if(!Number.isSafeInteger(maxPayload)||maxPayload<1024||maxPayload>16777216||!Number.isSafeInteger(timeout)||timeout<1||timeout>60000)throw new CortexError('input');
  const ca=options.ca===undefined?undefined:typeof options.ca==='string'?options.ca:options.ca instanceof Uint8Array&&options.ca.buffer instanceof ArrayBuffer?Buffer.from(options.ca):undefined;
  if(options.ca!==undefined&&ca===undefined||ca!==undefined&&(Buffer.byteLength(ca)>1048576||!Buffer.byteLength(ca)))throw new CortexError('input');
  return url=>{
    const endpoint=cortexEndpoint(url,options.allowRemote===true);
    const WebSocket=loadNodeBackend('websocket');
    const socket=new WebSocket(endpoint,{ca,rejectUnauthorized:true,followRedirects:false,perMessageDeflate:false,maxPayload,handshakeTimeout:timeout,minVersion:'TLSv1.2'});
    // ws emits EventEmitter errors even after coordinator listeners are removed during late/cancelled opening.
    socket.on('error',()=>{});return socket;
  };
}
