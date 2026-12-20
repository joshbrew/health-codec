export const ids=['sensor.heart_rate','sensor.temperature','sensor.absent'];
export const compressed=(s='0',a={unit_of_measurement:'bpm',future:{zero:0,nullable:null}},c={id:'c1',parent_id:'parent',user_id:'owner'},lc=1700000000.123456)=>({s,a,c,lc});
export const initial=()=>({a:{[ids[0]]:compressed(),[ids[1]]:compressed('unknown',{unit_of_measurement:'°C'},'ctx',0)}});
export const user={id:'owner',name:null,is_owner:true,is_admin:true,credentials:[{auth_provider_type:'homeassistant',auth_provider_id:null}],mfa_modules:[{id:'totp',name:'Authenticator',enabled:false}],future:{kept:true}};
/** Text-only HA wire peer;no network or SDK. Explicit toggles are test failure injection,not product options. */
export function homeFixture(settings={}){
  const sockets=[],commands=[],errors=[];
  const fixture={sockets,commands,errors,options:{url:'ws://localhost:8123',allowInsecureLocal:true,accessToken:()=> 'fixture-only-token',targetUserId:'participant',connectionId:'ha-test',entityIds:ids,clock:()=>0,operationTimeoutMs:100,closeTimeoutMs:20,socketFactory(){
    const listeners=new Map();let subscription=0;
    const socket={readyState:1,bufferedAmount:0,hostTool:()=>42,
      addEventListener(type,listener){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(listener);},
      removeEventListener(type,listener){listeners.get(type)?.delete(listener);},
      emit(type,event){for(const fn of [...listeners.get(type)??[]])fn(event);},
      wire(value){socket.emit('message',{data:typeof value==='string'?value:JSON.stringify(value)});},
      update(value){socket.wire({id:subscription,type:'event',event:value});},
      send(text){const m=JSON.parse(text);commands.push(m);if(settings.throwSend)throw Error('private transport details');queueMicrotask(()=>{
        if(m.type==='auth'){if(!settings.noAuth)socket.wire(settings.badAuth?{type:'auth_invalid',message:'secret native detail'}:{type:'auth_ok',ha_version:'2026.10.0'});return;}
        if(settings.intercept?.(m,socket)===true)return;
        if(m.type==='subscribe_entities'){subscription=m.id;const event=()=>{if(!settings.noInitial)socket.update(settings.initial??{a:Object.fromEntries(Object.entries(initial().a).filter(([id])=>m.entity_ids.includes(id)))});};if(settings.eventBeforeAck)event();if(!settings.noAck)socket.wire({id:m.id,type:'result',success:true,result:null});if(!settings.eventBeforeAck)event();return;}
        if(m.type==='unsubscribe_events'){if(!settings.noUnsubscribeAck)socket.wire({id:m.id,type:'result',success:!settings.denyUnsubscribe,result:null,error:{code:'unauthorized'}});return;}
        if(m.type==='ping'){socket.wire({id:m.id,type:'pong'});return;}
        const result=m.type==='auth/current_user'?user:m.type==='get_config'?{version:'2026.10.0',time_zone:'UTC',components:[],unit_system:{temperature:'°C'}}:m.type==='get_states'?[{entity_id:ids[0],state:'0',attributes:{unit_of_measurement:'bpm'},last_changed:'2026-11-02T00:00:00+00:00',last_updated:'2026-11-02T00:00:00+00:00',context:{id:'c',parent_id:null,user_id:null},future:0}]:{};
        socket.wire({id:m.id,type:'result',success:true,result});
      });},
      close(){commands.push({type:'socket-close'});if(!settings.stuckClose){socket.readyState=3;queueMicrotask(()=>socket.emit('close',{}));}},listeners};
    sockets.push(socket);queueMicrotask(()=>socket.wire({type:'auth_required',ha_version:'2026.10.0'}));return socket;
  }}};return fixture;
}
