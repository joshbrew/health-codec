import { createPcOximetryDecoder } from "./codec.js";
/** Canonical command/parameter view of the shared AA55 frame,for PC100/PC300 module protocols. */
export function createViatomModuleDecoder<const F extends string>(family: F) {
  const d = createPcOximetryDecoder(family);
  return {
    get bufferedBytes() {
      return d.bufferedBytes;
    },
    reset: () => d.reset(),
    finish: () => d.finish(),
    push(bytes: Uint8Array) {
      return d
        .push(bytes)
        .map((f) => ({
          family,
          command: f.typeRaw,
          parameterRaw: f.messageRaw,
          declaredLength: f.lengthRaw,
          payload: f.payload,
          raw: f.raw,
        }));
    },
  };
}
