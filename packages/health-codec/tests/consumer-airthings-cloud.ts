import{createAirthingsConsumerClient,airthingsConsumerDevice,createAirthingsConsumerProvider,fetchAirthingsCredentials}from'health-codec/cloud/airthings-consumer';import{createAirthingsBusinessClient,airthingsBusinessDevice,createAirthingsBusinessProvider}from'health-codec/cloud/airthings-business';import type{CloudContext,CloudProvider}from'health-codec/cloud';import{createHealthApi}from'health-codec/api';
declare const context:CloudContext;
const discovery=createAirthingsConsumerClient({request:context.request,accessToken:'host-secret'});
discovery.accounts();
// @ts-expect-error Select an account before sensor/device methods become available.
discovery.sensors();
async function hints(){const o={request:context.request,accessToken:'host-secret',accountId:'observed-account'},consumer=createAirthingsConsumerClient(o),business=createAirthingsBusinessClient(o);const response=await consumer.sensors({sn:['2930123456'],unit:'metric'});const nullable:string|null|undefined=response.results?.[0].recorded;const sensor:number|undefined=response.results?.[0].sensors?.[0]?.value;void[nullable,sensor];
  const native=await business.segmentSamples({segmentId:'observed-segment',start:'2026-01-01T00:00:00Z',pageSize:5000});const values:readonly(number|null)[]|null|undefined=native.data.temp;void values;await business.segmentHourlyRadon({segmentId:'s',radonUnit:'bq'});await business.ventilation({serialNumber:'s',lengthUnit:'m'});
  // @ts-expect-error Account is pinned by the native client,not query callers.
  business.latestSamples({serialNumber:'s',accountId:'other'});
  // @ts-expect-error Invalid native measurement system.
  business.latestSamples({serialNumber:'s',measurementSystem:'metric'});
  // @ts-expect-error No inferred Consumer history endpoint.
  consumer.history();
  // @ts-expect-error Conflicting Renew write contract is not exposed as actuation.
  consumer.setRemoteControl({mode:'BOOST'});
  const room=createHealthApi({room:airthingsConsumerDevice(consumer,'2930123456',{temperature:'observed-temp-type',pressure:'observed-pressure-type'})}).device('room');await room.start();const r=await room.getTemperature();if(r.status==='ok'){const raw:typeof response=r.raw;void raw;}const tools=room.api;await tools.remoteControlState('2930123456');
  const b=createHealthApi({b:airthingsBusinessDevice(business,'2930123456')}).device('b');await b.start();const p=await b.getPressure();if(p.status==='ok'){const v:number|null|undefined=p.data.pressure.value;void v;}await b.api.latestBattery({serialNumber:'2930123456'});
  const cp=createAirthingsConsumerProvider({accountId:'observed-account',serialNumbers:['2930123456']});const page=await cp.fetchPage({...context,metric:'current',cursor:null});const units:'metric'|'imperial'|undefined=page.records[0].data?.unit;void units;
  const bp=createAirthingsBusinessProvider({accountId:'observed-account',feeds:[{metric:'radon',serialNumber:'2930123456',collection:'hourlyRadon',historyStartMs:0}]});const history=await bp.fetchPage({...context,metric:'radon',cursor:null});const raw=history.records[0].data?.response;void raw;
  const provider:CloudProvider={...cp,refreshWithoutToken:true};void provider;const credential=await fetchAirthingsCredentials('consumer',{clientId:'host-id',clientSecret:'host-secret'});const token:string=credential.accessToken;void token;await room.disconnect();await b.disconnect();}
void hints;

