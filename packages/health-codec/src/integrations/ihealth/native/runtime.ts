import{IHealthSdkError}from'./types.js';import type{IHealthSdkModel,IHealthSdkPlatform,IHealthSdkEmitter,IHealthSdkLoader,IHealthSdkRuntime}from'./types.js';
/** Current selected native module/event contracts,pinned to vendor commit2bd39df. No automatic aliases for other models or historical JS wrapper APIs. */
export const iHealthSdkModels=Object.freeze({
 BP3L:Object.freeze({module:'BP3LModule',profile:'BPProfileModule',androidEvent:'event_notify_bp3l',iosEvent:'BP3L.MODULE.NOTIFY'}),
 BP5S:Object.freeze({module:'BP5SModule',profile:'BPProfileModule',androidEvent:'event_notify_bp5s',iosEvent:'BP5S.MODULE.NOTIFY'}),
 HS2:Object.freeze({module:'HS2Module',profile:'HSProfileModule',androidEvent:'event_notify_hs2',iosEvent:'HS2.MODULE.NOTIFY'}),
 PO3:Object.freeze({module:'PO3Module',profile:'POProfileModule',androidEvent:'event_notify_po3',iosEvent:'event_notify_po3'}),
});
export function iHealthSdkModel(model:IHealthSdkModel){if(!Object.hasOwn(iHealthSdkModels,model))throw new IHealthSdkError('input');return iHealthSdkModels[model];}
/** Inert,optional React Native binding. getModule resolves actual NativeModules/TurboModules only when a device starts.
 * createEmitter should construct new NativeEventEmitter(nativeModule) then;the emitter owns add/remove listener accounting.
 * Do not pass vendor JS forwarding wrappers:some pre-register listeners,provide aliases or silently no-op if native linkage is missing.
 */
export function createIHealthSdkRuntime(options:{readonly platform:IHealthSdkPlatform;readonly getModule:(name:string)=>unknown;readonly createEmitter:(nativeModule:object)=>IHealthSdkEmitter}):IHealthSdkLoader{
 const{platform,getModule,createEmitter}=options;if(!['ios','android'].includes(platform)||typeof getModule!=='function'||typeof createEmitter!=='function')throw new IHealthSdkError('input');
 return(model)=>{const selected=iHealthSdkModel(model),manager=getModule('iHealthDeviceManagerModule'),module=getModule(selected.module),p=getModule(selected.profile)as Record<string,unknown>&{getConstants?:()=>Record<string,unknown>};
  if(!manager||!module||!p)throw new IHealthSdkError('native');const profile=typeof p.getConstants==='function'?p.getConstants():p;
  return{platform,manager,module,profile,managerEvents:createEmitter(manager as object),deviceEvents:createEmitter(module as object)}as IHealthSdkRuntime;
 };
}
