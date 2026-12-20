import { createHealthApi } from 'health-codec/api';
import {homeAssistantDevice,connectHomeAssistant} from 'health-codec/local/home-assistant';
import type {HomeAssistantSocket,HomeAssistantState,HomeAssistantObservation,HomeAssistantBatch,HomeAssistantValue} from 'health-codec/local/home-assistant';
declare const socketFactory:(url:string)=>HomeAssistantSocket&{hostTool():number};
async function hints(){const home=createHealthApi({home:homeAssistantDevice({heartRate:'sensor.heart_rate',temperature:'sensor.temperature'},{url:'https://home.example',targetUserId:'participant',connectionId:'home',socketFactory})}).device('home');await home.start({accessToken:async()=> 'host-owned-token'});const h=await home.getHeartRate();if(h.status==='ok'){const v:HomeAssistantValue=h.data.heartRate;const raw:HomeAssistantObservation=h.raw;const seconds:number|undefined=v.lastChangedSeconds;const maybe:number|undefined=v.value;void[raw,seconds,maybe];}
  const original:number=home.api.connection().socket.hostTool();const states:readonly HomeAssistantState[]=await home.api.connection().getStates();const context:string|null=states[0].context.user_id;void[original,context];
  // @ts-expect-error Only host-mapped sensor getters are present.
  home.getEeg();
  // @ts-expect-error No invented native service-control wrapper in the selected read baseline.
  home.api.connection().callService({});
  // @ts-expect-error Setup cannot retarget selected host URL/entities.
  home.setup({url:'https://other.example'});
  for await(const r of home.stream('heartRate'))if(r.status==='ok'){const raw:HomeAssistantBatch=r.raw;const v:HomeAssistantValue=r.data.heartRate;void[raw,v];break;}
  const profile=await home.getProfile();if(profile.status==='ok'){const cache:HomeAssistantBatch=profile.data.profile;void cache;}await home.disconnect();
  const native=await connectHomeAssistant({url:'https://home.example',accessToken:()=> 'host-token',targetUserId:'participant',connectionId:'native',entityIds:['sensor.heart_rate'],socketFactory});const host:number=native.socket.hostTool();const nullable:string|null=(await native.currentUser()).name;void[host,nullable];await native.close();}
void hints;
