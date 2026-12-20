import {openTcpPort} from '../../transports/network/tcp-port.mjs';
import {ThinkGearError} from 'health-codec/local/neurosky';
/** Explicit loopback-only legacy TGSP TCP endpoint; no TLS/OAuth or verified wearer identity is implied. */
export function openThinkGearConnector(options={}){
  const host=options.host??'127.0.0.1';if(!['127.0.0.1','::1'].includes(host)||options.maxPacketBytes!==undefined&&(!Number.isSafeInteger(options.maxPacketBytes)||options.maxPacketBytes<1||options.maxPacketBytes>65536))throw new ThinkGearError('input');
  return openTcpPort({...options,host,port:options.port??13854});
}
