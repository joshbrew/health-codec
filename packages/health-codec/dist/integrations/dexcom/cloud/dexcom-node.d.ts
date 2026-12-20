export interface DexcomTlsOptions {
 readonly maxConcurrent?:number;readonly maxQueued?:number;readonly maxResponseBytes?:number;readonly timeoutMs?:number;
 /** Synthetic HTTPS loopback only; a pinned test CA is mandatory. Never disables certificate verification. */
 readonly testOrigin?:string;readonly testCa?:string;
}
export declare function createDexcomTlsTransport(options?:DexcomTlsOptions):{
 readonly fetch:typeof globalThis.fetch;
 stats():{active:number;queued:number;sockets:number;idleSockets:number;closed:boolean};
 close():Promise<void>;
};
