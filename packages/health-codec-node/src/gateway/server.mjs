import { createServer } from 'node:http';
import { randomBytes,timingSafeEqual } from 'node:crypto';
import {loadNodeBackend} from '../backends/load.mjs';
import { decodeBridgeMessage,encodeBridgeMessage,MAX_BRIDGE_FRAME_BYTES } from 'health-codec/bridges';
import { integer,text } from '../limits.mjs';
const operations=['read','readWithRaw','clockCorrection','clock','hasConsumers','push','insertMarker'];
/** Loopback-only, origin-bound, token-authenticated and explicitly configured resources. */
export async function startNativeGateway(options) {
  const entries=new Map(Object.entries(options.streams??{})), allowedOrigins=new Set(options.allowedOrigins??[]);
  if(!entries.size || entries.size>32 || !allowedOrigins.size) throw new Error('Configure 1..32 streams and an explicit browser origin allowlist');
  for(const origin of allowedOrigins) { const url=new URL(origin); if(!['http:','https:'].includes(url.protocol) || url.origin!==origin) throw new Error('Allow exact HTTP(S) origins only'); }
  for(const [id,entry] of entries) {
    text(id,'gateway stream ID');text(entry.name,'gateway stream name'); if(typeof entry.create!=='function') throw new Error('Gateway stream factory required');
    const allowed = [...(entry.operations ?? ['read'])];
    for(const op of allowed) if(!operations.includes(op)) throw new Error('Unknown allowed gateway operation');
    entries.set(id, { name: entry.name, create: entry.create.bind(entry), operations: allowed });
  }
  const maxClients=integer(options.maxClients??4,1,16,'maxClients'),token=options.token??randomBytes(32).toString('base64url');
  text(token,'gateway token',256); if(token.length<32) throw new Error('Use a gateway token of at least 32 characters');
  const port=integer(options.port??0,0,65535,'gateway port'), sockets=new Set(),owned=new Map(),sessions=new Set(); let closing=false;
  const cleanups=new Set(),clientCleanups=new Map();let closePromise;
  const server=createServer((request,response)=>{response.writeHead(404,{'Cache-Control':'no-store'});response.end();});
  const {WebSocketServer}=loadNodeBackend('websocket');
  const wss=new WebSocketServer({noServer:true,maxPayload:MAX_BRIDGE_FRAME_BYTES,perMessageDeflate:false,clientTracking:false});
  server.on('upgrade',(request,socket,head)=>{
    const address=server.address(),expectedHost=`127.0.0.1:${address.port}`;
    if(closing || request.method!=='GET' || request.url!=='/health-codec' || request.headers.host!==expectedHost || !allowedOrigins.has(request.headers.origin) || sockets.size>=maxClients || sessions.size>=maxClients) { socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return; }
    wss.handleUpgrade(request,socket,head,ws=>wss.emit('connection',ws,request));
  });
  wss.on('connection',ws=>{
    sockets.add(ws); let authenticated=false,busy=false,current,claimedId,requestId=0;
    const authenticationTimer=setTimeout(()=>ws.terminate(),3000);
    let leaseTimer,endTimer;
    const refresh=()=>{clearTimeout(leaseTimer);leaseTimer=setTimeout(()=>ws.terminate(),10000);};
    let cleanupPromise;
    const cleanup=()=>{
      if(cleanupPromise) return cleanupPromise;
      cleanupPromise=(async()=>{
        clearTimeout(authenticationTimer);clearTimeout(leaseTimer);sockets.delete(ws);
        const session=current;current=undefined;
        try {if(session)await session.close();}
        finally {if(session)sessions.delete(session);clientCleanups.delete(ws);if(claimedId && owned.get(claimedId)===ws)owned.delete(claimedId);}
      })();
      cleanups.add(cleanupPromise);void cleanupPromise.finally(()=>cleanups.delete(cleanupPromise)).catch(()=>{});
      return cleanupPromise;
    };
    clientCleanups.set(ws,cleanup);
    const send=frame=>new Promise((resolve,reject)=>{
      if(ws.readyState!==1 || ws.bufferedAmount>MAX_BRIDGE_FRAME_BYTES) {reject(new Error('Gateway consumer disconnected or exceeded send budget'));return;}
      ws.send(Buffer.from(frame),{binary:true},error=>error?reject(error):resolve());
    });
    ws.on('close',()=>{clearTimeout(endTimer);void cleanup().catch(()=>{});});ws.on('error',()=>{ws.terminate();void cleanup().catch(()=>{});});
    ws.on('message',async(data,binary)=>{
      if(busy || !binary) {ws.terminate();return;} busy=true;
      let id=0;
      try {
        const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength),message=decodeBridgeMessage(bytes.slice().buffer);id=message.id;
        if(id<=requestId) throw new Error('Gateway request IDs must increase'); requestId=id;
        let result,frame;
        if(!authenticated) {
          const supplied=typeof message.token==='string' ? Buffer.from(message.token) : Buffer.alloc(0), expected=Buffer.from(token);
          if(message.op!=='auth' || supplied.length!==expected.length || !timingSafeEqual(supplied,expected)) throw new Error('Gateway authentication failed');
          authenticated=true; clearTimeout(authenticationTimer); refresh();
          if(message.action==='list') result=[...entries].map(([id,e])=>({id,name:e.name,operations:e.operations}));
          else if(message.action==='open') {
            const entry=entries.get(message.streamId);if(!entry || owned.has(message.streamId))throw new Error('Configured stream unavailable or already owned');
            claimedId=message.streamId;owned.set(claimedId,ws);
            const candidate=entry.create();
            if(!candidate || typeof candidate.close!=='function' || !candidate.ready || typeof candidate.then==='function')throw new Error('Gateway factories must synchronously return a native session');
            // A socket can close while the native SDK is starting. Late handles are always closed.
            if(ws.readyState!==1 || closing || cleanupPromise) {await candidate.close();return;}
            current=candidate;sessions.add(candidate);const ready=await candidate.ready;
            const allowed = entry.operations;
            if (allowed.includes('readWithRaw') && typeof candidate.readFramesWithRaw !== 'function')
              throw new Error('Paired gateway reads require a native session with paired binary frames');
            result={...ready,source:candidate.source,operations:allowed};
          } else throw new Error('Invalid gateway authentication action');
        } else {
          const allowed=entries.get(claimedId)?.operations;
          if(!current || !allowed?.includes(message.op)) throw new Error('Gateway operation not authorized');
          refresh();
          if(message.op==='read') {
            frame=await current.readFrame(message.preset);
            // Request ID is outside JSON/payload: patch four bytes, forward the sample frame directly.
            new DataView(frame).setUint32(16,id,true);
          } else if (message.op === 'readWithRaw') {
            const frames = await current.readFramesWithRaw(message.preset, { compactTimestamps: message.compactTimestamps === true });
            for (const reply of frames) {
              new DataView(reply).setUint32(16, id, true);
              await send(reply);
            }
            return;
          } else if(message.op==='push') {
            if(JSON.stringify(message.batch?.source)!==JSON.stringify(current.source)) throw new Error('Gateway source ownership mismatch');
            result=await current.push(message.batch);
          } else if(message.op==='insertMarker') result=await current.insertMarker(message.value,message.preset);
          else result=await current[message.op]();
        }
        await send(frame??encodeBridgeMessage({id,result}));
      } catch(error) {
        const code = error?.code;
        try {await send(encodeBridgeMessage({id,error:{message:error.message,
          ...(typeof code==='string' && /^[A-Za-z0-9._-]{1,64}$/.test(code) ? {code} : {})}}));} catch {}
        ws.close(1008,'Gateway session ended');endTimer=setTimeout(()=>ws.terminate(),1000);endTimer.unref();await cleanup();
      } finally {busy=false;}
    });
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.off('error',reject);resolve();});});
  server.on('error',()=>{});
  return {url:`ws://127.0.0.1:${server.address().port}/health-codec`,token,
    get activeClients(){return sockets.size;},
    close(){
      if(closePromise)return closePromise;
      closing=true;const cleanupClients=[...clientCleanups.values()];for(const ws of sockets)ws.terminate();
      closePromise=(async()=>{await Promise.allSettled(cleanupClients.map(cleanup=>cleanup()));await Promise.allSettled([...cleanups]);wss.close();await new Promise(resolve=>server.close(resolve));})();return closePromise;
    }
  };
}
