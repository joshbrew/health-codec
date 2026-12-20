import type { HaptxRosBinding, HaptxRosHost, HaptxRosDeviceOptions, HaptxRosDeviceDefinition } from "./device-types.js";
type Code = NonNullable<HaptxRosDeviceDefinition<HaptxRosHost, readonly HaptxRosBinding[]>["api"]["lastFailure"]>;
export declare class HaptxRosDeviceError extends Error {
    readonly code: Code;
    constructor(code: Code);
}
/** Inert passive ROS2 adapter. start() opens only the pinned subscriptions;all source/frames and payload checks precede delivery.
 * Shared callback credits bound data;consumeHealthStream provides awaited app callbacks. No publisher,service or SDK call is created.
 */
export declare function haptxRosDevice<H extends HaptxRosHost, const B extends readonly HaptxRosBinding[]>(options: HaptxRosDeviceOptions<H, B>): HaptxRosDeviceDefinition<H, B>;
export {};
