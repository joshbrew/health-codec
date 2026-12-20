import {
  boundedInteger,
  cleanText,
  clinicalAbortable,
  FhirError,
  type ClinicalRequest,
  type ClinicalHttpOptions,
} from "../integrations/fhir/http.js";
/** Canonical bounded clinical response ownership. JSON, NDJSON and binary protocol parsers stay in their integrations; transport handles tokens, deadlines, cancellation and concurrency. */
export function clinicalTransfer(
  options: ClinicalHttpOptions,
  Failure: new (
    code: FhirError["code"],
    status?: number,
  ) => FhirError = FhirError,
) {
  const fetcher = options.fetch ?? globalThis.fetch,
    timeout = boundedInteger(options.timeoutMs ?? 15000, 100, 120000),
    maxActive = boundedInteger(options.maxConcurrentRequests ?? 4, 1, 32),
    life = new AbortController();
  let active = 0;
  if (typeof fetcher !== "function") throw new Failure("input");
  return Object.freeze({
    signal: life.signal,
    close() {
      life.abort(new Failure("closed"));
    },
    async open(
      url: URL,
      init: {
        method: string;
        accept: string;
        authorize?: (signal: AbortSignal) => Promise<string>;
        prefer?: string;
      },
      request: ClinicalRequest = {},
      stream = false,
    ) {
      if (life.signal.aborted) throw new Failure("closed");
      if (
        !request ||
        typeof request !== "object" ||
        (request.signal !== undefined &&
          !(request.signal instanceof AbortSignal))
      )
        throw new Failure("input");
      if (active >= maxActive) throw new Failure("capacity");
      active++;
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined,
        reader: ReadableStreamDefaultReader<Uint8Array> | undefined,
        body: ReadableStream<Uint8Array> | null | undefined,
        disposed = false;
      const cancel = () => {
          if (reader) void reader.cancel().catch(() => {});
          else if (body) void body.cancel().catch(() => {});
        },
        abort = () =>
          controller.abort(
            new Failure(
              request.signal?.reason instanceof FhirError &&
                ["closed", "deadline"].includes(request.signal.reason.code)
                ? request.signal.reason.code
                : "aborted",
            ),
          ),
        close = () => controller.abort(new Failure("closed")),
        deadline = () => controller.abort(new Failure("deadline"));
      const dispose = () => {
        if (disposed) return;
        disposed = true;
        active--;
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        life.signal.removeEventListener("abort", close);
        controller.signal.removeEventListener("abort", onAbort);
        cancel();
      };
      const onAbort = () => dispose();
      timer = setTimeout(deadline, timeout);
      controller.signal.addEventListener("abort", onAbort, { once: true });
      request.signal?.addEventListener("abort", abort, { once: true });
      life.signal.addEventListener("abort", close, { once: true });
      if (request.signal?.aborted) abort();
      const check = () => {
        if (controller.signal.aborted) throw controller.signal.reason;
        if (disposed) throw new Failure("closed");
      };
      try {
        check();
        const headers = new Headers({ accept: init.accept });
        if (init.prefer) headers.set("prefer", init.prefer);
        if (init.authorize) {
          const token = cleanText(
            await clinicalAbortable(
              Promise.resolve().then(() => init.authorize!(controller.signal)),
              controller.signal,
            ),
            32768,
          );
          if (/\s/.test(token)) throw new Failure("protocol");
          headers.set("authorization", "Bearer " + token);
        }
        check();
        const response = await clinicalAbortable(
          Promise.resolve().then(async () => {
            const response = await fetcher(url.href, {
              method: init.method,
              headers,
              signal: controller.signal,
              redirect: "error",
              credentials: "omit",
              cache: "no-store",
              referrerPolicy: "no-referrer",
            });
            if (controller.signal.aborted) {
              void response.body?.cancel().catch(() => {});
              throw controller.signal.reason;
            }
            return response;
          }),
          controller.signal,
        );
        body = response.body;
        if (response.status >= 300 && response.status < 400)
          throw new Failure("http", response.status);
        if (response.url && response.url !== url.href)
          throw new Failure("origin");
        if (stream) clearTimeout(timer);
        reader = body?.getReader();
        const read = async () => {
          check();
          if (!reader) return { done: true as const, value: undefined };
          if (stream) timer = setTimeout(deadline, timeout);
          try {
            const value = await clinicalAbortable(
              reader.read(),
              controller.signal,
            );
            check();
            return value;
          } catch (error) {
            if (controller.signal.aborted) throw controller.signal.reason;
            if (error instanceof FhirError) throw error;
            throw new Failure("protocol");
          } finally {
            if (stream) clearTimeout(timer);
          }
        };
        return {
          response,
          read,
          dispose,
          check,
        };
      } catch (error) {
        dispose();
        if (controller.signal.aborted) throw controller.signal.reason;
        if (error instanceof FhirError) throw error;
        throw new Failure("protocol");
      }
    },
  });
}
