export const testHeadset={id:'EPOCX-SYNTHETIC',status:'connected',connectedBy:'dongle',sensors:['AF3','AF4'],motionSensors:['ACCX','ACCY','ACCZ'],settings:{eegRate:128,eegRes:16,memsRate:64,memsRes:16,mode:'EPOCPLUS'}};
export const streamColumns={eeg:['COUNTER','INTERPOLATED','AF3','AF4','MARKERS'],mot:['COUNTER_MEMS','INTERPOLATED_MEMS','Q0','Q1','Q2','Q3','ACCX','ACCY','ACCZ','MAGX','MAGY','MAGZ'],dev:['Battery','Signal',['AF3','AF4','OVERALL'],'BatteryPercent'],eq:['batteryPercent','overall','sampleRateQuality','AF3','AF4'],pow:['AF3/theta','AF4/alpha'],met:['eng.isActive','eng','attention.isActive','attention'],com:['act','pow'],fac:['eyeAct','uAct','uPow','lAct','lPow'],sys:['event','msg']};
export const streamData={eeg:[0,0,4200,4300,[]],mot:[0,0,1,0,0,0,1,2,3,4,5,6],dev:[4,.9,[4,3,95],80],eq:[80,95,1,4,3],pow:[.5,.8],met:[false,null,true,.7],com:['push',.25],fac:['blink','neutral',0,'smile',.8],sys:['mentalCommand','MC_Started']};
export function createCortexFixture(send,options={}){
  const clone=v=>JSON.parse(JSON.stringify(v)),state={user:'synthetic-user',headset:clone(testHeadset),access:true,token:'synthetic-private-token',session:undefined,requests:[],closedSessions:[],...options};
  const result=(request,value)=>send({jsonrpc:'2.0',id:request.id,result:value});
  const fixture={state,send,result,
    warning(code,message){send({jsonrpc:'2.0',warning:{code,message}});},
    sample(kind,index=0,extra={}){const row=clone(streamData[kind]);if(kind==='eeg'){row[0]=index%128;row[2]+=index;row[3]+=index;}send({sid:state.session.id,time:1700000000+index/(kind==='mot'?64:128),[kind]:row,...extra});},
    handle(request){state.requests.push(request);if(options.intercept?.(request,fixture)===true)return;
      const p=request.params??{};
      switch(request.method){
        case'getCortexInfo':return result(request,{version:'4.8.39',buildDate:'synthetic',buildNumber:'fixture'});
        case'getUserLogin':return result(request,[{username:state.user,currentOSUId:'fixture-os',loggedInOSUId:state.otherOs?'other':'fixture-os'}]);
        case'requestAccess':case'hasAccessRight':return result(request,{accessGranted:state.access,message:'synthetic approval'});
        case'authorize':return result(request,{cortexToken:state.token,...(state.eula?{warning:{code:6,message:'accept EULA'}}:{})});
        case'generateNewToken':state.token='synthetic-renewed-token';return result(request,{cortexToken:state.token});
        case'getUserInformation':return result(request,{username:state.user,firstName:'Synthetic',lastName:'User',licenseAgreement:{accepted:!state.eula}});
        case'queryHeadsets':return result(request,[clone(state.headset)]);
        case'controlDevice':if(p.command==='connect')state.headset.status='connected';return result(request,{message:'synthetic control'});
        case'createSession':state.session={id:'owned-session',owner:state.user,appId:'fixture-app',headset:clone(state.headset),status:p.status==='active'?'activated':'opened',streams:[],recording:false,recordIds:[]};return result(request,clone(state.session));
        case'querySessions':return result(request,[clone(state.session),{...clone(state.session),id:'other-app-session'}]);
        case'updateSession':if(p.status==='close'){state.session.status='closed';state.closedSessions.push(p.session);}else state.session.status='activated';return result(request,clone(state.session));
        case'subscribe':{
          const fail=options.failStreams??[],success=p.streams.filter(s=>!fail.includes(s)).map(streamName=>({streamName,sid:state.session.id,cols:clone(streamColumns[streamName])})),failure=p.streams.filter(s=>fail.includes(s)).map(streamName=>({streamName,code:-32016,message:'fixture unavailable'}));state.session.streams.push(...success.map(s=>s.streamName));result(request,{success,failure});options.afterSubscribe?.(request,fixture);return;
        }
        case'unsubscribe':state.session.streams=state.session.streams.filter(s=>!p.streams.includes(s));return result(request,{success:p.streams.map(streamName=>({streamName})),failure:[]});
        case'createRecord':state.session.recording=true;return result(request,{record:{uuid:'synthetic-record',title:p.title,localOnly:true}});
        case'stopRecord':state.session.recording=false;return result(request,{record:{uuid:'synthetic-record'}});
        case'getCurrentProfile':return result(request,{name:'synthetic-profile',loadedByThisApp:true});
        default:return result(request,{message:'synthetic native result',params:p});
      }
    },
  };return fixture;
}
export class FakeCortexSocket extends EventTarget{
  readyState=1;bufferedAmount=0;closes=0;
  constructor(options={}){super();this.fixture=createCortexFixture(value=>this.emit(value),options);}
  send(text){this.fixture.handle(JSON.parse(text));}
  emit(value){this.dispatchEvent(new MessageEvent('message',{data:typeof value==='string'?value:JSON.stringify(value)}));}
  close(){this.closes++;this.readyState=3;this.dispatchEvent(new Event('close'));}
}
