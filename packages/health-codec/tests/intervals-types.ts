import {createIntervalsProvider,createIntervalsDataClient,createIntervalsFileClient,createIntervalsOAuthClient,intervalsRoutes,parseIntervalsWebhookHints} from 'health-codec/cloud/intervals';
import type {CloudContext,Json} from 'health-codec/cloud';
import type {IntervalsOperation,IntervalsParameters} from 'health-codec/cloud/intervals';
declare const request:CloudContext['request'];
const provider=createIntervalsProvider({authentication:{kind:'api-key'},historyStart:'2020-01-01',streamTypes:['time','raw_watts','latlng']});
const client=createIntervalsDataClient({request,authentication:{kind:'api-key',apiKey:'synthetic'},providerUserId:'i1'});
const key:IntervalsOperation='getActivities',params:IntervalsParameters['getActivities']={ids:['i2','i3'],intervals:true};
const raw:Promise<Json>=client.activities.streams('i2',{types:['time','watts'],includeDefaults:false});
void client.read(key,params);void client.read('getAthleteRoute',{route_id:'9007199254740999',includePath:true});
void client.read('listAthletePowerCurves',{type:'Ride',filters:[{field_id:'indoor',value:false}]});
void client.wellness.list({oldest:'2026-01-01',newest:'2026-01-31'});void client.calendar.get(3);void client.library.workout(4);
// @ts-expect-error writes are not part of the fixed read registry
void client.read('updateActivity',{id:'i2'});
// @ts-expect-error no arbitrary athlete target on own routes
void client.read('listActivities',{id:'i7',oldest:'2026-01-01'});
// @ts-expect-error IDs in bulk read are explicitly an array
void client.read('getActivities',{ids:'i2,i3'});
// @ts-expect-error runtime transport response is mandatory
createIntervalsDataClient({authentication:{kind:'api-key',apiKey:'synthetic'}});
const files=createIntervalsFileClient({request,authentication:{kind:'api-key',apiKey:'synthetic'},providerUserId:'i1',requestBytes:async input=>({bytes:new Uint8Array(Math.min(input.maxResponseBytes,4)),contentType:'application/fit'})});
void files.download('downloadWorkout_1',{eventId:4},'fit');void files.download('getActivityStreams',{id:'i2'},'csv');
void createIntervalsOAuthClient({clientId:'public',redirectUri:'http://localhost:4000/callback'}).exchange({request,code:'synthetic',verifier:'a'.repeat(43)});
void parseIntervalsWebhookHints(new Uint8Array(),{secret:'synthetic',nowMs:0});void provider;void raw;void intervalsRoutes;
