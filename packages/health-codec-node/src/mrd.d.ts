import type { MrdOptions, MrdRecording } from "health-codec/clinical/mrd";
import { mrdDevice } from "health-codec/clinical/mrd";
export interface MrdFileOptions extends MrdOptions {
  /** Absolute host-authorized regular file. No extension sniffing. */ readonly path: string;
  /** Default32GiB,maximum1TiB; source must remain unchanged. */ readonly maxFileBytes?: number;
  /** Initialization and per complete next() deadline,default30s,max120s; consumer pauses excluded. */ readonly timeoutMs?: number;
}
export interface MrdTcpOptions extends MrdOptions {
  /** Explicit IPv4/IPv6 literal. Plain read-only TCP,no scanner commands,TLS or discovery. */ readonly host: string;
  readonly port: number;
  readonly connectTimeoutMs?: number;
  readonly timeoutMs?: number;
  /** Paused transport buffer default1MiB,max16MiB,minimum64KiB. */ readonly maxBufferedBytes?: number;
}
export function openMrdFile(input: MrdFileOptions): Promise<MrdRecording>;
export function connectMrd(input: MrdTcpOptions): Promise<MrdRecording>;
export function mrdFileDevice(): ReturnType<
  typeof mrdDevice<MrdFileOptions, MrdRecording>
>;
export function mrdTcpDevice(): ReturnType<
  typeof mrdDevice<MrdTcpOptions, MrdRecording>
>;
