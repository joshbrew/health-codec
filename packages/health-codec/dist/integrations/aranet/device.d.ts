import { type PullRoute, type PullDeviceDefinition } from '../../api/pull.js';
import type { HealthOperationContext, HealthSetupResult } from '../../api/types.js';
import { type AranetModel, type AranetOptions, type AranetSetup, type AranetConnection, type AranetReading, type AranetProfile, type AranetQuantity } from './types.js';
type TemperatureModel = 'aranet4' | 'aranet2' | 'radon-plus';
type PressureModel = 'aranet4' | 'radon-plus' | 'radon-one';
type Native<M extends AranetModel> = AranetReading<M> | AranetProfile<M>;
type Route<M extends AranetModel, K extends string> = PullRoute<AranetConnection<M>, Native<M>> & {
    read(c: AranetConnection<M>): Promise<K extends 'profile' ? AranetProfile<M> : AranetReading<M>>;
    select(r: Native<M>): K extends 'profile' ? AranetProfile<M> : AranetQuantity<K extends 'temperature' ? 'degC' : 'hPa'>;
};
export type AranetRoutes<M extends AranetModel> = {
    readonly profile: Route<M, 'profile'>;
} & ([M] extends [TemperatureModel] ? {
    readonly temperature: Route<M, 'temperature'>;
} : {}) & ([M] extends [PressureModel] ? {
    readonly pressure: Route<M, 'pressure'>;
} : {});
export type AranetDeviceDefinition<M extends AranetModel> = Omit<PullDeviceDefinition<AranetSetup, AranetConnection<M>, Native<M>, AranetRoutes<M>>, 'setup'> & {
    readonly setup: (input: AranetSetup, context: HealthOperationContext) => Promise<HealthSetupResult<AranetConnection<M>>>;
};
/** Familiar start/getProfile/getTemperature/getPressure/stream/disconnect lifecycle with concrete selected-model hints.
 * Common temperature/pressure are ambient,never body temperature/blood pressure. Full native environmental
 * reading (CO2,humidity,radon/radiation) and information reads remain on .api.connection().current()/information().
 * No false physiological getter or new universal environmental schema is introduced.
 */
export declare function aranetDevice<const M extends AranetModel>(model: M, input: Omit<AranetOptions<M>, 'model' | 'signal'>): AranetDeviceDefinition<M>;
export {};
