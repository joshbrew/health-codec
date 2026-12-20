import type { ViatomOxy2Model, ViatomOxy2ModelOptions, ViatomOxy2ModelConnection } from "./types.js";
export declare function snapshotOxy2Model<M extends ViatomOxy2Model>(input: ViatomOxy2ModelOptions<M>): ViatomOxy2ModelOptions<M>;
/**
 * Open the explicit OxyII model session;await ready and close in finally. Startup sends E1 INFO and only explicitly selected preparation commands.
 * `.getRawPpg()` sends05/0701;`.read()` sends04;native config/battery/files retain their canonical contracts.
 * No automatic feed enable,clock/settings/measurement writes or transport/backend fallback.
 */
export declare function createViatomOxy2Model<const M extends ViatomOxy2Model>(input: ViatomOxy2ModelOptions<M>): ViatomOxy2ModelConnection<M>;
