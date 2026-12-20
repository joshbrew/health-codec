/** Independent Senso source protocols. No transport,SDK,connection,keepalive or autonomous output is selected by this entry. */
export { decodeSensoMessage } from '../integrations/senso/reader.js';
export { encodeSensoCommand } from '../integrations/senso/writer.js';
export { SensoDecoder } from '../integrations/senso/framer.js';
export { SensoError } from '../integrations/senso/error.js';
export { sensoDk3Effects } from '../integrations/senso/constants.js';
export type { SensoDk3EffectId } from '../integrations/senso/constants.js';
export type * from '../integrations/senso/types.js';
