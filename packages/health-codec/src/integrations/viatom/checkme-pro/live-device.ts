import{checkmeStreamDevice,type CheckmeStreamMapping}from"../checkme/stream-device.js";
import{createViatomCheckmeProLive,snapshotProLive}from"./live-native.js";
import type{ViatomCheckmeProLiveOptions}from"./live-types.js";
/** Passive Pro live ECG125Hz/pulse/vital/event getters. Each consumes one shared exclusive stream cursor;profile reads never consume. */
export function viatomCheckmeProLiveDevice<const M extends CheckmeStreamMapping>(
  mapping:M&Record<Exclude<keyof M,keyof CheckmeStreamMapping>,never>,input:Omit<ViatomCheckmeProLiveOptions,"signal">,
){
  const o=snapshotProLive(input);
  return checkmeStreamDevice(mapping,{id:"viatom:checkme-pro-live",eventSystem:"viatom/checkme-pro-live",clockPrefix:"viatom-checkme-pro-live",profileKind:"checkme-pro-live-profile",source:o.source,connect:signal=>createViatomCheckmeProLive({...o,signal})});
}
