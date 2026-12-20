import {createNightscoutProvider,createNightscoutSession,createNightscoutDataClient,createNightscoutFileClient,nightscoutCollections} from 'health-codec/cloud/nightscout';
import {createNightscoutStorageStream} from 'health-codec/cloud/nightscout-storage';
import type {NightscoutSocket, NightscoutStorageChange} from 'health-codec/cloud/nightscout-storage';
import type {CloudContext,CloudProvider} from 'health-codec/cloud';
declare const request:CloudContext['request'];
declare const socket:NightscoutSocket;
const provider:CloudProvider=createNightscoutProvider({serverUrl:'https://example.invalid/nightscout',collections:['entries','profile']});
const session=createNightscoutSession({serverUrl:'https://example.invalid/nightscout',accessToken:'host-read-token'});
const api=createNightscoutDataClient({request,session});
void api.search('entries',{filters:[{field:'sgv',operator:'gte',value:0}]});void api.get('profile','uuid');void api.history('food',123);
void api.legacy.read('activity');void api.derived.summary();
const files=createNightscoutFileClient({request,session,requestBytes:async()=>({bytes:new Uint8Array(),contentType:'text/csv'})});
void files.download('entries','csv');void files.get('profile','uuid','xml');void files.history('treatments',123,'csv');
const stream=createNightscoutStorageStream({serverUrl:session.serverUrl,accessToken:'host-read-token',targetUserId:'participant',collections:nightscoutCollections,socketFactory:()=>socket,onChange(change:NightscoutStorageChange){const key:string=change.identifier;void key;},onReconcile(){},onError(error){const code:string=error.code;void code;}});
void provider;void stream;
// @ts-expect-error Settings are administrative configuration, not this data interface.
void api.search('settings');
// @ts-expect-error No arbitrary MongoDB/regex code operators.
void api.search('entries',{filters:[{field:'sgv',operator:'re',value:'.*'}]});
// @ts-expect-error No treatment/control writes.
void api.create('treatments',{});
