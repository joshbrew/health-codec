import {loadNodeBackend} from '../../backends/load.mjs';
import {NeonError} from 'health-codec/local/neon';
/** Existing optional Node ws runtime,with native frame caps and redirect/compression disabled. No socket at import. */
export function openNeonStatusSocket(url) {
  let u;try{u=new URL(url);}catch{throw new NeonError('input');}if(!['ws:','wss:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/api/status'||u.search||u.hash)throw new NeonError('input');
  const WebSocket=loadNodeBackend('websocket');
  const socket=new WebSocket(u.href,{maxPayload:262144,perMessageDeflate:false,followRedirects:false,handshakeTimeout:10000});socket.on('error',()=>{});return socket;
}
