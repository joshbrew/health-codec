import type { SensoCommand, SensoCommandOptions, SensoEncodedCommand, SensoProtocol } from './types.js';
/** Encode only the selected source command set. This is a pure toolbox,not permission to actuate or change a connection.
 * TCP gets one trailing LF;UDP gets exactly one JSON object. No automatic ping,setup,calibration or stop code is invented.
 */
export declare function encodeSensoCommand<const P extends SensoProtocol>(request: SensoCommand<P>, options: SensoCommandOptions<P>): SensoEncodedCommand<P>;
