import{runningFixture,runningSetup}from'./samsung-running-fixture.mjs';
export async function proveSamsungRunning(importSource,importApi,fixture){
 if(fixture.synthetic!==true)throw Error('Expected synthetic native fixture');
 const{createWearClient,samsungRunningDevice}=await importSource(),{createHealthApi}=await importApi();
 const h=runningFixture(fixture.page),d=createHealthApi({watch:samsungRunningDevice(createWearClient(h.bridge))}).device('watch');
 if(h.calls.length)throw Error('Import/construction caused I/O');await d.start(runningSetup);
 if(h.calls.some(x=>x.request.op==='exercise'))throw Error('Setup started exercise');
 await d.command('beginRunning');const timestampsEpochMs=Array.from({length:200},(_,i)=>1000n+BigInt(Math.floor(i/2)));
 const feed=await d.command('feedCadence',{clock:'watch-system-epoch-ms',values:Array(200).fill(120.25),timestampsEpochMs});if(feed.status!=='ok')throw Error('Cadence command failed');
 await d.command('finishRunning');if(h.calls.some(x=>x.request.op==='stop'))throw Error('Finish disconnected too early');
 const result=await d.getActivity();if(result.status!=='ok'||result.data.activity!==result.raw||result.raw.channels[0].values[0]!==450.5||result.raw.channels[0].unit!=='mL'||result.raw.extras[0].STATUS!==0||result.raw.timestamps[0]!==9223372036854775000n)throw Error('Final native result changed');
 if(d.api.connection().exercise.phase!=='result-ready')throw Error('Missing terminal state');
 await d.disconnect();if(d.api.lastCloseResult.discardedQueuedSamples!==0||h.calls.filter(x=>x.request.op==='stop').length!==1)throw Error('Invalid close');
 const commands=h.calls.filter(x=>x.request.op==='exercise');if(commands.some((c,i)=>c.request.commandIndex!==i)||commands[1].request.command.values.length!==200)throw Error('Command sequence changed');
 return {syntheticNativeFinalResult:true,nativeMilliliters:true,nativeStatus:true,exactBigintClock:true,maxCadenceSamples:200,explicitExerciseWorkflow:true,finishRetainsListener:true,commonTypedGetters:true,cleanClose:true,proprietarySdkLoaded:false,healthServicesBackendInstalled:false,physicalSamsung:false};
}
