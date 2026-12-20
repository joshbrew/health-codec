/** Canonical structural input owner shared by file parsers and supplied native sources. */
export interface OwnedInput<Payload> {
  readonly input: Payload;
  readonly close?: () => unknown | Promise<unknown>;
}
export interface OwnedInputOptions<Input, State, Payload> {
  readonly open: (
    input: Input,
    signal: AbortSignal,
  ) => OwnedInput<Payload> | Promise<OwnedInput<Payload>>;
  readonly initialize: (input: Payload, signal: AbortSignal) => Promise<State>;
  readonly finalize?: (state: State) => Promise<unknown>;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
}
export interface OwnedInputErrors {
  readonly create: (
    code: "input" | "closed" | "busy" | "aborted" | "deadline" | "source-error",
  ) => Error;
  readonly sanitize: (error: unknown) => Error;
}
/** One owner,one operation,late-open fencing and bounded cleanup receipts. No protocol/parser or backend imports. */
export function createOwnedInputSession<Input, State, Payload>(
  input: Input,
  configuration: OwnedInputOptions<Input, State, Payload>,
  signal: AbortSignal,
  errors: OwnedInputErrors,
) {
  const bound = (n: number | undefined, d: number, max: number) => {
    const value = n === undefined ? d : n;
    if (!Number.isSafeInteger(value) || value < 1 || value > max)
      throw errors.create("input");
    return value;
  };
  if (signal.aborted) throw errors.create("aborted");
  const options = { ...configuration },
    timeout = bound(options.timeoutMs, 5000, 300000),
    closeTimeout = bound(options.closeTimeoutMs, 2000, 30000),
    life = new AbortController();
  if (
    typeof options.open !== "function" ||
    typeof options.initialize !== "function"
  )
    throw errors.create("input");
  let cleanupConfirmed = false,
    upstreamUnconfirmed = false,
    closed = false,
    busy = false,
    owned: OwnedInput<Payload> | undefined,
    state: State | undefined,
    initialized = false,
    pending: Promise<unknown> | undefined,
    closing: Promise<{ readonly forced: boolean }> | undefined,
    releasing: Promise<void> | undefined;
  const release = () =>
    (releasing ??= Promise.resolve().then(async () => {
      try {
        const receipt = await owned?.close?.();
        if (
          receipt &&
          typeof receipt === "object" &&
          "forced" in receipt &&
          receipt.forced !== false
        )
          throw errors.create("source-error");
      } finally {
        owned = undefined;
      }
    }));
  const run = async <T>(operation: () => Promise<T>): Promise<T> => {
    if (closed) throw errors.create("closed");
    if (busy) throw errors.create("busy");
    busy = true;
    const until = performance.now() + timeout;
    let failure: unknown,
      timer: ReturnType<typeof setTimeout> | undefined,
      abort = () => {};
    const stopped = new Promise<never>((_, reject) => {
      abort = () => {
        failure ??= errors.create("aborted");
        reject(failure);
      };
      life.signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => {
        failure ??= errors.create("deadline");
        closed = true;
        life.abort();
        reject(failure);
      }, timeout);
    });
    const work = (async () => {
      try {
        const value = await operation();
        if (performance.now() >= until) throw errors.create("deadline");
        if (life.signal.aborted) throw failure ?? errors.create("aborted");
        return value;
      } catch (e) {
        // Preserve a native opener/subsystem's unconfirmed cleanup even when
        // its exception is sanitized and no usable input handle was returned.
        if (e && typeof e === "object") {
          const receipt = Object.getOwnPropertyDescriptor(e, "closeResult");
          if (
            receipt &&
            "value" in receipt &&
            receipt.value &&
            typeof receipt.value === "object"
          ) {
            const forced = Object.getOwnPropertyDescriptor(
              receipt.value,
              "forced",
            );
            if (forced && "value" in forced && forced.value === true)
              upstreamUnconfirmed = true;
          }
        }
        throw errors.sanitize(e);
      } finally {
        if (closed && owned) await release();
      }
    })();
    pending = work;
    try {
      return await Promise.race([work, stopped]);
    } catch (e) {
      closed = true;
      life.abort();
      void work.catch(() => {});
      throw errors.sanitize(e);
    } finally {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
      void work.then(
        () => {
          busy = false;
          if (pending === work) pending = undefined;
        },
        () => {
          busy = false;
          if (pending === work) pending = undefined;
        },
      );
    }
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    life.abort();
    signal.removeEventListener("abort", abortOuter);
    const cleanup = (async () => {
      // An opener can synchronously abort its caller before run() assigns pending.
      // Wait one microtask before capturing that work so late handles stay owned.
      await Promise.resolve();
      const work = pending;
      await work?.catch(() => {});
      try {
        if (initialized) await options.finalize?.(state!);
      } finally {
        try {
          await release();
        } finally {
          state = undefined;
          initialized = false;
        }
      }
    })();
    return (closing = new Promise<{ readonly forced: boolean }>((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
      cleanup.then(
        () => {
          clearTimeout(timer);
          cleanupConfirmed = !upstreamUnconfirmed;
          resolve({ forced: upstreamUnconfirmed });
        },
        () => {
          clearTimeout(timer);
          resolve({ forced: true });
        },
      );
    }));
  };
  const abortOuter = () => {
    void close();
  };
  signal.addEventListener("abort", abortOuter, { once: true });
  const ready = run(async () => {
    owned = await options.open(input, life.signal);
    if (
      !owned ||
      !("input" in owned) ||
      (owned.close !== undefined && typeof owned.close !== "function")
    )
      throw errors.create("input");
    if (life.signal.aborted) {
      await release();
      throw errors.create("aborted");
    }
    state = await options.initialize(owned.input, life.signal);
    initialized = true;
    // Readiness must not retain a fulfilled promise containing a large decoded/parser state.
  });
  if (signal.aborted) abortOuter();
  return Object.freeze({
    ready,
    get cleanupConfirmed() {
      return cleanupConfirmed;
    },
    get closed() {
      return closed;
    },
    state: () => {
      if (closed || !initialized) throw errors.create("closed");
      return state!;
    },
    run: <T>(operation: (state: State, signal: AbortSignal) => Promise<T>) =>
      run(async () => operation(state!, life.signal)),
    close,
  });
}
