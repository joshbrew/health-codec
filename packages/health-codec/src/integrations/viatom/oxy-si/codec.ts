import { ViatomError } from "../types.js";
import {
  createViatomDecoder,
  encodeViatomRequest,
  viatomBound,
  viatomBytes,
} from "../codec.js";
import type {
  ViatomSiDecoder,
  ViatomSiFrame,
  ViatomSiChannel,
} from "./types.js";
/** Independent bounded classic55 and A5 decoders,selected by explicit source characteristic provenance. */
export function createViatomSiDecoder(maxPayloadBytes = 8192): ViatomSiDecoder {
  const classic = createViatomDecoder("oxy", maxPayloadBytes),
    automatic = createViatomDecoder("oxy-si", maxPayloadBytes);
  let failed = false;
  return {
    get bufferedBytes() {
      return classic.bufferedBytes + automatic.bufferedBytes;
    },
    get bufferedByChannel() {
      return {
        classic: classic.bufferedBytes,
        automatic: automatic.bufferedBytes,
      };
    },
    reset() {
      classic.reset();
      automatic.reset();
      failed = false;
    },
    push(
      bytes: Uint8Array,
      channel: ViatomSiChannel,
    ): readonly ViatomSiFrame[] {
      if (failed) throw new ViatomError("closed");
      try {
        if (channel === "classic")
          return classic.push(bytes).map((f) => ({
            ...f,
            family: "oxy-si",
            command: 29,
            transportChannel: "classic",
            commandAssociation: "sole-classic-info-request",
          }));
        if (channel === "automatic")
          return automatic.push(bytes).map((f) => ({
            ...f,
            command: f.command!,
            transportChannel: "automatic",
            commandAssociation: "native-command",
          }));
        throw new ViatomError("input");
      } catch (e) {
        failed = true;
        throw e;
      }
    },
  };
}
/** Selected classic box-INFO1D with packet0 or A5 feed mask10. No arbitrary writer or automatic family fallback. */
export function encodeViatomSiRequest(
  command: 29 | 16,
  sequence: number,
  body: Uint8Array = new Uint8Array(),
): Uint8Array {
  viatomBound(sequence, 0, 254);
  const raw = viatomBytes(body);
  if (command === 29) {
    if (sequence !== 0 || raw.length) throw new ViatomError("input");
    return encodeViatomRequest("oxy", 29, 0);
  }
  if (command !== 16 || raw.length !== 1 || raw[0] > 15)
    throw new ViatomError("input");
  return encodeViatomRequest("oxy-si", 16, sequence, raw);
}
