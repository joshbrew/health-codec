import {actronikaServerModule} from 'health-codec-node/actronika/server';
import type {ActronikaServerDefinitions} from 'health-codec-node/actronika/server';
import type {RemoteHealthApi} from 'health-codec/api/remote';
import type {ActronikaHost,ActronikaEvent,ActronikaConnection,ActronikaDescriptor} from 'health-codec/local/actronika';
interface Native extends ActronikaConnection{readonly descriptor:ActronikaDescriptor&{readonly providerVersion:string}}
type Provider=ActronikaHost<Native,{inspect():boolean},ActronikaEvent&{readonly nativeTick:bigint}>;
const registry=actronikaServerModule({providerModule:'file:///trusted/provider.mjs',resourceId:'native-sdk',sourceId:'owned-host',selection:{serialNumber:1234,outputType:2,deviceType:17826049},sdkGlobalLogAudience:[{subject:'operator',targetUserId:'participant'}]});
declare const remote:RemoteHealthApi<ActronikaServerDefinitions<Provider,true>>;
async function hints(){
 const vest=await remote.start('vest'),status=await vest.command('status');
 if(status.status==='ok'){
  const version:string=status.data.descriptor.providerVersion;
  const tick:bigint|undefined=status.data.lastConnectionEvent?.nativeTick;
  const nativeError:number|undefined=status.data.lastConnectionEvent?.record.error;
  void[version,tick,nativeError];
 }
 const event=await vest.getEvents();if(event.status==='ok'&&event.data.events.recordType==='LogCallback'){const message:string|null=event.raw.recordType==='LogCallback'?event.raw.record.message:null;void message;}
 // @ts-expect-error Native API is local;only read-only status is allowlisted.
 vest.api;
 // @ts-expect-error Output commands are absent from the server schema.
 vest.command('play',{});
 // @ts-expect-error Read-only status cannot retarget a source or select global logs.
 vest.command('status',{logs:true});
}
// @ts-expect-error Server-level local device bounds cannot override SDK-global log policy.
actronikaServerModule({providerModule:'file:///trusted/provider.mjs',resourceId:'sdk',sourceId:'owned-host',selection:{serialNumber:1234,outputType:2,deviceType:17826049},device:{logs:true}});
void[registry,hints];
