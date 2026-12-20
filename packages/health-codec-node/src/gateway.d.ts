import type { NativeSession,NativeSessionBase } from 'health-codec-node';
/** Allow readWithRaw explicitly to expose native rows alongside host-processed data. */
export type GatewayOperation='read'|'readWithRaw'|'clockCorrection'|'clock'|'hasConsumers'|'push'|'insertMarker';
export interface NativeGatewayOptions {
  streams:Record<string,{name:string;create:()=>NativeSessionBase & Partial<NativeSession>;operations?:readonly GatewayOperation[]}>;
  allowedOrigins:readonly string[];port?:number;maxClients?:number;token?:string;
}
export declare function startNativeGateway(options:NativeGatewayOptions):Promise<{url:string;token:string;readonly activeClients:number;close():Promise<void>}>;
