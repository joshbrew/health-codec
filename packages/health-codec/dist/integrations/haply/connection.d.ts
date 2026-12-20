import type { HaplyMonitoringOptions, HaplyEventsOptions, HaplyFamily, HaplyMonitoringConnection, HaplyEventsConnection } from './connection-types.js';
export declare function connectHaply<const F extends HaplyFamily>(options: HaplyMonitoringOptions<F>): Promise<HaplyMonitoringConnection<F>>;
export declare function connectHaplyEvents(options: HaplyEventsOptions): Promise<HaplyEventsConnection>;
