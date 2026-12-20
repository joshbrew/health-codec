import type {
  IsmrmrdOptions,
  IsmrmrdRecording,
} from "health-codec/clinical/ismrmrd";
import { ismrmrdDevice } from "health-codec/clinical/ismrmrd";
interface WorkerOptions extends IsmrmrdOptions {
  /** Initialization/per-complete-message deadline,default30s,max120s;consumer pauses do not consume it. */ readonly timeoutMs?: number;
}
export interface IsmrmrdFileOptions extends WorkerOptions {
  /** Explicit host-authorized absolute binary protocol path,not an HDF5 .mrd container. No extension/format inference. */ readonly path: string;
  /** Default32GiB,max1TiB;metadata and individual messages have separate ceilings. */ readonly maxFileBytes?: number;
}
export interface IsmrmrdTcpOptions extends WorkerOptions {
  /** Explicit trusted IP literal. No DNS,discovery or remote browser-selected arbitrary destinations. Plain TCP only. */ readonly host: string;
  readonly port: number;
  /** Paused-mode socket ceiling,default1MiB,max16MiB. */ readonly maxBufferedBytes?: number;
  /** Connection deadline,default10s,max120s. */ readonly connectTimeoutMs?: number;
}
/** Established ISMRMRD binary stream in an owned file worker;demand-driven reads,transferred native buffers,no peers. */
export declare function openIsmrmrdFile(
  options: IsmrmrdFileOptions,
): Promise<IsmrmrdRecording>;
/** Read-only owned TCP worker. Does not send config,submit reconstruction jobs,connect a scanner SDK or imply encrypted transport. */
export declare function connectIsmrmrd(
  options: IsmrmrdTcpOptions,
): Promise<IsmrmrdRecording>;
export declare function ismrmrdFileDevice(): ReturnType<
  typeof ismrmrdDevice<IsmrmrdFileOptions>
>;
export declare function ismrmrdTcpDevice(): Omit<
  ReturnType<typeof ismrmrdDevice<IsmrmrdTcpOptions>>,
  "transport"
> & { readonly transport: "tcp" };
