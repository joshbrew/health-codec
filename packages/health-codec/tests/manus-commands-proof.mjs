export async function runCommandsProof({entry,apiEntry,fixture}){
 const {manusDevice}=await import(entry),{createHealthApi}=await import(apiEntry),{commandFixture}=await import(fixture);
 const f=commandFixture(),definition=manusDevice({host:f.host,expectedSdkVersion:'3.2.1'}),api=createHealthApi({hands:definition}),hands=await api.device('hands').start({gloves:[{id:42,familyType:9,side:1}]});
 const check=(v,m)=>{if(!v)throw Error(m);},cue=await hands.command('output',{gloveId:42,holdMs:100,powers:[.1,0,0,0,0]});check(cue.status==='ok'&&cue.data.cueId===1n,'output');check(cue.data.powers[0]===Math.fround(.1),'effective');
 const status=await hands.command('outputStatus');check(status.data.active.length===1,'status');const stopped=await hands.command('stop',{gloveId:42});check(stopped.data.outcome==='sdk-zero-dispatched','stop');check(f.state.stops[0].context.intent===2n,'intent');await api.close();check(definition.api.lastCloseResult.native.haptics.active.length===0,'cleanup');
 return {commonCommandsWorkflow:true,orderedCommandIntents:true,effectiveNativePowers:true,reservedStopBridge:true,simulatedHostOnly:true,physicalOutput:false};
}
