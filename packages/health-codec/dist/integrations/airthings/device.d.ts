import { type PullRoute, type PullDeviceDefinition } from '../../api/pull.js';
import type { HealthOperationContext, HealthSetupResult } from '../../api/types.js';
import { type AirthingsWaveModel, type AirthingsOptions, type AirthingsSetup, type AirthingsConnection, type AirthingsReading, type AirthingsProfile, type AirthingsQuantity } from './types.js';
type Native<M extends AirthingsWaveModel> = AirthingsReading<M> | AirthingsProfile<M>;
type Route<M extends AirthingsWaveModel, K extends string> = PullRoute<AirthingsConnection<M>, Native<M>> & {
    read(c: AirthingsConnection<M>): Promise<K extends 'profile' ? AirthingsProfile<M> : AirthingsReading<M>>;
    select(r: Native<M>): K extends 'profile' ? AirthingsProfile<M> : AirthingsQuantity<K extends 'temperature' ? 'degC' : 'hPa'>;
};
export type AirthingsRoutes<M extends AirthingsWaveModel> = {
    readonly profile: Route<M, 'profile'>;
    readonly temperature: Route<M, 'temperature'>;
} & ([M] extends ['wave-plus' | 'wave-mini'] ? {
    readonly pressure: Route<M, 'pressure'>;
} : {});
export type AirthingsDeviceDefinition<M extends AirthingsWaveModel> = Omit<PullDeviceDefinition<AirthingsSetup, AirthingsConnection<M>, Native<M>, AirthingsRoutes<M>>, 'setup'> & {
    readonly setup: (input: AirthingsSetup, context: HealthOperationContext) => Promise<HealthSetupResult<AirthingsConnection<M>>>;
};
/** Selected Wave start/getProfile/ambient temperature/pressure/stream/disconnect lifecycle with exact model data hints.
 * Complete native CO2,VOC,humidity,radon/light/raw and standard information stay on .api.connection().
 * Readings are environmental;no physiological values,waveforms,history or cloud access is inferred.
 */
export declare function airthingsDevice<const M extends AirthingsWaveModel>(model: M, input: Omit<AirthingsOptions<M>, 'model' | 'signal'>): AirthingsDeviceDefinition<M>;
export {};
