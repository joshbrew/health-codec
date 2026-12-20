import { type MvnOptions, type MvnConnection } from "./types.js";
/** Own one explicit datagram feed. read() retains every character,type and fragment in arrival order;no retries,discovery or sender controls. */
export declare function connectMvn(input: MvnOptions): Promise<MvnConnection>;
