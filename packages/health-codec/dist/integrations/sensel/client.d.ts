import { type SenselOptions, type SenselConnection } from "./types.js";
/** Exclusive synchronous CDC request/reply session. Acquisition is consumer-driven;USB/serial can be moved into a host worker. */
export declare function createSensel(input: SenselOptions): SenselConnection;
