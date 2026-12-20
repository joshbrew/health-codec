/** Actual loopback HTTP/WebSocket peer;original synthetic packets,no SDK or hardware. */
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {inventory,update,version,event} from './fixtures/haply.mjs';
const require=createRequire(import.meta.url),{WebSocketServer}=require('../../health-codec-node/node_modules/ws');
const nativeText=p=>JSON.stringify(p).replace('"x":0','"x":-0');
export async function startHaplyMonitorPeer(options={}){
 const commands=[],errors=[],connections=new Set(),eventSockets=new Set(),httpRequests=[];let stateConnections=0,eventConnections=0;
 function server(events){
  const http=createServer((req,res)=>{httpRequests.push(req.url);res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Content-Type','application/json');
   if(req.method==='GET'&&req.url==='/version'){res.end(JSON.stringify(version()));return;}res.writeHead(404).end('{"ok":false,"error":"synthetic route"}');});
  const ws=new WebSocketServer({server:http,path:'/'});
  ws.on('connection',socket=>{connections.add(socket);if(events){eventConnections++;eventSockets.add(socket);}else stateConnections++;
   socket.on('close',()=>{connections.delete(socket);eventSockets.delete(socket);});socket.on('error',()=>{});
   if(events||!options.noInventory)socket.send(nativeText(events?event():inventory()));
   if(!events&&options.pauseState)socket._socket.pause();
   socket.on('message',bytes=>{try{const p=JSON.parse(bytes.toString());commands.push(p);if(events||JSON.stringify(p)!==JSON.stringify({inverse3:[{device_id:'fixture-arm',commands:{probe_position:{}}}]}))throw Error('Non-monitoring command');socket.send(nativeText(update()));}catch(e){errors.push(e.message);socket.close();}});
  });
  return {http,ws};
 }
 const state=server(false),events=server(true);await Promise.all([state,events].map(s=>new Promise((resolve,reject)=>{s.http.once('error',reject);s.http.listen(0,'127.0.0.1',resolve);})));let closed=false;
 return {config:{stateUrl:'ws://127.0.0.1:'+state.http.address().port+'/',eventUrl:'ws://127.0.0.1:'+events.http.address().port+'/',serviceUrl:'http://127.0.0.1:'+state.http.address().port+'/'},commands,errors,httpRequests,
  get connections(){return stateConnections+eventConnections;},get stateConnections(){return stateConnections;},get eventConnections(){return eventConnections;},get activeConnections(){return connections.size;},sendEvent(){for(const s of eventSockets)if(s.readyState===1)s.send(nativeText(event()));},
  async close(){if(closed)return;closed=true;for(const socket of connections)socket.terminate();await Promise.all([state,events].map(async s=>{await new Promise(r=>s.ws.close(r));await new Promise(r=>s.http.close(r));}));}};
}
