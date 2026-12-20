import { type OpenLifuComponent, type OpenLifuObservation, type OpenLifuPacket } from "./types.js";
/** Decode selected device-to-host observations for an explicitly selected component.
 * Raw packet bytes always accompany the view. Known malformed payloads return a
 * malformed view without losing bytes;unknown/request/unsolicited packets stay opaque.
 * Values remain unrounded,register flags stay native and no device command is sent. */
export declare function decodeOpenLifuObservation<C extends OpenLifuComponent>(packet: OpenLifuPacket, options: {
    readonly component: C;
}): OpenLifuObservation<C>;
