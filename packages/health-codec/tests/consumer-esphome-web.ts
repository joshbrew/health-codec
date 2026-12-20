import{createHealthApi}from'health-codec/api';import{createEsphomeWebClient,esphomeWebDevice,esphomeWebBasicAuthorization}from'health-codec/local/esphome/web';import type{EsphomeWebState}from'health-codec/local/esphome/web';declare const nativeFetch:typeof fetch&{hostTool():number};
async function hints(){const client=createEsphomeWebClient({pulse:{domain:'sensor',name:'Pulse'},setpoint:{domain:'number',name:'Setpoint'},hvac:{domain:'climate',name:'Room'},trigger:{domain:'button',name:'Button'}},{url:'https://node.example',targetUserId:'participant',connectionId:'node',fetch:nativeFetch});const pulse=await client.getEntity('pulse'),value:number|null=pulse.data.value;const text:string=(await client.getEntity('setpoint')).data.value;const current:string|undefined=(await client.getEntity('hvac')).data.current_temperature;const full:EsphomeWebState<'sensor'>=pulse.data;void[value,text,current,full];
  // @ts-expect-error Stateless buttons do not acquire a fabricated measurement value.
  (await client.getEntity('trigger')).data.value;
  // @ts-expect-error No write/actuation method is advertised by this selected read route.
  client.turnOn('pulse');
  // @ts-expect-error Only configured native entity keys are valid.
  client.getEntity('other');
  const node=createHealthApi({node:esphomeWebDevice({heartRate:{domain:'sensor',name:'Pulse'},sleep:{domain:'text_sensor',name:'Sleep'}},{url:'https://node.example',targetUserId:'participant',connectionId:'common',fetch:nativeFetch})}).device('node');await node.start({authorization:esphomeWebBasicAuthorization('host-user','host-password')});const r=await node.getHeartRate({detail:'all'});if(r.status==='ok'){const n:number|null=r.data.heartRate.value;const clock:number=r.raw.receivedTimeMs;void[n,clock];}const tool:number=node.api.connection().client.fetch.hostTool();const selected=await node.api.connection().client.getEntity('heartRate');const n:number|null=selected.data.value;void[tool,n];
  // @ts-expect-error Unmapped EEG is absent from this concrete handle.
  node.getEeg();
  // @ts-expect-error Native entity keys retain the same literal host selection.
  node.api.connection().client.getEntity('unknown');
  // @ts-expect-error Common setup cannot retarget the configured node.
  node.start({url:'https://another.example'});
  const p=await node.getProfile();if(p.status==='ok'){const s:string=p.data.profile.sleep.data.value;void s;}await node.disconnect();await client.close();}
void hints;
