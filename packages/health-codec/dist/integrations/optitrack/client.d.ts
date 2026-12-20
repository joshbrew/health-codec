import { type NatNetOptions, type NatNetConnection } from "./types.js";
/** Passive selected packet feed. No discovery,version negotiation,SDK,commands or model cache. Version-change indications stop before geometry is projected. */
export declare function connectNatNet(input: NatNetOptions): Promise<NatNetConnection>;
