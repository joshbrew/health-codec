import { connectHl7V2, adoptHl7V2Socket } from "../../hl7-v2.mjs";
import {
  parsePcdReport,
  pcdParseOptions,
  PcdError,
  pcdDevice as definePcdDevice,
} from "health-codec/clinical/ihe-pcd";
const owners = new WeakSet();
/** Adopt one existing HL7 cursor;parsing reuses its owned structural message without redecoding bytes or prefetching. */
export function pcdConnection(transport, codec = {}) {
  if (
    !transport ||
    typeof transport !== "object" ||
    typeof transport.messages?.next !== "function" ||
    typeof transport.close !== "function" ||
    owners.has(transport) ||
    !codec ||
    typeof codec !== "object" ||
    Array.isArray(codec)
  )
    throw new PcdError("input");
  const options = pcdParseOptions(codec);
  owners.add(transport);
  let closed = false,
    pending = false,
    closing;
  const close = () => {
    if (closed) return closing ?? Promise.resolve();
    closed = true;
    closing = Promise.resolve(transport.close()).then(async (result) => {
      await transport.messages.return?.();
      return result;
    });
    return closing;
  };
  return Object.freeze({
    api: Object.freeze({ transport }),
    get closed() {
      return closed;
    },
    async read(signal) {
      if (signal !== undefined && !(signal instanceof AbortSignal))
        throw new PcdError("input");
      if (signal?.aborted) throw new PcdError("aborted");
      if (closed) throw new PcdError("closed");
      if (pending) throw new PcdError("busy");
      pending = true;
      const abort = () => void close().catch(() => {});
      signal?.addEventListener("abort", abort, { once: true });
      try {
        const next = await transport.messages.next();
        if (signal?.aborted) throw new PcdError("aborted");
        if (closed) throw new PcdError("closed");
        if (next.done) {
          await close();
          return null;
        }
        return parsePcdReport(next.value.message, {
          ...options,
          signal: signal ?? options.signal,
        });
      } catch (error) {
        await close();
        if (signal?.aborted) throw new PcdError("aborted");
        throw error;
      } finally {
        pending = false;
        signal?.removeEventListener("abort", abort);
      }
    },
    close,
  });
}
/** Existing net/TLS transport only;no optional package,SDK or auto-ACK is loaded. */
export async function connectPcd(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new PcdError("input");
  let { codec, ...options } = input;
  codec = pcdParseOptions(codec);
  if (codec.signal?.aborted) throw new PcdError("aborted");
  const transport = await connectHl7V2(options);
  try {
    return pcdConnection(transport, codec);
  } catch (error) {
    await transport.close();
    throw error;
  }
}
export function adoptPcdSocket(socket, { codec, ...options }) {
  codec = pcdParseOptions(codec);
  const transport = adoptHl7V2Socket(socket, options);
  try {
    return pcdConnection(transport, codec);
  } catch (error) {
    void transport.close();
    throw error;
  }
}
export function pcdDevice() {
  return definePcdDevice({
    connect: (input, signal) => connectPcd({ ...input, signal }),
  });
}
