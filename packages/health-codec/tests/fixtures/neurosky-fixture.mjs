export const neuroSource={targetUserId:'synthetic-participant',connectionId:'synthetic-neurosky',deviceId:'host-selected-fixture',transport:'synthetic-thinkgear'};
/** Independent arithmetic fixture encoder,not production codec code. */
export function serialPacket(payload){const data=Uint8Array.from(payload),sum=[...data].reduce((n,b)=>n+b,0)%256;return Uint8Array.of(170,170,data.length,...data,255-sum);}
export function rawPacket(n){const unsigned=n<0?n+65536:n;return serialPacket([128,2,Math.floor(unsigned/256),unsigned%256]);}
export class NeuroPort {
  closed=false;ready=Promise.resolve();writes=[];chunks=[];closes=0;waiting=undefined;
  constructor(onWrite=()=>{}){this.onWrite=onWrite;}
  push(bytes,receivedTimeMs=1000){if(this.closed)return;const part={bytes:Uint8Array.from(bytes),receivedTimeMs};if(this.waiting){const {resolve}=this.waiting;this.waiting=undefined;resolve(part);}else this.chunks.push(part);}
  json(value){this.push(new TextEncoder().encode(JSON.stringify(value)+'\r'));}
  async read(){if(this.closed)throw Error('closed');if(this.chunks.length)return this.chunks.shift();if(this.waiting)throw Error('concurrent read');return new Promise((resolve,reject)=>this.waiting={resolve,reject});}
  async write(bytes){if(this.closed)throw Error('closed');this.writes.push(bytes.slice());await this.onWrite(bytes,this);}
  async close(){this.closes++;this.closed=true;this.waiting?.reject(Error('closed'));this.waiting=undefined;return{forced:false};}
}
export function connectorFixture(override){const commands=[],port=new NeuroPort((bytes,p)=>{const c=JSON.parse(new TextDecoder().decode(bytes));commands.push(c);if(override?.(c,p)===true)return;
  if(c.appKey)p.json({isAuthorized:true});
  else if(c.stopRecording)p.json({status:'recordingStopped',sessionId:7,filePath:'synthetic-host-path.json'});
  else if(c.cancelRecording)p.json({status:'canceled'});
  else if(c.getSessionIds)p.json({availableSessionIds:[{sessionId:7,timeStamp:123.5}]});
  else if(c.getSessionId)p.json({sessionId:c.getSessionId,data:[{timeStamp:123.5,rawEeg:42}]});
  else if('getAppNames'in c)p.json({appNames:['synthetic-app']});
  else if(c.getUsers)p.json({users:[{userName:'Synthetic',userId:1}]});
  else if(c.setUser)p.json({setUserSuccess:{...c.setUser,userId:c.setUser.userId??1}});
  else if(c.deleteUser)p.json({deleteUserSuccess:c.deleteUser});
});return{port,commands,options:{source:neuroSource,openPort:()=>port,authorization:{appName:'synthetic-app',appKey:'0'.repeat(40)},timeoutMs:1000,batchSamples:2,sampleRateHz:512}};}
export function serialNative(){const calls=[],native={readable:null,writable:null,async open(config){calls.push(config);native.readable=new ReadableStream({start(controller){native.enqueue=b=>controller.enqueue(b);}});native.writable=new WritableStream({write:b=>calls.push(b.slice())});},async close(){native.readable=null;native.writable=null;}};return{native,calls};}
