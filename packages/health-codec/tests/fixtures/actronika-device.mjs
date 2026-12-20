export const selection={serialNumber:1234,outputType:2,deviceType:17826049};
export function hostFixture(options={}){
 const state={opens:0,closes:0,sequence:0,clock:0n};
 const host={api:{inspect:()=>({original:true})},async open(request,callbacks,signal){
  state.opens++;state.request=request;state.callbacks=callbacks;state.signal=signal;state.sequence=0;state.clock=0n;
  if(options.openError)throw options.openError;
  const descriptor={sourceId:request.sourceId,sessionId:'sdk-session-'+state.opens,sdkVersion:'1.6.1',instanceId:state.opens-1,device:{serialNumber:request.selection.serialNumber,outputType:request.selection.outputType,deviceType:request.selection.deviceType,deviceVersion:'1.3.0'},connectionState:0,logs:request.logs,driver:{name:'fixture'}};
  options.describe?.(descriptor);
  let closed=false;
  const native={descriptor,get closed(){return closed;},nativeMethod:()=>({exact:true}),async close(){
   state.closes++;closed=true;if(options.closeWait)await options.closeWait;
   return options.closeReceipt??{sourceId:request.sourceId,sessionId:descriptor.sessionId,serialNumber:request.selection.serialNumber,outputType:request.selection.outputType,instanceId:descriptor.instanceId,callbacksDrained:true,disconnected:true,sdkReleased:true,ownedLogCallbackReleased:true,forced:false,extra:{native:true}};
  }};
  state.connection=native;
  if(options.native)options.native(native);
  await options.beforeOpen?.(state);
  return native;
 }};
 const envelope=(kind='connection',extra={})=>({sourceId:state.request.sourceId,sessionId:state.connection.descriptor.sessionId,sequence:++state.sequence,receivedMonotonicNs:++state.clock,...(kind==='connection'?{recordType:'ConnectionCallback',scope:'device',record:{state:0,error:0,serialNumber:state.request.selection.serialNumber}}:{recordType:'LogCallback',scope:'sdk-global',record:{level:2,scope:null,message:'native source log'}}),...extra});
 return{host,state,envelope,emit:(kind,extra)=>state.callbacks.push(envelope(kind,extra))};
}
