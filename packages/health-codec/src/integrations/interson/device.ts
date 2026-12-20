import { pullDevice } from "../../api/pull.js";
import {
  intersonSourceOptions,
  openIntersonRfSource,
  intersonFields,
  intersonBound,
  intersonSourceKeys,
} from "./source.js";
import type { IntersonRfFormat } from "./types.js";
import { IntersonRfError as E } from "./types.js";
import type {
  IntersonRfSource,
  IntersonRfSourceOptions,
  IntersonRfDeviceOptions,
  IntersonRfConnection,
  IntersonRfReading,
  IntersonSourceNative,
} from "./source-types.js";
/** Familiar imaging/profile handles for one host-selected RF source. Starts only the supplied opener,
 * never discovers a USB device or runs SDK controls. Native host tools remain concrete on .api.connection().api.source(). */
export function intersonRfDevice<
  Input,
  const F extends IntersonRfFormat,
  S extends IntersonRfSource<F>,
>(input: IntersonRfDeviceOptions<Input, F, S>) {
  const selected = intersonFields(input, [
    ...intersonSourceKeys,
    "emptyPollMs",
    "maxEmptyPollMs",
    "maxSkippedReadings",
  ]);
  const { emptyPollMs, maxEmptyPollMs, maxSkippedReadings, ...sourceOptions } =
    selected;
  const options = intersonSourceOptions(
      sourceOptions as unknown as IntersonRfSourceOptions<Input, F, S>,
    ),
    firstWait = intersonBound(emptyPollMs, 10, 1000);
  type C = IntersonRfConnection<F, S>;
  type R = IntersonRfReading<F, IntersonSourceNative<S>>;
  let previous: C | undefined, failed: E | undefined;
  return pullDevice({
    id: "interson-rf-source",
    transport: "native",
    emptyPollMs: firstWait,
    maxEmptyPollMs: intersonBound(maxEmptyPollMs, 250, 5000, firstWait),
    maxSkippedReadings: intersonBound(maxSkippedReadings, 64, 4096),
    connect: async (setup: Input, signal: AbortSignal) => {
      if (
        (failed && !failed.cleanupConfirmed) ||
        (previous?.closed &&
          previous.api.lastCloseResult?.forced &&
          !previous.api.cleanupConfirmed)
      ) {
        const busy = new E("busy");
        Object.defineProperty(busy, "closeResult", { value: { forced: true } });
        throw busy;
      }
      try {
        const connection = await openIntersonRfSource(setup, options, signal);
        previous = connection;
        failed = undefined;
        return connection;
      } catch (error) {
        if (error instanceof E && error.closeResult?.forced) failed = error;
        throw error;
      }
    },
    isDone: (reading: R) => reading.done,
    routes: {
      imaging: {
        read: (c: C) => c.read(),
        select: (r: R) => (r.kind === "rf" || r.done ? r.frame : undefined),
      },
      events: { read: (c: C) => c.read(), select: (r: R) => r },
      profile: {
        readerKey: "profile",
        read: async (c: C): Promise<R> => ({
          kind: "profile",
          profile: c.profile,
          frame: null,
          native: undefined,
          nativeRetainedBytes: 0,
          done: true,
        }),
        select: (r: R) => r.profile,
      },
    },
  });
}
