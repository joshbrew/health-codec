import {pullDevice} from '../../api/pull.js';
import {healthReading} from '../../api/index.js';
import type {HealthOperationContext} from '../../api/types.js';
import {fields} from './input.js';
import {connectHaply,connectHaplyEvents} from './connection.js';
import {snapshotHaplyOptions} from './connection-options.js';
import type {HaplyFamily,HaplyMonitoringOptions,HaplyEventsOptions,HaplyMonitoringConnection,HaplyEventsConnection,HaplyObservation} from './connection-types.js';
import type {HaplyEvent} from './types.js';
function setup(input:Record<string,never>|undefined){fields(input??{},[]);}
/** Inert selected monitor. Familiar start/activity/stream/profile/status and the exact native connection on .api.
 * No setup request may retarget identity,endpoint,permissions or enable output.
 */
export function haplyDevice<const F extends HaplyFamily>(options:HaplyMonitoringOptions<F>){
  const c=snapshotHaplyOptions(options,'state'),pinned={...options,...c.decode,url:c.url,selection:c.selection} as HaplyMonitoringOptions<F>;
  type Connection=HaplyMonitoringConnection<F>;
  const routes={activity:{read:(connection:Connection)=>connection.read(),select:(reading:HaplyObservation<F>)=>reading.device}};
  const base=pullDevice<Record<string,never>|undefined,Connection,HaplyObservation<F>,typeof routes>({id:'haply',transport:'native',
    async connect(input:Record<string,never>|undefined,signal:AbortSignal){setup(input);const life=c.signal?AbortSignal.any([signal,c.signal]):signal;return connectHaply({...pinned,signal:life});},
    routes,
  });
  return Object.freeze({...base,
    getProfile(request:Record<string,never>|undefined,context:HealthOperationContext<Connection>){setup(request);return healthReading(context.session.profile(),{inventory:context.session.api.inventory,version:context.session.api.versionRaw});},
    /** Complete startup inventory snapshot,not a background refresh or current physical-device scan. */
    getDevices(request:Record<string,never>|undefined,context:HealthOperationContext<Connection>){setup(request);return healthReading(context.session.api.inventory.packet,context.session.api.inventory);},
    commands:Object.freeze({status(request:Record<string,never>|undefined,context:HealthOperationContext<Connection>){setup(request);return context.session.status();}}),
  });
}
/** Independent service-wide event handle;never masquerades as participant-scoped selected-device telemetry. */
export function haplyEventsDevice(options:HaplyEventsOptions){
  const c=snapshotHaplyOptions(options,'events'),pinned={...options,...c.decode,url:c.url,serviceUrl:c.serviceUrl};
  type Connection=HaplyEventsConnection;
  const routes={events:{read:(connection:Connection)=>connection.read(),select:(event:HaplyEvent)=>event.packet}};
  const base=pullDevice<Record<string,never>|undefined,Connection,HaplyEvent,typeof routes>({id:'haply-events',transport:'native',
    async connect(input:Record<string,never>|undefined,signal:AbortSignal){setup(input);const life=c.signal?AbortSignal.any([signal,c.signal]):signal;return connectHaplyEvents({...pinned,signal:life});},
    routes,
  });
  return Object.freeze({...base,
    getProfile(request:Record<string,never>|undefined,context:HealthOperationContext<Connection>){setup(request);return healthReading(context.session.profile(),context.session.api.versionRaw);},
    commands:Object.freeze({status(request:Record<string,never>|undefined,context:HealthOperationContext<Connection>){setup(request);return context.session.status();}}),
  });
}
