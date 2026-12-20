import{createServer}from'node:net';import{createSocket}from'node:dgram';import{setTimeout as delay}from'node:timers/promises';
export const mac='aa:bb:cc:dd:ee:ff';
export const pose=()=>({src:mac,type:'position',name:'source',data:{type:'lh',ts:'00018446744073709551615',palm:{pos:[0,0,0],quat:[1,0,0,0]},fingers:Array.from({length:5},()=>({ang:[0,0]}))}});
export const raw=()=>'{"src":"'+mac+'","type":"raw_data","version":"3.1","name":"source","glove":"lh","data":{"imu_0":[-0,1,2,3,4,5,6,7]},"extension":"keep"}';
const text=value=>typeof value==='string'?value:JSON.stringify(value);
export async function startSensoServerPeer({protocol='driver',transport='tcp'}={}){
 const packets=[],peers=new Set();let endpoint,connections=0;const initial=text(pose());
 const server=transport==='tcp'?createServer(s=>{connections++;peers.add(s);s.on('error',()=>{});s.on('close',()=>peers.delete(s));let pending='';s.on('data',b=>{pending+=b.toString();let i;while((i=pending.indexOf('\n'))>=0){packets.push(JSON.parse(pending.slice(0,i)));pending=pending.slice(i+1);}});s.write(initial+'\n');}):createSocket('udp4');
 if(transport==='udp')server.on('message',(bytes,peer)=>{packets.push(JSON.parse(bytes.toString()));if(!endpoint||endpoint.port!==peer.port){connections++;endpoint=peer;server.send(initial,peer.port,peer.address);}});
 await new Promise((resolve,reject)=>{server.once('error',reject);transport==='tcp'?server.listen(0,'127.0.0.1',resolve):server.bind(0,'127.0.0.1',resolve);});
 const device={protocol,transport,remote:{address:'127.0.0.1',port:server.address().port},selection:{mac,hand:'lh'},connectTimeoutMs:1000,identityTimeoutMs:1000,readTimeoutMs:3000,writeTimeoutMs:500,closeTimeoutMs:300,...(transport==='udp'?{local:{address:'127.0.0.1',port:0},keepalive:{intervalMs:500}}:{})};
 return{device,packets,get connections(){return connections;},async send(value){const bytes=text(value);if(transport==='udp'){if(!endpoint)throw Error('peer not registered');await new Promise((r,j)=>server.send(bytes,endpoint.port,endpoint.address,e=>e?j(e):r()));}else for(const s of peers)s.write(bytes+'\n');},async close(){if(transport==='tcp')for(const s of peers)s.destroy();await new Promise(r=>server.close(r));}};
}
export async function until(fn){for(let i=0;i<400;i++){if(await fn())return;await delay(5);}throw Error('Condition timeout');}
