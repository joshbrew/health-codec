import { parentPort, workerData as config } from "node:worker_threads";
import { open } from "node:fs/promises";
import { openNifti, NiftiError } from "health-codec/files/nifti";
const files = new Set();
let recording,
  busy = false;
const code = (e) => (e instanceof NiftiError ? e.code : "io");
async function source(path, compression) {
  const file = await open(path, "r");
  files.add(file);
  const stat = await file.stat();
  if (
    !stat.isFile() ||
    !Number.isSafeInteger(stat.size) ||
    stat.size > config.maxFileBytes
  )
    throw new NiftiError("bounds");
  if (compression === "gzip") {
    // zlib is selected only here. No random-seeking claim for gzip or repeated whole-file inflation.
    const { createGunzip } = await import("node:zlib"),
      input = file.createReadStream({ autoClose: false, highWaterMark: 65536 }),
      decoder = createGunzip({ chunkSize: 65536 });
    const chunks = [];
    let total = 0;
    const forward = (e) => decoder.destroy(e);
    input.on("error", forward);
    input.pipe(decoder);
    try {
      for await (const chunk of decoder) {
        total += chunk.length;
        if (total > config.maxInflatedBytes) throw new NiftiError("bounds");
        chunks.push(chunk);
      }
    } catch (e) {
      throw e instanceof NiftiError ? e : new NiftiError("compression");
    } finally {
      input.unpipe(decoder);
      input.destroy();
      decoder.destroy();
      input.removeListener("error", forward);
      await file.close();
      files.delete(file);
    }
    const buffer = new Uint8Array(total);
    let at = 0;
    for (const chunk of chunks) {
      buffer.set(chunk, at);
      at += chunk.length;
    }
    chunks.length = 0;
    return {
      size: total,
      async read(offset, length) {
        return buffer.subarray(offset, offset + length);
      },
      async close() {},
    };
  }
  return {
    size: stat.size,
    async read(offset, length) {
      const bytes = new Uint8Array(length);
      let done = 0;
      while (done < length) {
        const { bytesRead } = await file.read(
          bytes,
          done,
          length - done,
          offset + done,
        );
        if (!bytesRead) throw new NiftiError("io");
        done += bytesRead;
      }
      return bytes;
    },
    async close() {
      if (files.delete(file)) await file.close();
    },
  };
}
try {
  const header = await source(config.path, config.compression),
    image = config.imagePath
      ? await source(config.imagePath, config.imageCompression)
      : undefined;
  recording = await openNifti(header, { ...config.options, image });
  parentPort.postMessage({ type: "ready", manifest: recording.manifest });
  parentPort.on("message", async (m) => {
    if (busy) {
      parentPort.postMessage({ type: "reply", id: m.id, code: "busy" });
      return;
    }
    busy = true;
    try {
      const value = await recording.readVoxels(m.request);
      parentPort.postMessage({ type: "reply", id: m.id, value }, [
        value.raw.buffer,
      ]);
    } catch (e) {
      parentPort.postMessage({ type: "reply", id: m.id, code: code(e) });
    } finally {
      busy = false;
    }
  });
} catch (e) {
  for (const file of files) await file.close().catch(() => {});
  parentPort.postMessage({ type: "failed", code: code(e) });
  parentPort.close();
}
