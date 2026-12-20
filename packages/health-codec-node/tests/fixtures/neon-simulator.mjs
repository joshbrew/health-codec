import {createServer} from 'node:net';
import {createServer as createHttpServer} from 'node:http';
import {createSocket} from 'node:dgram';
import {readFileSync} from 'node:fs';
const bind=udp=>new Promise((resolve,reject)=>{udp.once('error',reject);udp.bind(0,'127.0.0.1',()=>{udp.off('error',reject);resolve();});});
const listen=server=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>{server.off('error',reject);resolve();});});
export function rtp(sequence=0){const payload=Buffer.from(JSON.parse(readFileSync(new URL('../../../health-codec/tests/fixtures/neon/gaze.json',import.meta.url)))[0].hex,'hex'),b=Buffer.alloc(12+payload.length);b[0]=128;b[1]=98;b.writeUInt16BE(sequence&65535,2);b.writeUInt32BE(1000+sequence*450,4);b.writeUInt32BE(42,8);payload.copy(b,12);return b;}
export function rtcp(){const b=Buffer.alloc(28);b[0]=128;b[1]=200;b.writeUInt16BE(6,2);b.writeUInt32BE(42,4);b.writeUInt32BE(4000000000,8);b.writeUInt32BE(0x80000000,12);b.writeUInt32BE(1000,16);return b;}
export async function neonSimulator(options={}) {
 const udp=createSocket('udp4'),control=createSocket('udp4');await bind(udp);await bind(control);const commands=[],sockets=new Set(),timers=new Set();let targets;
 const server=createServer(socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));socket.on('error',()=>{});let input='';
  socket.on('data',chunk=>{input+=chunk.toString();for(;;){const end=input.indexOf('\r\n\r\n');if(end<0)return;const message=input.slice(0,end);input=input.slice(end+4);const lines=message.split('\r\n'),[method,url]=lines.shift().split(' '),headers=Object.fromEntries(lines.map(l=>{const p=l.indexOf(':');return[l.slice(0,p).toLowerCase(),l.slice(p+1).trim()];}));commands.push({method,url,headers});if(options.silent)return;
   let body='',extra='';if(method==='DESCRIBE'){body='v=0\r\ns=synthetic\r\na=control:*\r\nm=application 0 RTP/AVP 98\r\na=rtpmap:98 com.pupillabs.gaze1/90000\r\na=control:trackID=1\r\n';if(options.sdp!==undefined)body=options.sdp;if(options.badSdp)body='invalid';extra=`Content-Type: application/sdp\r\nContent-Base: ${options.redirectBase??`rtsp://127.0.0.1:${server.address().port}/`}\r\n`;}
   if(method==='SETUP'){const ports=/client_port=(\d+)-(\d+)/.exec(headers.transport);targets=[Number(ports[1]),Number(ports[2])];extra=`Transport: ${options.badTransport?'RTP/AVP/TCP;interleaved=0-1':`RTP/AVP;unicast;client_port=${targets[0]}-${targets[1]};server_port=${udp.address().port}-${control.address().port}`}\r\nSession: synthetic;timeout=1\r\n`;}
   const response=`RTSP/1.0 200 OK\r\nCSeq: ${options.badCseq?'999':headers.cseq}\r\n${extra}Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`;
   if(options.fragmented){let p=0;const send=()=>{if(socket.destroyed)return;if(p<response.length){socket.write(response.slice(p,p+7));p+=7;setImmediate(send);}};send();}else socket.write(response);
   if(method==='PLAY'&&!options.noPackets){const timer=setTimeout(()=>{timers.delete(timer);control.send(rtcp(),targets[1],'127.0.0.1');const later=setTimeout(()=>{timers.delete(later);if(options.rtpPackets){for(const bytes of options.rtpPackets)udp.send(bytes,targets[0],'127.0.0.1');}else for(let i=0;i<(options.packetCount??32);i++)udp.send(rtp(i),targets[0],'127.0.0.1');},5);timers.add(later);},10);timers.add(timer);}
  }});
 });await listen(server);
 const sensor={sensor:options.sensorName??'gaze',conn_type:'DIRECT',protocol:'rtsp',ip:'127.0.0.1',port:server.address().port,params:'camera=gaze',connected:true};
 const http=createHttpServer((req,res)=>{const status=[{model:'Phone',data:{device_id:'synthetic-phone',device_name:'synthetic'}},{model:'Sensor',data:sensor},{model:'Sensor',data:{sensor:'audio',conn_type:'DIRECT',connected:false,ip:null,port:null,params:null}}];res.setHeader('Content-Type','application/json');res.end(JSON.stringify({message:'ok',result:req.url==='/api/status'?status:{id:'synthetic-recording'}}));});await listen(http);
 return {sensor,commands,origin:`http://127.0.0.1:${http.address().port}`,async close(){for(const timer of timers)clearTimeout(timer);for(const socket of sockets)socket.destroy();http.closeAllConnections();await Promise.all([new Promise(r=>server.close(r)),new Promise(r=>http.close(r)),new Promise(r=>udp.close(r)),new Promise(r=>control.close(r))]);}};
}
