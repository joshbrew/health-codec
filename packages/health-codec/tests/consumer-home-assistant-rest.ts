import{createHealthApi}from'health-codec/api';import{createHomeAssistantRestClient,createHomeAssistantAuthClient,homeAssistantRestDevice}from'health-codec/local/home-assistant/rest';import type{HomeAssistantHistoryState,HomeAssistantMinimalHistoryState,HomeAssistantRestRaw,HomeAssistantRestSelection}from'health-codec/local/home-assistant/rest';
declare const nativeFetch:typeof fetch&{hostTool():number};
const range={start:'2026-10-01T00:00:00.123456Z',end:'2026-10-01T01:00:00.654321Z'};
async function hints(){const client=createHomeAssistantRestClient({url:'https://ha.example',accessToken:()=> 'host-token',entityIds:['sensor.heart_rate'],targetUserId:'participant',connectionId:'rest',fetch:nativeFetch});const host:number=client.fetch.hostTool();const full=await client.history(range);const row:HomeAssistantHistoryState=full.data[0][0];const unit:unknown=row.attributes.unit_of_measurement;
  // @ts-expect-error Recorder history does not invent current-state context fields.
  row.context.user_id;
  const compact=await client.history({...range,minimalResponse:true});const native:HomeAssistantHistoryState|HomeAssistantMinimalHistoryState=compact.data[0][0];const possiblyMissing:string|undefined=native.entity_id;void[host,unit,possiblyMissing];
  // @ts-expect-error Native context query and entity filter are mutually exclusive.
  client.logbook({...range,contextId:'context',entityIds:['sensor.heart_rate']});
  // @ts-expect-error REST service catalog is a native array,not the WebSocket object map.
  (await client.getServices()).data.light.turn_on;
  const home=createHealthApi({home:homeAssistantRestDevice({heartRate:'sensor.heart_rate'},{url:'https://ha.example',targetUserId:'participant',connectionId:'home',fetch:nativeFetch})}).device('home');await home.start({accessToken:()=> 'host-owned-token'});const r=await home.getHeartRate({mode:'history',...range,minimalResponse:true});if(r.status==='ok'){const projection:HomeAssistantRestSelection=r.data.heartRate;const bytes:Uint8Array=r.raw.bytes;const target:string=r.raw.source.targetUserId;if(projection.kind==='history'){const record:HomeAssistantHistoryState|HomeAssistantMinimalHistoryState=projection.records[0];void record;}void[bytes,target];}
  const original:number=home.api.connection().client.fetch.hostTool();void original;
  // @ts-expect-error Common requests cannot retarget the host's entity binding.
  home.getHeartRate({mode:'history',...range,entityIds:['sensor.other']});
  // @ts-expect-error Unmapped EEG is absent from this concrete handle.
  home.getEeg();
  const auth=createHomeAssistantAuthClient({url:'https://ha.example',fetch:nativeFetch});const code=await auth.exchangeCode({clientId:'https://app.example/',code:'host-code',codeVerifier:'a'.repeat(43)});const refresh:string=code.data.refresh_token;const next=await auth.refresh({clientId:'https://app.example/',refreshToken:refresh});const access:string=next.data.access_token;
  // @ts-expect-error Refresh response does not fabricate a rotated refresh token.
  next.data.refresh_token;
  void access;await auth.close();await client.close();await home.disconnect();}
void hints;
