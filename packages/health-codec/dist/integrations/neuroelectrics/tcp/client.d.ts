import { type NeuroelectricsTcpLayout, type NeuroelectricsTcpOptions, type NeuroelectricsTcpSession } from "./types.js";
/** Internal provenance fence: injected transports go through the canonical decoder/owner. */
export declare const isOwnedNeuroelectricsTcpSession: (v: object) => boolean;
/** Owns one already-authorized byte source. No default endpoint, discovery, NIC command or implicit write. */
export declare function openNeuroelectricsTcp<const W extends boolean = false>(layout: NeuroelectricsTcpLayout, input: NeuroelectricsTcpOptions<W>): Promise<NeuroelectricsTcpSession<W>>;
