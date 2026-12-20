import type { ActronikaHost, ActronikaDeviceOptions, ActronikaDeviceDefinition, ActronikaDeviceFailure } from './device-types.js';
export declare class ActronikaDeviceError extends Error {
    readonly code: ActronikaDeviceFailure;
    constructor(code: ActronikaDeviceFailure);
}
/** Inert passive SDK host adapter. Startup pins identity/version and exposes only profile/events common reads.
 * The native API tree remains exact;common getters never scan,poll SDK getters,play effects or alter global audio/log settings.
 */
export declare function actronikaDevice<H extends ActronikaHost, const L extends boolean = false>(options: ActronikaDeviceOptions<H, L>): ActronikaDeviceDefinition<H, L>;
