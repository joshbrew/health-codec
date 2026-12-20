import type { SenseGloveHost, SenseGloveRpc } from "./types.js";
interface RpcHost<R extends SenseGloveRpc> extends SenseGloveHost {
    readonly rpc: R;
}
/** Adapt one app-owned native dispatcher; no worker/server/SDK is installed or started. */
export declare function createSenseGloveHost<R extends SenseGloveRpc>(rpc: R): RpcHost<R>;
export {};
