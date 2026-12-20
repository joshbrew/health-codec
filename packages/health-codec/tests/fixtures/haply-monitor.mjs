import {inventory,update,version,event} from './haply.mjs';
export const tick=()=>new Promise(resolve=>setImmediate(resolve));
export class Socket extends EventTarget {
  constructor(url,config={}){super();this.url=url;this.readyState=0;this.protocol='';this.bufferedAmount=0;this.binaryType='blob';this.sent=[];this.closeCalls=0;this.config=config;}
  open(){if(this.readyState!==0)return;this.readyState=1;this.dispatchEvent(new Event('open'));if(this.config.mode!=='events')this.message(this.config.initialPacket??inventory());}
  message(value){if(this.readyState!==1)return;this.dispatchEvent(new MessageEvent('message',{data:typeof value==='string'||value instanceof ArrayBuffer?value:JSON.stringify(value)}));}
  send(text){this.sent.push(JSON.parse(text));if(this.config.onSend)return this.config.onSend(this,text);queueMicrotask(()=>this.message(update()));}
  close(){this.closeCalls++;if(!this.config.holdClose)this.finishClose();}
  finishClose(){this.readyState=3;this.dispatchEvent(new Event('close'));}
}
export function rig(config={}){
 const state={sockets:[],fetchCalls:0,cancelled:0};
 const fetch=async()=>{state.fetchCalls++;if(config.fetch)return config.fetch(state);return new Response(JSON.stringify({...version(),...config.version}));};
 const socketFactory=url=>{const socket=new Socket(url,config);state.sockets.push(socket);if(config.autoOpen!==false)queueMicrotask(()=>socket.open());config.onCreate?.(socket);return socket;};
 const options=config.mode==='events'?{url:'ws://127.0.0.1:10020/',serviceUrl:'http://127.0.0.1:10001/',serviceWideAccess:true,expectedServiceVersion:'3.5.0',fetch,socketFactory,timeoutMs:500,closeTimeoutMs:20}:
 {url:'ws://127.0.0.1:10001/',selection:{family:'inverse3',deviceId:'fixture-arm'},endpointAccess:true,expectedServiceVersion:'3.5.0',fetch,socketFactory,timeoutMs:500,closeTimeoutMs:20};
 async function socket(){for(let i=0;i<100;i++){if(state.sockets.length)return state.sockets[0];await tick();}throw Error('Missing simulated socket');}
 return {options,state,socket,event};
}
