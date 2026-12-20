import {fixture as dataFixture,copy} from './manus-device.mjs';
import {ManusHostCommandError} from 'health-codec/local/manus';
export function commandFixture(){
 const f=dataFixture(),open=f.host.open,close=f.host.close;
 const state=Object.assign(f.state,{outputs:[],stops:[],statuses:0,intents:new Map(),active:new Map(),lastStops:new Map(),cue:0n});
 const policy={sessionId:17,maxHoldMs:1000,maxPower:.5,gloves:[{id:42,familyType:9,side:1,dongleID:7,netDeviceID:5}]};
 f.host.open=async s=>({...await open(s),haptics:copy(policy)});
 function accept(id,intent){if(intent<=(state.intents.get(id)??0n))throw new ManusHostCommandError('superseded');state.intents.set(id,intent);}
 function stop(id,reason){const active=state.active.get(id);if(!active)return {gloveId:id,cueId:0n,reason,outcome:'idle',attempted:false,identityVerified:false,physicalConfirmation:'not-reported'};
  const receipt={gloveId:id,cueId:active.cueId,reason,outcome:'sdk-zero-dispatched',attempted:true,identityVerified:true,lookupCode:0,sdkCode:0,physicalConfirmation:'not-reported'};state.active.delete(id);state.lastStops.set(id,receipt);return receipt;}
 f.host.haptics={
  async output(request,context){if(context.sessionId!==17)throw Error('session');accept(request.gloveId,context.intent);state.outputs.push({request,context});const replaced=state.active.has(request.gloveId)?stop(request.gloveId,'replaced'):undefined;
   const receipt={gloveId:request.gloveId,cueId:++state.cue,expiresMonotonicNs:100000000n+state.cue,sdkCode:0,accepted:true,powers:[...request.powers],physicalConfirmation:'not-reported',...(replaced?{replaced}:{})};state.active.set(request.gloveId,{gloveId:request.gloveId,cueId:receipt.cueId,expiresMonotonicNs:receipt.expiresMonotonicNs,uncertain:false});return copy(receipt);},
  async stop(id,context){if(context.sessionId!==17)throw Error('session');accept(id,context.intent);state.stops.push({id,context});return copy(stop(id,'explicit'));},
  async status(context){if(context.sessionId!==17)throw Error('session');state.statuses++;return copy({enabled:true,quarantined:false,active:[...state.active.values()],lastStops:[...state.lastStops.values()]});},
 };
 f.host.close=async()=>{for(const id of state.active.keys())stop(id,'close');return {...await close(),haptics:{enabled:true,quarantined:false,active:[],lastStops:copy([...state.lastStops.values()])}};};
 return {...f,policy};
}
