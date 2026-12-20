export const runningSetup={nodeId:'watch',source:{targetUserId:'owner',connectionId:'connection',deviceId:'watch',transport:'wear-data-layer'},samsungUserProfile:{heightCm:172.5,weightKg:65.25,age:30,gender:0}};
export function runningFixture(page={sessionId:'fixture',stream:'samsung.sweat-loss',sequence:0,sampleSequence:0,droppedSamples:0,clock:'samsung-sdk-ms',timestamps:['9223372036854775000'],channels:[{key:'sweatLoss',unit:'mL',values:[450.5]}],extras:[{STATUS:0}]}){
 const calls=[];let finished=false,lose,invalid,waiting;
 const bridge={nodes:async()=>({nodes:[]}),exchange:async({request,signal})=>{
  calls.push({request,signal});if(waiting)await waiting;
  let response={version:1,ok:true,sessionId:request.sessionId};
  if(request.op==='exercise'){
   const action=request.command.action;if(action==='finish')finished=true;
   response={...response,commandIndex:request.commandIndex,exercise:{phase:action==='finish'?'finishing':'running',watchEpochMs:'1000'}};
  }else if(request.op==='read')response={...response,readIndex:request.readIndex,batch:finished?{...page,sessionId:request.sessionId}:null};
  else if(request.op==='stop')response={...response,discardedQueuedSamples:0,unacknowledgedSamples:0};
  if(invalid){const result=invalid;invalid=undefined;return result;}
  if(lose===request.op){lose=undefined;throw Error('synthetic lost response');}return response;
 }};
 return {calls,bridge,set lose(v){lose=v;},set invalid(v){invalid=v;},set waiting(v){waiting=v;}};
}
