import {
  ViatomError,
  type ViatomCipherFactory,
  type ViatomCipherSession,
} from "./types.js";
/** One provider lease across demand and automatic sessions. Release only after acknowledged provider cleanup. */
import { viatomCipherOwners as owners } from "./ownership.js";
/** Internal canonical cipher ownership/key erasure/late-factory cleanup. Callers supply their bounded lifecycle and await close receipts. */
export function createViatomCipherOwner(context: {
  readonly signal: AbortSignal;
  readonly maxPayloadBytes: number;
}) {
  let provider: ViatomCipherSession | undefined,
    receipt: boolean | null = null,
    stopped = false,
    opening = false,
    closing: Promise<void> | undefined;
  let tail: Promise<void> = Promise.resolve();
  const pending = new Set<Promise<Uint8Array>>();
  /** Demand/command and streaming drain are the only two producers;serialize provider calls without an unbounded notification promise chain. */
  function run(
    method: "encrypt" | "decrypt",
    bytes: Uint8Array,
  ): Promise<Uint8Array> {
    if (stopped) return Promise.reject(new ViatomError("closed"));
    const work = tail.then(() => {
      if (stopped || context.signal.aborted || !provider || provider.closed)
        throw new ViatomError("closed");
      return provider[method](bytes);
    });
    tail = work.then(
      () => {},
      () => {},
    );
    pending.add(work);
    void work.finally(() => pending.delete(work)).catch(() => {});
    return work;
  }
  function close(): Promise<void> {
    stopped = true;
    if (!provider) return Promise.resolve();
    const candidate = provider;
    return (closing ??= Promise.resolve()
      .then(() => candidate.close())
      .then(
        async () => {
          await Promise.allSettled([...pending]);
          receipt = true;
          owners.delete(candidate);
          provider = undefined;
        },
        () => {
          receipt = false;
        },
      ));
  }
  return {
    get provider() {
      return provider;
    },
    get closedReceipt() {
      return receipt;
    },
    close,
    encrypt: (bytes: Uint8Array) => run("encrypt", bytes),
    decrypt: (bytes: Uint8Array) => run("decrypt", bytes),
    async open(
      material: Uint8Array,
      factory: ViatomCipherFactory,
    ): Promise<void> {
      if (opening || provider || stopped || context.signal.aborted) {
        material.fill(0);
        throw new ViatomError("closed");
      }
      opening = true;
      receipt = false;
      let candidate: ViatomCipherSession;
      try {
        candidate = await factory(material, context);
      } finally {
        material.fill(0);
      }
      if (!candidate || typeof candidate !== "object")
        throw new ViatomError("input");
      if (owners.has(candidate) || candidate.closed)
        throw new ViatomError("ownership");
      owners.add(candidate);
      provider = candidate;
      if (
        candidate.algorithm !== "aes-128-ecb-pkcs7" ||
        typeof candidate.encrypt !== "function" ||
        typeof candidate.decrypt !== "function" ||
        typeof candidate.close !== "function"
      )
        throw new ViatomError("input");
      if (stopped || context.signal.aborted) {
        await close();
        throw new ViatomError("closed");
      }
    },
  };
}
