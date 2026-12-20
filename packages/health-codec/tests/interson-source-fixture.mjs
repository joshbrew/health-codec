export function intersonSourceFixture({
  format = "simpli-array-sdk2-rf",
  count = 2,
  native = {},
} = {}) {
  const data = new Uint8Array(
      (format === "seemore-sdk1-rf" ? 241 : 127) * 2048 * 2,
    ),
    v = new DataView(data.buffer);
  v.setInt16(0, -32768, true);
  v.setInt16(data.length - 2, 32767, true);
  let reads = 0,
    closes = 0;
  return {
    format,
    async read(signal) {
      if (signal.aborted) throw Error("aborted");
      if (reads === count) return { kind: "end" };
      reads++;
      return { kind: "rf", data, native, done: reads === count };
    },
    close() {
      closes++;
      return { forced: false };
    },
    nativeTool() {
      return { reads, closes };
    },
    data,
  };
}
