/** Simulated SDK host only. No SDK,device,FFI or output is loaded. */
export function createActronikaHost(context){
 const host={api:{nativeOnly:()=>true},async open(request,callbacks,signal){
  let closed=false,sequence=0;
  const descriptor={sourceId:request.sourceId,sessionId:'sdk-'+context.sessionId,sdkVersion:'1.6.1',instanceId:7,device:{...request.selection,deviceVersion:'1.3.0'},connectionState:0,logs:request.logs};
  const native={descriptor,get closed(){return closed;},async close(){closed=true;return{sourceId:request.sourceId,sessionId:descriptor.sessionId,instanceId:7,serialNumber:request.selection.serialNumber,outputType:request.selection.outputType,callbacksDrained:true,disconnected:true,sdkReleased:true,ownedLogCallbackReleased:true,forced:false};}};
  if(context.subject==='forced'){
   const close=native.close;native.close=async()=>({...await close(),forced:true,sdkReleased:false});
  }
  const event=(kind='connection',extra={})=>({sourceId:request.sourceId,sessionId:descriptor.sessionId,sequence:++sequence,receivedMonotonicNs:BigInt(sequence),nativeTick:33n,view:new Uint8Array([7,9]),...(kind==='connection'?{recordType:'ConnectionCallback',scope:'device',record:{state:0,error:0,serialNumber:request.selection.serialNumber}}:{recordType:'LogCallback',scope:'sdk-global',record:{level:2,scope:null,message:'native source log'}}),...extra});
  if(context.subject==='failed-start')throw Object.assign(Error('private SDK failure'),{closeResult:{...await native.close(),forced:true,sdkReleased:false}});
  if(context.subject==='held')return native;
  const emit=async()=>{
   if(signal.aborted)return;
   await callbacks.push(event(request.logs?'log':'connection'));
   if(context.subject==='terminal')await callbacks.push(event('connection',{record:{state:3,error:-17,serialNumber:request.selection.serialNumber}}));
  };
  const timer=setTimeout(()=>{void emit().catch(()=>{});},context.subject==='delayed-logs'?100:0);
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  return native;
 }};
 return host;
}
