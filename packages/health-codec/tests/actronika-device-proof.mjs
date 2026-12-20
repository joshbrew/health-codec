export async function runActronikaDeviceProof({entry='health-codec/local/actronika',apiEntry='health-codec/api',fixture=new URL('./fixtures/actronika-device.mjs',import.meta.url).href}={}){
 const {actronikaDevice}=await import(entry),{createHealthApi}=await import(apiEntry),{hostFixture,selection}=await import(fixture);
 const check=(v)=>{if(!v)throw Error('Actronika passive host proof failed');};
 const f=hostFixture(),definition=actronikaDevice({host:f.host,sourceId:'proof-host',selection,logs:true});check(f.state.opens===0);
 const api=createHealthApi({vest:definition});let device;
 try{
  device=await api.start('vest');check(device.api.native===f.host.api&&device.api.connection()===f.state.connection&&device.api.connection().nativeMethod().exact);
  const p=await device.getProfile();check(p.status==='ok'&&p.data.profile.sdkVersion==='1.6.1'&&p.data.profile.device.serialNumber===1234);
  const raw=f.envelope('connection',{extra:{view:new Uint8Array([7,9])}}),sent=f.state.callbacks.push(raw);raw.extra.view[0]=99;
  const r=await device.getEvents();await sent;check(r.status==='ok'&&r.raw===r.data.events&&r.raw.extra.view[0]===7&&device.api.lastConnectionEvent===r.raw);
  const stream=device.stream('events');let released=false;const log=f.emit('log').then(()=>released=true);const next=await stream.next();check(next.value.data.events.scope==='sdk-global'&&!released&&next.value.data.events.record.scope===null);await stream.return();await log;check(released);
  const status=await device.command('status');check(status.status==='ok'&&status.data.lastConnectionEvent===r.raw&&status.data.lastSequence===2&&status.data.closed===false);
 }finally{await api.close();}
 check(device.api.lastCloseResult.forced===false&&device.api.lastCloseResult.native.callbacksDrained&&device.api.lastFailure===undefined&&f.state.closes===1);
 return {commonPassiveDevice:true,pinnedIdentity:true,sdkGlobalLogScope:true,awaitedCredit:true,exactNativeTools:true,ownedRaw:true,cleanCleanup:true,simulatedHostOnly:true,sdkLoaded:false,physicalOutput:false};
}
