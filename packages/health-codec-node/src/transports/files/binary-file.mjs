import { open } from "node:fs/promises";
import { HealthImportError } from "health-codec/files/binary";
/** Existing Node filesystem only. Pin one regular-file handle; compare size/identity/mtime before and after each bounded read. */
export async function openOwnedBinaryFile(path, signal) {
  if (signal.aborted) throw new HealthImportError("aborted");
  let handle;
  try {
    handle = await open(path, "r");
    const initial = await handle.stat({ bigint: true });
    if (!initial.isFile() || initial.size > BigInt(Number.MAX_SAFE_INTEGER))
      throw new HealthImportError("input");
    let closed = false;
    const unchanged = async () => {
      const now = await handle.stat({ bigint: true });
      if (
        now.dev !== initial.dev ||
        now.ino !== initial.ino ||
        now.size !== initial.size ||
        now.mtimeNs !== initial.mtimeNs
      )
        throw new HealthImportError("format");
    };
    const close = async () => {
      if (!closed) {
        closed = true;
        await handle.close();
      }
    };
    if (signal.aborted) {
      await close();
      throw new HealthImportError("aborted");
    }
    return {
      input: {
        size: Number(initial.size),
        async read(offset, length, readSignal) {
          if (closed || readSignal?.aborted)
            throw new HealthImportError("aborted");
          if (
            !Number.isSafeInteger(offset) ||
            !Number.isSafeInteger(length) ||
            offset < 0 ||
            length < 0 ||
            length > 67108864 ||
            offset + length > Number(initial.size)
          )
            throw new HealthImportError("input");
          try {
            await unchanged();
            const bytes = new Uint8Array(length);
            let total = 0;
            while (total < length) {
              if (readSignal?.aborted) throw new HealthImportError("aborted");
              const { bytesRead } = await handle.read(
                bytes,
                total,
                length - total,
                offset + total,
              );
              if (!bytesRead) throw new HealthImportError("truncated");
              total += bytesRead;
            }
            await unchanged();
            if (readSignal?.aborted) throw new HealthImportError("aborted");
            return bytes;
          } catch (e) {
            throw e instanceof HealthImportError
              ? e
              : new HealthImportError("format");
          }
        },
      },
      close,
    };
  } catch (e) {
    await handle?.close().catch(() => {});
    throw e instanceof HealthImportError ? e : new HealthImportError("input");
  }
}
