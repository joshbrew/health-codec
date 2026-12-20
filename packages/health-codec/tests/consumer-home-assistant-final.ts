import{connectHomeAssistant}from'health-codec/local/home-assistant';import type{HomeAssistantCallbacks}from'health-codec/local/home-assistant';import{createHomeAssistantRestClient}from'health-codec/local/home-assistant/rest';
declare const accessToken:string;
const callbacks:HomeAssistantCallbacks={filter:batch=>batch.observations.some(o=>o.entityId==='sensor.heart_rate'),push:async batch=>{const clock:number=batch.observations[0].receivedTimeMs;const id:string|undefined=batch.observations[0].entity?.context.id;void[clock,id];},fail:error=>{const code:string=error.code;void code;}};
// @ts-expect-error Native filter is a synchronous predicate,not an asynchronous producer.
const bad:HomeAssistantCallbacks={filter:async()=>true};
async function hints(){const c=await connectHomeAssistant({url:'https://ha.example',accessToken,targetUserId:'participant',connectionId:'home',entityIds:['sensor.heart_rate']},callbacks);const raw:string=c.entity('sensor.heart_rate').frame.text;void raw;
  // @ts-expect-error One canonical native .api vocabulary;no fabricated specific alias.
  c.specific;
  const rest=createHomeAssistantRestClient({url:'https://ha.example',accessToken,targetUserId:'participant',connectionId:'history',entityIds:['sensor.heart_rate']});const h=await rest.history({start:'2026-10-01T00:00:00Z',end:'2026-10-02T00:00:00Z',minimalResponse:true});const parent:string=h.raw.source.targetUserId;const maybe:string|undefined=h.data[0][0].entity_id;void[parent,maybe];await c.close();await rest.close();}
void[hints,bad];
