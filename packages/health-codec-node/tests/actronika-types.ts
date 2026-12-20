import {decodeActronikaRecord,actronikaSdkEnums,createActronikaEffectController} from 'health-codec/local/actronika';
import type {ActronikaConnection,ActronikaEffectStopReceipt} from 'health-codec/local/actronika';
import type {ActronikaSdkApi,ActronikaNativePointer,ActronikaNativeRef,ActronikaNativeConnectionCallback,ActronikaEffectProperties} from 'health-codec/local/actronika';
import {actronikaSdkFunctions} from 'health-codec/local/actronika/catalog';
import './actronika-device-types.js';
declare const api:ActronikaSdkApi,pointer:ActronikaNativePointer,effect:ActronikaEffectProperties;
const native:ActronikaNativeRef<number>={value:0};
const status:number=api.ski_exp_getOutputDeviceInfo(null,'any_API',native,native,native);
const effectId:number=api.ski_playEffect(1,4,effect);
const outPointer:ActronikaNativeRef<ActronikaNativePointer>={value:pointer};api.ski_exp_listAshPresets(outPointer,native);
const cb:ActronikaNativeConnectionCallback=(state,error,serial,userData)=>{const address:ActronikaNativePointer=userData;void[state,error,serial,address];};
const r=decodeActronikaRecord('DeviceInfo',{});const serial:number=r.data.serialNumber;const version:string|null=r.raw.value.deviceVersion;
const settings=decodeActronikaRecord('ExpAudioSettings',{});const channels:number=settings.data.nbStreamChannel;
const log=decodeActronikaRecord('LogCallback',{});const message:string|null=log.data.message;
// @ts-expect-error Record kinds retain their own field hints.
r.data.maxDuration;
// @ts-expect-error Pointer-backed linked nodes are not portable copied-record decoder inputs.
decodeActronikaRecord('CDeviceInfo',{});
// @ts-expect-error Native pointer slots are not arbitrary numbers.
api.ski_setLogCallback(12);
// @ts-expect-error Full native effect shape is required;no implicit playback defaults.
api.ski_playEffect(1,4,{maxDuration:0.2});
const nativeReturn:'int'=actronikaSdkFunctions.ski_exp_getAshPreset.returnType;
const output:2=actronikaSdkEnums.OutputType.E_USB;
void[status,effectId,cb,serial,version,channels,message,nativeReturn,output];

declare const selectedConnection:ActronikaConnection&{nativeOnly():42};
const effects=createActronikaEffectController({sdk:{...api,nativeOnly:()=>42 as const},connection:selectedConnection,signal:new AbortController().signal});
const exactSdk:42=effects.api.nativeOnly();
const exactConnection:42=effects.connection.nativeOnly();
const finite=effects.play({patternId:12,properties:effect});
const finished:Promise<ActronikaEffectStopReceipt>=finite.done;
const nativeState:number|null=finite.stop().native.state;
const physical:false=finite.stop().physicalStopConfirmed;
const storedProperties:ActronikaEffectProperties=finite.properties;
// @ts-expect-error Effects require a concrete acquired native connection,not a device definition.
createActronikaEffectController({sdk:api,connection:{},signal:new AbortController().signal});
// @ts-expect-error No incomplete native effect shape or silent command defaults.
effects.play({patternId:12,properties:{maxDuration:1}});
// @ts-expect-error Output helper cannot retarget a different device through its request.
effects.play({patternId:12,properties:effect,serialNumber:88});
// @ts-expect-error A source duration is in properties,not a second conflicting duration option.
effects.play({patternId:12,properties:effect,duration:100});
void[exactSdk,exactConnection,finished,nativeState,physical,storedProperties];
