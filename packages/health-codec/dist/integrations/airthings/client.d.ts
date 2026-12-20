import { type AirthingsWaveModel, type AirthingsOptions, type AirthingsConnection } from './types.js';
export declare function airthingsOptions<M extends AirthingsWaveModel>(input: AirthingsOptions<M>): AirthingsOptions<M>;
/** Owned Wave session. Current-only by default;diagnostics discovery and requests are explicitly opt-in. */
export declare function connectAirthings<const M extends AirthingsWaveModel>(input: AirthingsOptions<M>): Promise<AirthingsConnection<M>>;
