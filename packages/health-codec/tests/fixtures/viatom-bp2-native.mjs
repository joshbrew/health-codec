import{fixture,gattFixture}from"./viatom.mjs";
import{bp2Payload,bp2Options}from"./viatom-bp2.mjs";
export const bp2Pins={serial:"SYNTHETIC",branch:"SYNTH001",firmware:[1,0,5,0],deviceType:4};
export function bp2Native({respond,payload=bp2Payload(),...other}={}){
 const f=fixture("bp2",{...other,respond:r=>{const custom=respond?.(r);if(custom!==undefined)return custom;return r.command===8?payload:r.command===6?payload.slice(0,9):undefined;}});
 return{...f,options:{profile:bp2Options.profile,source:f.options.source,expectedDeviceId:f.options.expectedDeviceId,expectedInfo:structuredClone(bp2Pins),responseStatus:1,responseCounter:"echo-request",openLink:f.options.openLink,timeoutMs:100,closeTimeoutMs:100}};
}
export function bp2Gatt(protocol,options={}){
 const peer=bp2Native(options),g=gattFixture("bp2",protocol,{peer}),{openLink,...rest}=peer.options;
 return{...g,options:{...rest,device:g.device}};
}
