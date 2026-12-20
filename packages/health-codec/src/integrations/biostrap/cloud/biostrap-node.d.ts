export interface BiostrapHttp2Options {
 readonly maxConcurrent?:number;readonly maxQueued?:number;readonly maxResponseBytes?:number;readonly timeoutMs?:number;readonly idleTimeoutMs?:number;
 /** TLS loopback fixture only; never disables certificate validation or allows a different remote host. */
 readonly testOrigin?:string;readonly testCa?:string;
}
/** Supports URL/string inputs, string bodies, explicit omit cookies/error redirects; no transparent retries or compression. */
export function createBiostrapHttp2Transport(options?:BiostrapHttp2Options):{
 readonly fetch:typeof globalThis.fetch;
 stats():{active:number;queued:number;sessions:number;connecting:number;closed:boolean};
 close():Promise<void>;
};
