import { fixture, info, recording } from "./viatom.mjs";
export const nativeName = "20260102030405";
export function fileFixture(
  family = "oxy2",
  {
    chunkBytes = 17,
    bytes = recording(family),
    declaredBytes = bytes.length,
    zero = false,
    overshoot = false,
    endStatus,
    holdChunk = false,
    respond,
    ...other
  } = {},
) {
  const state = {
    commands: [],
    chunks: 0,
    ends: 0,
    opened: 0,
    held: undefined,
  };
  let offset = 0;
  const f = fixture(family, {
    ...other,
    respond: ({ command, sequence, payload, body }) => {
      state.commands.push({ command, sequence, payload: payload.slice() });
      const custom = respond?.({ command, sequence, payload, body });
      if (custom !== undefined) return custom;
      if (command === 20) {
        const obj = JSON.parse(
          new TextDecoder().decode(info("oxy")).replace(/\0$/, ""),
        );
        obj.FileList = `[${nativeName}, ${nativeName}.vld]`;
        return new TextEncoder().encode(JSON.stringify(obj));
      }
      if (command === 241) {
        const b = new Uint8Array(17);
        b[0] = 1;
        b.set(new TextEncoder().encode(nativeName), 1);
        return b;
      }
      if (command === (family === "oxy" ? 3 : 242)) {
        state.opened++;
        offset = 0;
        const b = new Uint8Array(7);
        new DataView(b.buffer).setUint32(0, declaredBytes, true);
        b.set([6, 7, 8], 4);
        return b;
      }
      if (command === (family === "oxy" ? 4 : 243)) {
        state.chunks++;
        if (family === "oxy2")
          offset = new DataView(
            payload.buffer,
            payload.byteOffset,
            payload.byteLength,
          ).getUint32(0, true);
        const b = zero
          ? new Uint8Array()
          : bytes.slice(offset, Math.min(offset + chunkBytes, bytes.length));
        offset += b.length;
        return overshoot && offset >= bytes.length
          ? Uint8Array.from([...b, 9])
          : b;
      }
      if (command === (family === "oxy" ? 5 : 244)) {
        state.ends++;
        return { payload: new Uint8Array(), status: endStatus };
      }
      return body;
    },
  });
  if (holdChunk) {
    const original = f.link.write;
    f.link.write = async (b) => {
      if (b[1] === (family === "oxy" ? 4 : 243)) {
        state.held = () => original(b);
        return;
      }
      return original(b);
    };
  }
  return {
    ...f,
    fileState: state,
    options: {
      ...f.options,
      ...(family === "oxy2"
        ? {
            fileAccess: { mode: "host-prepared-plaintext", maxChunkBytes: 512 },
          }
        : {}),
    },
  };
}
