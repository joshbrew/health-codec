// Explicit, bounded read-only smoke check. No raw keys, tokens, subjects or health data are logged/saved.
// Supply GARMIN_PERSONAL_API_KEY in a host-owned environment or pass --stdin-key.
import { createInterface } from 'node:readline';
import { parseCloudJson, CloudError } from '../dist/cloud/index.js';
import { createGarminPersonalProvider, garminPersonalReadScope } from '../dist/cloud/garmin-personal.js';
let key=process.env.GARMIN_PERSONAL_API_KEY;
if(process.argv.includes('--stdin-key')){
  if(process.stdin.isTTY)process.stdin.setRawMode(true);
  const lines=createInterface({input:process.stdin,terminal:false});
  console.log('Waiting for key on standard input; input will not be echoed.');
  key=await new Promise((resolve,reject)=>{let received=false;lines.once('line',value=>{received=true;lines.close();resolve(value.trim());});lines.once('close',()=>{if(!received)reject(new Error('No key received on standard input'));});lines.once('error',reject);});
  if(process.stdin.isTTY)process.stdin.setRawMode(false);
  process.stdin.pause();
}
if(!key)throw new Error('Set the key in the environment or use --stdin-key. Never pass it as a command argument.');
const origin='https://personal.connectapi.garmin.com';
let requests=0;
const request=async input=>{
  if(new URL(input.url).origin!==origin||++requests>5)throw new CloudError('forbidden');
  const response=await fetch(input.url,{method:input.method??'GET',headers:input.headers,body:input.body,redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)});
  console.log(JSON.stringify({request:requests,method:input.method??'GET',status:response.status}));
  if(!response.ok){await response.body?.cancel();throw new CloudError(response.status===401?'unauthorized':response.status===403?'forbidden':'provider-error',undefined,response.status);}
  const reader=response.body.getReader(),chunks=[];let length=0;
  try {for(;;){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>1048576){await reader.cancel();throw new CloudError('capacity');}chunks.push(part.value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  const body=new TextDecoder('utf8',{fatal:true}).decode(bytes);
  return {data:input.responseFormat==='text'?body:parseCloudJson(body,input.numericMode),headers:{}};
};
try {
  const provider=createGarminPersonalProvider({historyStartDate:new Date().toISOString().slice(0,10)});
  const context={target:{id:'explicit-live-check',providerId:provider.id,ownerId:'local-owner',targetUserId:'self',environment:'production'},credential:{kind:'api-key',accessToken:key,scopes:[garminPersonalReadScope]},nowMs:Date.now(),signal:new AbortController().signal,request,deferRequestsUntil:async()=>{}};
  const result=await provider.verify(context); key=undefined;
  console.log(JSON.stringify({verifiedNumericSubject:!!result.providerUserId,requests,payloadsSaved:false}));
}catch(error){console.log(JSON.stringify({result:'failed',code:error instanceof CloudError?error.code:'transport-error',upstreamStatus:error instanceof CloudError?error.upstreamStatus:undefined}));process.exitCode=1;}
