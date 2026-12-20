import { type MasimoOptions, type MasimoConnection } from './types.js';
/** Read-only selected dock output. Host confirms ASCII1,9600/8N1/no handshaking and line delimiter.
 * No port chooser, configuration writes, cloud calls, SDK downloads or autonomous polling.
 */
export declare function connectMasimoAscii1(input: MasimoOptions): Promise<MasimoConnection>;
