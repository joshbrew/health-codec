import{checkmeStreamDevice,type CheckmeStreamMapping}from"../checkme/stream-device.js";
import{createViatomCheckmeMonitor,snapshotCheckmeMonitor}from"./native.js";
import type{ViatomCheckmeMonitorOptions}from"./types.js";
/** Monitor25Hz getters/native tools over the shared43-byte projection;raw HR and pulse remain distinct. */
export function viatomCheckmeMonitorDevice<const M extends CheckmeStreamMapping>(
  mapping:M&Record<Exclude<keyof M,keyof CheckmeStreamMapping>,never>,input:Omit<ViatomCheckmeMonitorOptions,"signal">,
){
  const o=snapshotCheckmeMonitor(input);
  return checkmeStreamDevice(mapping,{id:"viatom:checkme-monitor",eventSystem:"viatom/checkme-monitor",clockPrefix:"viatom-checkme-monitor",profileKind:"checkme-monitor-profile",source:o.source,connect:signal=>createViatomCheckmeMonitor({...o,signal})});
}
