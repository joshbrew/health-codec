import type { CallbackDeviceDefinition, LocalBufferOptions } from '../../../api/local.js';
import type { IHealthSdkModel, IHealthSdkOptions, IHealthSdkSetup, IHealthSdkConnection, IHealthSdkPacket } from './types.js';
export type IHealthSdkDeviceOptions<M extends IHealthSdkModel> = Omit<IHealthSdkOptions<M>, keyof IHealthSdkSetup | 'onPacket' | 'onError' | 'onDisconnect' | 'signal'> & LocalBufferOptions;
type Metrics<M extends IHealthSdkModel> = 'events' | (M extends 'HS2' ? 'weight' : M extends 'PO3' ? 'ppg' | 'oxygenSaturation' | 'heartRate' : 'bloodPressure' | 'pressure' | 'heartRate');
type Routes<M extends IHealthSdkModel> = {
    [K in Metrics<M>]: {
        select: (packet: IHealthSdkPacket<M>) => IHealthSdkPacket<M> | undefined;
        start?: (connection: IHealthSdkConnection<M>) => unknown;
    };
};
export type IHealthSdkDevice<M extends IHealthSdkModel> = M extends IHealthSdkModel ? CallbackDeviceDefinition<IHealthSdkSetup, IHealthSdkConnection<M>, IHealthSdkPacket<M>, Routes<M>> : never;
/** Selected native SDK with concrete model hints and familiar getters. A measurement getter submits its workflow once,after installing the reader.
 * History workflow returns native history packets through the same model getter or events;observe starts no measurement.
 * Every packet retains platform/native values,records,device clocks and exact copied SDK event. BP cuff waves are pressure,not optical PPG.
 * Read one PO3 packet for correlated SpO2/pulse/PPG:successive getters consume successive SDK events. Disconnect stops the physical session.
 */
export declare function iHealthSdkDevice<const M extends IHealthSdkModel>(model: M, input: IHealthSdkDeviceOptions<M>): IHealthSdkDevice<M>;
export {};
