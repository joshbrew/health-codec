import {createSource}from"../../../core/index.js";
import {ViatomError,viatomGatt}from"../types.js";
import {viatomBound}from"../codec.js";
import {createCheckme43Stream}from"../checkme/stream-native.js";
import {proLivePolicy,decodeViatomCheckmeProLive}from"./live-codec.js";
import type {ViatomCheckmeProLiveOptions,ViatomCheckmeProLiveConnection}from"./live-types.js";
export const viatomCheckmeProLiveGatt=viatomGatt.oxy;
/** Private shared factory snapshot;selected-device identity only,not INFO/serial authentication. */
export function snapshotProLive(input:ViatomCheckmeProLiveOptions){
  const p=proLivePolicy(input);
  if(input.startup!=="passive"||typeof input.expectedDeviceId!=="string"||!input.expectedDeviceId||input.expectedDeviceId.length>256||[input.device,input.openLink].filter(Boolean).length!==1)throw new ViatomError("input");
  viatomBound(input.timeoutMs??5000,1,300000);viatomBound(input.closeTimeoutMs??2000,1,30000);viatomBound(input.maxBufferedFrames??8,1,64);viatomBound(input.maxChunkBytes??16384,1,65536);
  return {...input,...p,source:createSource({...input.source,deviceId:input.expectedDeviceId})};
}
/** Passive Pro stream on the canonical43-byte bounded engine. No start/stop/query/INFO/file methods are exposed or written. */
export function createViatomCheckmeProLive(input:ViatomCheckmeProLiveOptions):ViatomCheckmeProLiveConnection{
  const o=snapshotProLive(input),c=createCheckme43Stream({...o,sampleRateHz:125},"checkme-pro-live",raw=>decodeViatomCheckmeProLive(raw,o));
  return Object.freeze({ready:c.ready,get closed(){return c.closed;},read:()=>c.read(),metadata:()=>({...c.metadata(),startup:"passive" as const,readyScope:"subscribed" as const,controls:"not-established" as const}),stats:()=>c.stats(),close:()=>c.close()});
}
