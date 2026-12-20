import { open, lstat, realpath } from "node:fs/promises";
import { isAbsolute, join, dirname, normalize } from "node:path";
import {
  createUnisens,
  unisensDevice,
  UnisensError,
} from "health-codec/files/unisens";
const clean = (e) =>
  e instanceof UnisensError ? e : new UnisensError("transport");
function settings(input) {
  if (
    !input ||
    typeof input.path !== "string" ||
    !isAbsolute(input.path) ||
    input.path.length > 4096 ||
    input.path.includes("\0")
  )
    throw new UnisensError("input");
  const maxOpenFiles = input.maxOpenFiles ?? 64;
  if (
    !Number.isInteger(maxOpenFiles) ||
    maxOpenFiles < 2 ||
    maxOpenFiles > 1024
  )
    throw new UnisensError("input");
  return { path: input.path, maxOpenFiles };
}
const identity = (a, b) =>
  a.dev === b.dev &&
  a.ino === b.ino &&
  a.size === b.size &&
  a.mtimeNs === b.mtimeNs;
const key = (p) =>
  process.platform === "win32" ? normalize(p).toLowerCase() : normalize(p);
/** Trusted directory capability. Basename-only manifest IDs;no context/schema/network resolution or recursive traversal. */
async function directorySource(input, signal) {
  const { path, maxOpenFiles } = settings(input);
  if (signal.aborted) throw new UnisensError("aborted");
  let root;
  try {
    root = await realpath(path);
    if (!(await lstat(root)).isDirectory()) throw new UnisensError("input");
  } catch (e) {
    throw e instanceof UnisensError ? e : new UnisensError("input");
  }
  let closed = false,
    closing;
  const files = new Map(),
    paths = new Map();
  const close = () =>
    (closing ??= (async () => {
      closed = true;
      let forced = false;
      for (const promise of files.values()) {
        try {
          const result = await promise.catch(() => undefined);
          await result?.close();
        } catch {
          forced = true;
        }
      }
      return { forced };
    })());
  async function file(id) {
    if (closed || signal.aborted) throw new UnisensError("aborted");
    if (
      !/^[A-Za-z0-9_.-]{1,254}$/.test(id) ||
      id === "." ||
      id === ".." ||
      /[.]$/.test(id) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(id)
    )
      throw new UnisensError("input");
    let promised = files.get(id);
    if (promised) return promised;
    if (files.size >= maxOpenFiles) throw new UnisensError("capacity");
    promised = (async () => {
      let handle;
      try {
        const target = join(root, id),
          before = await lstat(target, { bigint: true });
        if (!before.isFile() || before.isSymbolicLink())
          throw new UnisensError("input");
        const actual = await realpath(target);
        if (key(dirname(actual)) !== key(root)) throw new UnisensError("input");
        if (paths.has(key(actual)) && paths.get(key(actual)) !== id)
          throw new UnisensError("format");
        paths.set(key(actual), id);
        handle = await open(target, "r");
        const first = await handle.stat({ bigint: true });
        if (
          !first.isFile() ||
          !identity(first, before) ||
          first.size > BigInt(Number.MAX_SAFE_INTEGER)
        )
          throw new UnisensError("format");
        let released = false;
        const unchanged = async () => {
          const current = await handle.stat({ bigint: true }),
            named = await lstat(target, { bigint: true });
          if (
            !identity(first, current) ||
            !identity(first, named) ||
            !named.isFile() ||
            named.isSymbolicLink()
          )
            throw new UnisensError("format");
        };
        const release = async () => {
          if (!released) {
            released = true;
            await handle.close();
          }
        };
        if (closed || signal.aborted) {
          await release();
          throw new UnisensError("aborted");
        }
        return {
          input: {
            size: Number(first.size),
            async read(offset, length, readSignal) {
              if (released || closed || signal.aborted || readSignal?.aborted)
                throw new UnisensError("aborted");
              if (
                !Number.isSafeInteger(offset) ||
                !Number.isSafeInteger(length) ||
                offset < 0 ||
                length < 0 ||
                length > 16 * 1024 ** 2 ||
                offset + length > Number(first.size)
              )
                throw new UnisensError("input");
              try {
                await unchanged();
                const bytes = new Uint8Array(length);
                let total = 0;
                while (total < length) {
                  if (signal.aborted || readSignal?.aborted)
                    throw new UnisensError("aborted");
                  const { bytesRead } = await handle.read(
                    bytes,
                    total,
                    length - total,
                    offset + total,
                  );
                  if (!bytesRead) throw new UnisensError("truncated");
                  total += bytesRead;
                }
                await unchanged();
                if (signal.aborted || readSignal?.aborted)
                  throw new UnisensError("aborted");
                return bytes;
              } catch (e) {
                throw clean(e);
              }
            },
          },
          close: release,
        };
      } catch (e) {
        await handle?.close().catch(() => {});
        throw e instanceof UnisensError ? e : new UnisensError("input");
      }
    })();
    files.set(id, promised);
    return promised;
  }
  try {
    const header = await file("unisens.xml");
    return {
      header: header.input,
      get closed() {
        return closed;
      },
      openEntry: async (id) => (await file(id)).input,
      close,
    };
  } catch (e) {
    await close();
    throw clean(e);
  }
}
/** Async native convenience;filesystem/backend work begins only on this explicit call. */
export async function openUnisensDirectory(input) {
  const selected = settings(input),
    { path: _, maxOpenFiles: __, ...parser } = input;
  const recording = createUnisens(
    (signal) => directorySource(selected, signal),
    parser,
  );
  try {
    await recording.ready;
    return recording;
  } catch (e) {
    await recording.close();
    throw e;
  }
}
/** Host-pinned directory/selection;remote setup cannot select filesystem paths or source owners. */
export function unisensDirectoryDevice(mapping, input) {
  const selected = settings(input),
    { path: _, maxOpenFiles: __, ...options } = input;
  return unisensDevice(mapping, {
    ...options,
    open: (signal) => directorySource(selected, signal),
  });
}
