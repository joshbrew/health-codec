import {createRideWithGpsProvider,createRideWithGpsDataClient,createRideWithGpsFileClient,verifyRideWithGpsWebhook,rideWithGpsTrackUnits} from 'health-codec/cloud/ridewithgps';
import type {RideWithGpsOperation,RideWithGpsParameters} from 'health-codec/cloud/ridewithgps';
import type {CloudContext,Json} from 'health-codec/cloud';
import {createHealthApi} from 'health-codec/api';
import {rideWithGpsDevice} from 'health-codec/api/sources';
declare const request:CloudContext['request'];
const provider=createRideWithGpsProvider({authentication:{kind:'personal-token',apiKey:'synthetic'},organizationContent:true});
const client=createRideWithGpsDataClient({request,authentication:{kind:'oauth2',accessToken:'synthetic'},providerUserId:'1'});
const key:RideWithGpsOperation='getTrip',params:RideWithGpsParameters['getTrip']={id:'9007199254740993'};
const data:Promise<Json>=client.trips.get('9007199254740993');void client.read(key,params);void client.routes.list({page:1,page_size:50,archived:'true'});void client.sync('1970-01-01','routes,trips');
// @ts-expect-error no remote writes in this read registry
void client.read('updateTrip',{id:1});
// @ts-expect-error no arbitrary user selector in own collection reads
void client.read('listTrips',{user_id:7});
// @ts-expect-error formats are a fixed documented union
void client.read('downloadTrip',{id:1,format:'exe'});
const files=createRideWithGpsFileClient({request,authentication:{kind:'basic',apiKey:'synthetic',authToken:'synthetic'},providerUserId:'1',requestBytes:async()=>({bytes:new Uint8Array(),contentType:'application/fit'})});void files.download('trip',1,'fit');
void verifyRideWithGpsWebhook({body:new Uint8Array(),headers:{},apiKey:'synthetic',clientSecret:'synthetic'});void rideWithGpsTrackUnits;void provider;void data;
const cycling=createHealthApi({cycling:rideWithGpsDevice(client)}).device('cycling');
void cycling.getActivity({page:1}).then(result=>{if(result.status==='ok'){
  const trips=result.data.activity.trips;void trips;
}});
void cycling.api.routes.polyline(1);
// @ts-expect-error Own collection queries do not take an arbitrary remote user selector.
cycling.getActivity({user_id:3});
