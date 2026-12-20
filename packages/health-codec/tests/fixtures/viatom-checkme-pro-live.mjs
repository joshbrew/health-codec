import{monitorFrame,monitorNative}from"./viatom-checkme-monitor.mjs";
import{gattFixture}from"./viatom.mjs";
export const proLiveOptions={profile:"checkme-pro-live-a55a43-v1",headerByte3:"preserve"};
export const proLiveFrame=monitorFrame;
export function proLiveNative(options={}){
 const f=monitorNative(options);return{...f,options:{...f.options,...proLiveOptions,source:{...f.options.source,connectionId:"pro-live-session"},startup:"passive"}};
}
export function proLiveGatt(protocol,options={}){
 const f=proLiveNative(options),g=gattFixture("oxy",protocol,{peer:f}),{openLink,...o}=f.options;
 return{...f,device:g.device,options:{...o,device:g.device}};
}
