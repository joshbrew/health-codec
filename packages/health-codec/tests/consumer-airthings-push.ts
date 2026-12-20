import{airthingsPublisherDevice,createAirthingsWebhookVerifier,decodeAirthingsWebhook,decodeAirthingsPublisher,airthingsWebhookTypes}from'health-codec/cloud/airthings-push';import type{AirthingsMqttClient,AirthingsPushSample,AirthingsPushMetadata}from'health-codec/cloud/airthings-push';import{createHealthApi}from'health-codec/api';
declare const client:AirthingsMqttClient&{hostTool():number},bytes:Uint8Array;
async function hints(){const o={client,accountId:'a',locationId:'l',serialNumber:'s',targetUserId:'p',connectionId:'c'},room=createHealthApi({room:airthingsPublisherDevice({...o,kind:'sample'})}).device('room');await room.start({});const r=await room.getTemperature();if(r.status==='ok'){const value:number|null|undefined=r.data.temperature.value;const native:AirthingsPushSample=r.raw.message;const original:Uint8Array=r.raw.raw;void[value,native,original];}const host:number=room.api.connection().client.hostTool();void host;
  const hub=createHealthApi({hub:airthingsPublisherDevice({...o,kind:'metadata'})}).device('hub');await hub.start({});const p=await hub.getProfile();if(p.status==='ok'){const native:AirthingsPushMetadata=p.data.profile;const clock:number|string|null|undefined=native.devices?.s?.lastSeen;void clock;}
  // @ts-expect-error Metadata source does not invent a temperature sensor.
  hub.getTemperature();
  // @ts-expect-error Raw Publisher samples do not acquire a fabricated Hub device map.
  decodeAirthingsPublisher('sample',bytes).message.devices;
  const e=decodeAirthingsWebhook(bytes).message;if(e.type===airthingsWebhookTypes.occupancy){const count:number|null|undefined=e.data[0].occupants;void count;}
  const verifier=createAirthingsWebhookVerifier({accountId:'a',source:'https://dashboard.airthings.com/integrations/webhooks/h',serialNumbers:['s'],headerName:'x-test',secret:'host-only-secret-at-least-32-characters',metricsByEventType:{[airthingsWebhookTypes.sample]:['room']}});const hint=await verifier.verify({headers:{},body:bytes});const unsigned:false=hint.signedFreshness;void unsigned;await room.disconnect();await hub.disconnect();}
void hints;
