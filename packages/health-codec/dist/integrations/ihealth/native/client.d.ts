import type { IHealthSdkModel, IHealthSdkOptions, IHealthSdkConnection } from './types.js';
/** One explicitly selected native SDK connection/workflow. No scan,backend import,license load,history deletion or automatic clock setting.
 * SDK-wide lease plus connected-device preflight protects untagged iOS events. Never share the manager with concurrent external acquisitions.
 * Close keeps the lease/listeners quarantined until actual disconnect/connect-terminal and outstanding native calls settle.
 */
export declare function connectIHealthSdk<const M extends IHealthSdkModel>(model: M, input: IHealthSdkOptions<M>): Promise<IHealthSdkConnection<M>>;
