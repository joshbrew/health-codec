import { type PullRoute, type PullDeviceDefinition } from '../../api/pull.js';
import type { HealthOperationContext, HealthSetupResult } from '../../api/types.js';
import type { AirthingsSetup } from './types.js';
import type { AirthingsAtomModel, AirthingsAtomOptions, AirthingsAtomConnection, AirthingsAtomReading, AirthingsAtomProfile, AirthingsAtomQuantity } from './atom-types.js';
type Native<M extends AirthingsAtomModel> = AirthingsAtomReading<M> | AirthingsAtomProfile<M>;
type Route<M extends AirthingsAtomModel, K extends string> = PullRoute<AirthingsAtomConnection<M>, Native<M>> & {
    read(c: AirthingsAtomConnection<M>): Promise<K extends 'profile' ? AirthingsAtomProfile<M> : AirthingsAtomReading<M>>;
    select(r: Native<M>): K extends 'profile' ? AirthingsAtomProfile<M> : AirthingsAtomQuantity<K extends 'temperature' ? 'degC' : 'hPa'>;
};
export type AirthingsAtomRoutes<M extends AirthingsAtomModel> = {
    readonly profile: Route<M, 'profile'>;
    readonly temperature: Route<M, 'temperature'>;
} & ([M] extends ['wave-enhance-eu' | 'wave-enhance-us'] ? {
    readonly pressure: Route<M, 'pressure'>;
} : {});
export type AirthingsAtomDeviceDefinition<M extends AirthingsAtomModel> = Omit<PullDeviceDefinition<AirthingsSetup, AirthingsAtomConnection<M>, Native<M>, AirthingsAtomRoutes<M>>, 'setup'> & {
    readonly setup: (input: AirthingsSetup, context: HealthOperationContext) => Promise<HealthSetupResult<AirthingsAtomConnection<M>>>;
};
/** Common start/getProfile/getTemperature/getPressure/stream/disconnect;full model-specific fields on .api.connection().current(). No cloud credentials or backend required. */
export declare function airthingsAtomDevice<const M extends AirthingsAtomModel>(model: M, input: Omit<AirthingsAtomOptions<M>, 'model' | 'signal'>): AirthingsAtomDeviceDefinition<M>;
export {};
