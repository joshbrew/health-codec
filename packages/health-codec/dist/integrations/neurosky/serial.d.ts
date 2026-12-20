import { type ThinkGearPortOptions } from './port-session.js';
import { createThinkGearDecoder } from './codec.js';
import { type ThinkGearSerialBatch, type ThinkGearCloseReport } from './models.js';
import { type ThinkGearHardware, type ThinkGearSerialCommand } from './commands.js';
export interface ThinkGearSerialOptions extends ThinkGearPortOptions {
    readonly corruption?: 'fail' | 'resync';
    readonly hardware?: ThinkGearHardware;
}
export interface ThinkGearSerialConnection {
    readonly closed: boolean;
    read(): Promise<ThinkGearSerialBatch>;
    /** Explicit hardware/firmware required. At least one valid packet must be read first. Baud/mode changes close this port and require explicit host reopen+valid-packet handshake. sent is not a firmware ACK. */
    configure(command: ThinkGearSerialCommand): Promise<{
        readonly sent: true;
        readonly acknowledged: false;
        readonly requiresReopen: boolean;
        readonly baudRate?: number;
    }>;
    stats(): ReturnType<ReturnType<typeof createThinkGearDecoder>['stats']>;
    close(): Promise<ThinkGearCloseReport>;
}
/** Passive documented UART packet stream. No start/stop byte,model/identity discovery,calibration or hardware timestamp is fabricated. */
export declare function connectThinkGearSerial(input: ThinkGearSerialOptions): Promise<ThinkGearSerialConnection>;
