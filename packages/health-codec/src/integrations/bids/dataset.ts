import { binaryFile, fileBytes, utf8, utf8Length } from "../../files/binary.js";
import type { BinaryFileSource } from "../../files/binary.js";
import { BidsError } from "./types.js";
import type {
  BidsFile,
  BidsOptions,
  BidsDataset,
  BidsJsonDocument,
  BidsMetadataResult,
  BidsName,
  BidsReference,
} from "./types.js";
import type {
  BidsDatasetDescription,
  BidsMetadata,
  BidsJsonValue,
} from "./model.js";
import { parseBidsJson } from "./json.js";
import { bidsPath, parseBidsName } from "./path.js";
import { isObject, validateBidsObject } from "./schema.js";
export function bidsBlobFile(path: string, blob: Blob): BidsFile {
  return Object.freeze({ path: bidsPath(path), source: binaryFile(blob) });
}
/** Browser directory selection. root is the explicit leading directory in File.webkitRelativePath; it is never guessed. */
export function bidsBrowserFiles(
  input: Iterable<File>,
  root: string,
  maxFiles = 10000,
): readonly BidsFile[] {
  const prefix = bidsPath(root) + "/",
    max = limit(maxFiles, 10000, 100000),
    result: BidsFile[] = [];
  for (const file of input) {
    if (result.length >= max) throw new BidsError("bounds");
    if (
      typeof file.webkitRelativePath !== "string" ||
      !file.webkitRelativePath.startsWith(prefix)
    )
      throw new BidsError("path");
    result.push(
      bidsBlobFile(file.webkitRelativePath.slice(prefix.length), file),
    );
  }
  return Object.freeze(result);
}
const limit = (n: number | undefined, d: number, max: number) => {
  n ??= d;
  if (!Number.isSafeInteger(n) || n < 1 || n > max)
    throw new BidsError("bounds");
  return n;
};
const ancestor = (parent: string, child: string) =>
  !parent || child === parent || child.startsWith(parent + "/");
const applicable = (side: BidsName, target: BidsName) =>
  side.suffix === target.suffix &&
  Object.entries(side.entities).every(([k, v]) => target.entities[k] === v);
/** Opens one explicit dataset inventory. No directory traversal, filesystem/network APIs, backend imports, or eager recording reads. */
export async function openBidsDataset(
  input: Iterable<BidsFile>,
  options: BidsOptions = {},
): Promise<BidsDataset> {
  const maxFiles = limit(options.maxFiles, 10000, 100000),
    maxPathBytes = limit(options.maxPathBytes, 4194304, 33554432),
    maxJson = limit(options.maxJsonBytes, 1048576, 16777216),
    maxTotal = limit(options.maxTotalJsonBytes, 8388608, 67108864),
    maxValues = limit(options.maxValues, 100000, 1000000),
    maxDepth = limit(options.maxDepth, 32, 64),
    timeout = limit(options.timeoutMs, 30000, 120000);
  if (options.signal?.aborted) throw new BidsError("aborted");
  if (!input || typeof input[Symbol.iterator] !== "function")
    throw new BidsError("input");
  const files = new Map<string, BinaryFileSource>(),
    casePaths = new Map<string, string>(),
    directories = new Set<string>(),
    bySuffix = new Map<string, Map<string, BidsName[]>>(),
    unparsed: string[] = [];
  let pathBytes = 0;
  for (const entry of input) {
    if (files.size >= maxFiles) throw new BidsError("bounds");
    const path = bidsPath(entry?.path),
      source = entry.source;
    try {
      pathBytes += utf8Length(path);
    } catch {
      throw new BidsError("path");
    }
    if (pathBytes > maxPathBytes) throw new BidsError("bounds");
    if (
      !source ||
      !Number.isSafeInteger(source.size) ||
      source.size < 0 ||
      typeof source.read !== "function"
    )
      throw new BidsError("input");
    const parts = path.split("/");
    // Also detect case-only directory collisions and file/directory name collisions.
    for (let i = 1; i <= parts.length; i++) {
      const prefix = parts.slice(0, i).join("/"),
        key = prefix.toLowerCase(),
        prior = casePaths.get(key);
      if (prior !== undefined && prior !== prefix)
        throw new BidsError("collision");
      if (i < parts.length && files.has(prefix))
        throw new BidsError("collision");
      casePaths.set(key, prefix);
      if (i < parts.length) directories.add(prefix);
    }
    if (files.has(path) || directories.has(path))
      throw new BidsError("collision");
    const size = source.size,
      read = source.read.bind(source);
    files.set(path, Object.freeze({ size, read }));
    try {
      const parsed = parseBidsName(path),
        dirs = bySuffix.get(parsed.suffix) ?? new Map<string, BidsName[]>(),
        list = dirs.get(parsed.directory) ?? [];
      list.push(parsed);
      dirs.set(parsed.directory, list);
      bySuffix.set(parsed.suffix, dirs);
    } catch (error) {
      if (!(error instanceof BidsError)) throw error;
      unparsed.push(path);
    }
  }
  if (!files.has("dataset_description.json")) throw new BidsError("missing");
  let closed = false,
    busy = false,
    active: AbortController | undefined;
  const ensure = () => {
    if (closed) throw new BidsError("closed");
  };
  const checkPath = (path: string) => {
    ensure();
    bidsPath(path);
    const parts = path.split("/");
    for (let i = 1; i < parts.length; i++)
      if (files.has(parts.slice(0, i).join("/") + "/dataset_description.json"))
        throw new BidsError("boundary");
    return path;
  };
  const operation = async <T>(
    signal: AbortSignal | undefined,
    run: (signal: AbortSignal) => Promise<T>,
  ): Promise<T> => {
    ensure();
    if (busy) throw new BidsError("busy");
    if (signal?.aborted) throw new BidsError("aborted");
    busy = true;
    const controller = new AbortController();
    active = controller;
    const deadline = performance.now() + timeout;
    let timer: ReturnType<typeof setTimeout> | undefined,
      abort: () => void = () => {};
    const forward = () => controller.abort(new BidsError("aborted"));
    signal?.addEventListener("abort", forward, { once: true });
    const stopped = new Promise<never>((_, reject) => {
      abort = () => {
        closed = true;
        reject(
          controller.signal.reason instanceof BidsError
            ? controller.signal.reason
            : new BidsError("aborted"),
        );
      };
      controller.signal.addEventListener("abort", abort, { once: true });
    });
    timer = setTimeout(
      () => controller.abort(new BidsError("timeout")),
      timeout,
    );
    try {
      const result = await Promise.race([run(controller.signal), stopped]);
      if (performance.now() >= deadline) {
        closed = true;
        throw new BidsError("timeout");
      }
      return result;
    } finally {
      clearTimeout(timer);
      controller.signal.removeEventListener("abort", abort);
      signal?.removeEventListener("abort", forward);
      if (active === controller) active = undefined;
      busy = false;
    }
  };
  const document = async <T>(
    path: string,
    signal: AbortSignal,
    budget: { bytes: number },
    dataset = false,
  ): Promise<BidsJsonDocument<T>> => {
    const source = files.get(path);
    if (!source) throw new BidsError("missing");
    if (source.size > maxJson || budget.bytes + source.size > maxTotal)
      throw new BidsError("bounds");
    budget.bytes += source.size;
    try {
      const raw = (await fileBytes(source, 0, source.size, signal)).slice();
      if (signal.aborted) throw signal.reason;
      if (raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf)
        throw new BidsError("json");
      let text: string;
      try {
        text = utf8(raw, 0);
      } catch {
        throw new BidsError("json");
      }
      const value = parseBidsJson(text, maxValues, maxDepth),
        unknownFields = validateBidsObject(value, dataset);
      return Object.freeze({ path, raw, data: value as T, unknownFields });
    } catch (error) {
      if (error instanceof BidsError) throw error;
      if (signal.aborted) throw signal.reason;
      throw new BidsError("io");
    }
  };
  const description = await operation(options.signal, (signal) =>
    document<BidsDatasetDescription>(
      "dataset_description.json",
      signal,
      { bytes: 0 },
      true,
    ),
  );
  const paths = Object.freeze([...files.keys()].sort());
  const select = (path: string, extension: string) => {
    checkPath(path);
    if (!files.has(path)) throw new BidsError("missing");
    const target = parseBidsName(path),
      found: BidsName[] = [];
    const dirs = bySuffix.get(target.suffix),
      parts = target.directory ? target.directory.split("/") : [];
    for (let depth = 0; depth <= parts.length; depth++) {
      const directory = parts.slice(0, depth).join("/"),
        candidates = (dirs?.get(directory) ?? []).filter(
          (s) => s.extension === extension && applicable(s, target),
        );
      if (candidates.length > 1) throw new BidsError("ambiguous");
      if (candidates[0]) found.push(candidates[0]);
    }
    return { target, found };
  };
  return Object.freeze({
    description,
    paths,
    unparsedPaths: Object.freeze(unparsed.sort()),
    get closed() {
      return closed;
    },
    async close() {
      closed = true;
      active?.abort(new BidsError("closed"));
    },
    file(path: string): BinaryFileSource {
      checkPath(path);
      const source = files.get(path);
      if (!source) throw new BidsError("missing");
      return Object.freeze({
        size: source.size,
        async read(offset: number, length: number, signal?: AbortSignal) {
          ensure();
          try {
            const bytes = await fileBytes(source, offset, length, signal);
            ensure();
            return bytes.slice();
          } catch (error) {
            if (error instanceof BidsError) throw error;
            if (signal?.aborted) throw new BidsError("aborted");
            throw new BidsError("io");
          }
        },
      });
    },
    async metadata(
      path: string,
      request: { readonly signal?: AbortSignal } = {},
    ): Promise<BidsMetadataResult> {
      return operation(request.signal, async (signal) => {
        const { target, found } = select(path, ".json"),
          sidecars: BidsJsonDocument<BidsMetadata>[] = [],
          data: Record<string, BidsJsonValue> = Object.create(null),
          origins: Record<
            string,
            { path: string; overridden: readonly string[] }
          > = Object.create(null),
          budget = { bytes: 0 };
        for (const candidate of found) {
          const doc = await document<BidsMetadata>(
            candidate.path,
            signal,
            budget,
          );
          sidecars.push(doc);
          for (const [k, v] of Object.entries(doc.data)) {
            const prior = origins[k];
            data[k] = v!;
            origins[k] = Object.freeze({
              path: doc.path,
              overridden: Object.freeze(
                prior ? [...prior.overridden, prior.path] : [],
              ),
            });
          }
        }
        if (signal.aborted) throw signal.reason;
        return Object.freeze({
          ...target,
          dataset: description,
          sidecars: Object.freeze(sidecars),
          data: Object.freeze(data),
          origins: Object.freeze(origins),
        });
      });
    },
    associated(path: string, extension: string) {
      if (
        typeof extension !== "string" ||
        !/^\.[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*$/.test(extension) ||
        extension === ".json"
      )
        throw new BidsError("input");
      const { found } = select(path, extension);
      return found.at(-1)?.path;
    },
    reference(uri: string): BidsReference {
      ensure();
      if (typeof uri !== "string" || uri.length > 8192)
        throw new BidsError("path");
      const m = /^bids:([^:/?#\\]*):(.*)$/.exec(uri);
      if (!m) throw new BidsError("path");
      const path = bidsPath(m[2]);
      if (!m[1])
        return Object.freeze({
          kind: "local",
          dataset: "" as const,
          path,
          exists: files.has(path),
        });
      const links = description.data.DatasetLinks;
      if (
        !isObject(links) ||
        !Object.hasOwn(links, m[1]) ||
        typeof links[m[1]] !== "string" ||
        !links[m[1]]
      )
        throw new BidsError("missing");
      return Object.freeze({
        kind: "linked",
        dataset: m[1],
        base: links[m[1]],
        path,
      });
    },
  });
}
