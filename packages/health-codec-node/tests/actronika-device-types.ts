import {actronikaDevice} from 'health-codec/local/actronika';
import type {ActronikaHost,ActronikaConnection,ActronikaDescriptor,ActronikaSdkApi,ActronikaEvent,ActronikaNativeClose} from 'health-codec/local/actronika';
import {createHealthApi} from 'health-codec/api';
import type {RemoteHealthApi} from 'health-codec/api/remote';
interface Native extends ActronikaConnection{
 readonly descriptor:ActronikaDescriptor&{readonly driver:{readonly version:string}};
 nativeMethod():{readonly exact:true};
 close():Promise<ActronikaNativeClose&{readonly driverReceipt:string}>;
}
declare const host:ActronikaHost<Native,ActronikaSdkApi&{inspect():{original:true}},ActronikaEvent&{readonly nativeTick:bigint}>;
const selection={serialNumber:123,outputType:2,deviceType:17826049}as const;
const plain=actronikaDevice({host,sourceId:'native',selection}),logged=actronikaDevice({host,sourceId:'native',selection,logs:true});
const api=createHealthApi({plain,logged});
async function hints(){
 const vest=await api.start('plain'),r=await vest.getEvents();
 if(r.status==='ok'){
  const type:'ConnectionCallback'=r.data.events.recordType;
  const tick:bigint=r.raw.nativeTick,serial:number=r.data.events.record.serialNumber;
  // @ts-expect-error Logging is not requested by this literal definition.
  r.data.events.record.message;
  void[type,tick,serial];
 }
 const p=await vest.getProfile();if(p.status==='ok'){const version:string=p.data.profile.driver.version;void version;}
 const original:true=vest.api.native.inspect().original;
 const sdkStatus:number=vest.api.native.ski_stopAll(1);
 const exact:true=vest.api.connection().nativeMethod().exact;
 const close=vest.api.lastCloseResult;if(close?.status==='reported'){const native:string=close.native.driverReceipt;void native;}
 const cache=vest.api.lastConnectionEvent;if(cache){const tick:bigint=cache.nativeTick;void tick;}
 const status=await vest.command('status');if(status.status==='ok'){
  const version:string=status.data.descriptor.driver.version;
  const tick:bigint|undefined=status.data.lastConnectionEvent?.nativeTick;
  const receipt:string|undefined=status.data.cleanup?.status==='reported'?status.data.cleanup.native.driverReceipt:undefined;
  void[version,tick,receipt];
 }
 const logs=await api.device('logged').getEvents();if(logs.status==='ok'&&logs.data.events.recordType==='LogCallback'){
  const scope:'sdk-global'=logs.data.events.scope,message:string|null=logs.data.events.record.message;void[scope,message];
 }
 void[original,sdkStatus,exact];
}
declare const remote:RemoteHealthApi<{plain:typeof plain;logged:typeof logged}>;
async function remoteHints(){const d=await remote.start('logged'),r=await d.getEvents();if(r.status==='ok'){const tick:bigint=r.raw.nativeTick;void tick;}
 // @ts-expect-error Native SDK pointers/tools stay local to the host.
 d.api;
}
// @ts-expect-error Automatic transport selection is not a pinned common device setup.
actronikaDevice({host,sourceId:'native',selection:{...selection,outputType:0}});
// @ts-expect-error The only common command is read-only status;no actuator commands are introduced.
plain.commands.play;
// @ts-expect-error Setup cannot replace factory-selected identity.
api.start('plain',{selection});
void[hints,remoteHints];
