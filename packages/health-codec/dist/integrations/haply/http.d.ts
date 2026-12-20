import type { HaplyDecodeOptions, HaplyHttpOperation, HaplyHttpRequests, HaplyPreparedHttpRequest, HaplyHttpReply } from './types.js';
/** Native method/path metadata,including vendor compatibility routes. Does not acquire or configure devices. */
export { haplyHttpOperations } from './http-operation-info.js';
/** Prepare the published native-default request format without calling fetch.
 * Parameters remain explicit;no current-session/device/wildcard defaults are invented.
 * Settings paths preserve their native slash hierarchy;other path parameters are one encoded component.
 */
export declare function prepareHaplyHttpRequest<const O extends HaplyHttpOperation>(id: O, input: HaplyHttpRequests[O], options?: HaplyDecodeOptions): HaplyPreparedHttpRequest<O>;
/** Decode the published native-default HTTP shape. Does not wrap/unwrap source data.
 * Explicit ?format=plain/json overrides are outside this selected decoder contract.
 * HTTP success does not imply packet.ok,actuation,device ownership or physical stop.
 */
export declare function decodeHaplyHttpResponse<const O extends HaplyHttpOperation>(id: O, status: number, input: string | Uint8Array, options?: HaplyDecodeOptions): HaplyHttpReply<O>;
