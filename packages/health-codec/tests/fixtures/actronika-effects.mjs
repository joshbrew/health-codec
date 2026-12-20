export function effectProperties(extra={}){
 return{priority:5,volume:100,speed:1,repeatCount:0,repeatDelay:0,playAtTime:0,maxDuration:1,effectBoost:0,overridePatternBoost:false,height:0,heading:720,tilting:-360,frontBackInversion:false,upDownInversion:false,rightLeftInversion:false,frontBackAddition:false,upDownAddition:false,rightLeftAddition:false,...extra};
}
export function effectFixture(options={}){
 const lifetime=new AbortController(),calls=[],state={nextId:1,serial:1234,model:17826049,connectionState:0,closed:false};
 const descriptor={sourceId:'fixture-sdk',sessionId:'selected-session',sdkVersion:'1.6.1',instanceId:7,device:{outputType:2,serialNumber:1234,deviceType:17826049,deviceVersion:'1.3.0'},connectionState:0,logs:false};
 const connection={descriptor,get closed(){return state.closed;},close:async()=>receipt(),extra:()=>42};
 const sdk={extra:()=>99,
  ski_getSkineticSerialNumber(id){calls.push(['serial',id]);return state.serial;},
  ski_getSkineticType(id){calls.push(['model',id]);return state.model;},
  ski_connectionStatus(id){calls.push(['connection',id]);return state.connectionState;},
  ski_playEffect(id,pattern,p){calls.push(['play',id,pattern,p]);return options.play?options.play({state,lifetime,calls,p}):state.nextId++;},
  ski_stopEffect(id,effect,fade){calls.push(['stop',id,effect,fade]);return options.stop?options.stop({state,lifetime,calls,effect,fade}):0;},
  ski_effectState(id,effect){calls.push(['state',id,effect]);return options.effectState??-1;},
 };
 function receipt(extra={}){return{sourceId:descriptor.sourceId,sessionId:descriptor.sessionId,instanceId:descriptor.instanceId,serialNumber:descriptor.device.serialNumber,outputType:descriptor.device.outputType,callbacksDrained:true,disconnected:true,sdkReleased:true,ownedLogCallbackReleased:true,forced:false,...extra};}
 return{sdk,connection,lifetime,calls,state,receipt,options:{sdk,connection,signal:lifetime.signal,...options.controller}};
}
