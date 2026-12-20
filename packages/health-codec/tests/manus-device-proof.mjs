export async function runDeviceProof({entry,apiEntry,fixture:fixturePath}){
 const {manusDevice,decodeManusNativeRecord}=await import(entry),{createHealthApi,consumeHealthStream}=await import(apiEntry),{fixture,selection,record}=await import(fixturePath);
 const check=(value,message)=>{if(!value)throw Error(message);},f=fixture(),definition=manusDevice({host:f.host,expectedSdkVersion:'3.2.1'}),api=createHealthApi({hands:definition}),hands=api.device('hands');
 check(f.state.opens===0,'inert');await hands.start(selection);const profile=await hands.getProfile();check(profile.status==='ok'&&profile.data.profile.gloves[0].id===42,'profile');
 const reading=await hands.getActivity();check(reading.status==='ok'&&reading.data.activity.stream==='ergonomics'&&reading.raw.value.payload.data.length===2,'selected/native');
 check(reading.data.activity.gloves[0].sample.publishTime.time===18446744073709551615n,'native clock');check(Object.is(reading.data.activity.gloves[0].sample.data.data[0],-0),'native float');
 const result=await consumeHealthStream(hands.stream('activity'),async value=>{check(value.status==='ok'&&value.data.activity.stream==='rawDevices','stream');return false;});check(result.readings===1,'callback');
 const frame=decodeManusNativeRecord(record('gestures'));check(frame.data.payload.sets.length===2&&frame.data.payload.sets[0].chunks.length===2,'full chunks');
 await api.close();check(definition.api.lastCloseResult.native.physicalConfirmation==='not-reported','close');check(f.state.closes===1,'once');
 return {commonDataWorkflow:true,selectedGloves:true,typedNativeEnvelopes:true,awaitedCallbacks:true,sharedReader:true,canonicalNativeClock:true,hostSdkInstalled:false,physicalOutput:false};
}
