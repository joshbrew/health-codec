/** Opt-in WEART TCP worker; importing this module never starts a worker or socket. */
export { connectWeartTcp } from './integrations/weart/client.mjs';
export { WeartTcpError } from './integrations/weart/options.mjs';
export { weartEndpointState, recoverWeartEndpoint } from './integrations/weart/recovery.mjs';
