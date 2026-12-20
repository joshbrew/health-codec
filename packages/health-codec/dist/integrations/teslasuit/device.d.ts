import type { TeslasuitHost, TeslasuitDeviceOptions, TeslasuitDeviceDefinition, TeslasuitStreams } from './device-types.js';
export { TeslasuitDeviceError } from './device-validation.js';
/** Inert selected passive host. Owned producers are limited to passive sources;BIA can only attach to an external authorized producer.
 * Common getters preserve complete typed envelopes/native output availability. Native API tools remain exact and local.
 */
export declare function teslasuitDevice<H extends TeslasuitHost, const S extends TeslasuitStreams>(options: TeslasuitDeviceOptions<H, S>): TeslasuitDeviceDefinition<H, S>;
