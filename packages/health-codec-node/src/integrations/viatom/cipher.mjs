import { ViatomError } from "health-codec/local/viatom";
/** Lazy Node builtin AES-128-ECB/PKCS7 provider. No SDK,optional package,device I/O or key is loaded on import. */
export async function createViatomNodeCipher(key, context) {
  const max = context?.maxPayloadBytes;
  if (
    !(key instanceof Uint8Array) ||
    key.length !== 16 ||
    (typeof SharedArrayBuffer !== "undefined" &&
      key.buffer instanceof SharedArrayBuffer) ||
    !Number.isSafeInteger(max) ||
    max < 16 ||
    max > 65535 ||
    !context?.signal ||
    typeof context.signal.addEventListener !== "function"
  )
    throw new ViatomError("input");
  if (context.signal.aborted) throw new ViatomError("aborted");
  const owned = new Uint8Array(key);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    owned.fill(0);
    context.signal.removeEventListener("abort", close);
  };
  context.signal.addEventListener("abort", close, { once: true });
  let crypto;
  try {
    crypto = await import("node:crypto");
    if (context.signal.aborted) {
      close();
      throw new ViatomError("aborted");
    }
  } catch (e) {
    close();
    throw e instanceof ViatomError ? e : new ViatomError("unsupported");
  }
  const check = () => {
    if (closed)
      throw new ViatomError(context.signal.aborted ? "aborted" : "closed");
  };
  const bytes = (input) => {
    check();
    if (
      !(input instanceof Uint8Array) ||
      (typeof SharedArrayBuffer !== "undefined" &&
        input.buffer instanceof SharedArrayBuffer)
    )
      throw new ViatomError("input");
    if (input.length > max) throw new ViatomError("capacity");
    return new Uint8Array(input);
  };
  return Object.freeze({
    algorithm: "aes-128-ecb-pkcs7",
    get closed() {
      return closed;
    },
    close,
    encrypt(input) {
      const plain = bytes(input);
      try {
        if (Math.ceil((plain.length + 1) / 16) * 16 > max)
          throw new ViatomError("capacity");
        const c = crypto.createCipheriv("aes-128-ecb", owned, null);
        c.setAutoPadding(true);
        return new Uint8Array(Buffer.concat([c.update(plain), c.final()]));
      } catch (e) {
        throw e instanceof ViatomError ? e : new ViatomError("format");
      } finally {
        plain.fill(0);
      }
    },
    decrypt(input) {
      const wire = bytes(input);
      try {
        if (!wire.length || wire.length % 16) throw new ViatomError("format");
        const c = crypto.createDecipheriv("aes-128-ecb", owned, null);
        c.setAutoPadding(true);
        return new Uint8Array(Buffer.concat([c.update(wire), c.final()]));
      } catch {
        throw new ViatomError("format");
      } finally {
        wire.fill(0);
      }
    },
  });
}
