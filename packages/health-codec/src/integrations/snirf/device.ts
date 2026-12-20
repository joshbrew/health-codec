import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { SnirfError } from "./reader.js";
import type { SnirfRecording, SnirfTimeRequest } from "./types.js";

export interface SnirfDeviceOptions<
  Input,
  Connection extends SnirfRecording = SnirfRecording,
> {
  /** Fresh owned recording; cancellation must dispose an initializing backend too. */
  readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
  /** Exact paths e.g. /nirs1 and /nirs1/data2. Required when selection would be ambiguous. */
  readonly subject?: string;
  readonly series?: string;
  /** Default 1,024 rows. Native read/byte limits can impose a lower ceiling. */
  readonly batchRows?: number;
  readonly timeEncoding?: SnirfTimeRequest["timeEncoding"];
}
/** Finite, replayable file workflow: getter reads one bounded block; stream ends at EOF without polling.
 * Native manifest, auxiliary/event/extension reads remain on .api.connection(). */
export function snirfDevice<
  Input,
  Connection extends SnirfRecording = SnirfRecording,
>(options: SnirfDeviceOptions<Input, Connection>) {
  const rows = options.batchRows ?? 1024,
    open = options.open,
    subjectPath = options.subject,
    seriesPath = options.series,
    timeEncoding = options.timeEncoding;
  if (
    typeof open !== "function" ||
    !Number.isSafeInteger(rows) ||
    rows < 1 ||
    rows > 65536 ||
    (timeEncoding !== undefined &&
      !["auto", "explicit", "start-step"].includes(timeEncoding))
  )
    throw new SnirfError("input");
  let active:
    | { connection: Connection; subject: string; series: string; busy: boolean }
    | undefined;
  const api = Object.freeze({ connection: () => active?.connection });
  const stream = async function* (
    request: SnirfTimeRequest | undefined,
    context: HealthOperationContext<Connection>,
  ) {
    const state = active;
    if (
      !state ||
      state.connection !== context.session ||
      state.connection.closed
    )
      throw new SnirfError("closed");
    if (state.busy) throw new SnirfError("busy");
    state.busy = true;
    let start = request?.start ?? 0,
      remaining = request?.count ?? Infinity;
    const encoding = request?.timeEncoding ?? timeEncoding;
    if (
      !Number.isSafeInteger(start) ||
      start < 0 ||
      (remaining !== Infinity &&
        (!Number.isSafeInteger(remaining) || remaining < 0))
    ) {
      state.busy = false;
      throw new SnirfError("input");
    }
    const abort = () => {
      void state.connection.close().catch(() => {});
    };
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      if (context.signal.aborted) throw new SnirfError("aborted");
      const d =
        state.connection.manifest.datasets[state.series + "/dataTimeSeries"];
      const total = d?.shape?.[0];
      if (total === undefined) throw new SnirfError("schema");
      if (
        start > total ||
        (remaining !== Infinity && remaining > total - start)
      )
        throw new SnirfError("bounds");
      while (start < total && remaining > 0) {
        if (context.signal.aborted) throw new SnirfError("aborted");
        const count = Math.min(rows, remaining, total - start),
          block = await state.connection.readData(state.subject, state.series, {
            start,
            count,
            timeEncoding: encoding,
          });
        if (context.signal.aborted) throw new SnirfError("aborted");
        yield healthReading(block);
        start += count;
        remaining -= count;
      }
    } finally {
      state.busy = false;
      context.signal.removeEventListener("abort", abort);
    }
  };
  return Object.freeze({
    id: "snirf-file",
    transport: "file" as const,
    api,
    async setup(input: Input, context: HealthOperationContext) {
      if (active && !active.connection.closed) throw new SnirfError("busy");
      const connection = await open(input, context.signal);
      try {
        if (context.signal.aborted) throw new SnirfError("aborted");
        const subjects = connection.manifest.subjects,
          subject = subjectPath
            ? subjects.find((s) => s.path === subjectPath)
            : subjects.length === 1
              ? subjects[0]
              : undefined;
        if (!subject) throw new SnirfError("input");
        const series =
          seriesPath ??
          (subject.data.length === 1 ? subject.data[0] : undefined);
        if (!series || !subject.data.includes(series))
          throw new SnirfError("input");
        active = { connection, subject: subject.path, series, busy: false };
        return healthReady(connection);
      } catch (e) {
        await connection.close();
        throw e;
      }
    },
    async disconnect(context: HealthOperationContext<Connection>) {
      await context.session?.close();
    },
    async getNirs(
      request: SnirfTimeRequest | undefined,
      context: HealthOperationContext<Connection>,
    ) {
      const iterator = stream(request, context);
      try {
        const item = await iterator.next();
        if (item.done) throw new SnirfError("input");
        return item.value;
      } finally {
        await iterator.return(undefined);
      }
    },
    streams: Object.freeze({ nirs: stream }),
  });
}
