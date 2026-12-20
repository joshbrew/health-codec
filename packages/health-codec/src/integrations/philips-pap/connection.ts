import { createSource } from "../../core/index.js";
import { createOwnedFileSession } from "../../files/owned-input.js";
import { HealthImportError } from "../../files/binary.js";
import { LocalDeviceError } from "../../api/callback.js";
import { openPhilipsPrs1 } from "./reader.js";
import { prs1Selector } from "./selector.js";
import type {
  PhilipsPrs1Selector,
  PhilipsPrs1DeviceOptions,
  PhilipsPrs1Metadata,
  PhilipsPrs1Reading,
} from "./types.js";

/** One canonical selected PRS1 parser/owner. Body projections run inside the same deadline/abort/exclusive operation as CRC. */
export function ownedPrs1Connection<
  Input,
  const S extends PhilipsPrs1Selector,
  R,
>(
  input: Input,
  inputOptions: PhilipsPrs1DeviceOptions<Input, S>,
  signal: AbortSignal,
  project: (reading: PhilipsPrs1Reading<S>) => R,
  validate?: (metadata: PhilipsPrs1Metadata<S>) => void,
) {
  const options = {
    ...inputOptions,
    expected: prs1Selector(inputOptions.expected),
    source: createSource(inputOptions.source),
  };
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError("input");
  const session = createOwnedFileSession(
    input,
    {
      open: options.open,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (bytes, life) => {
        const file = await openPhilipsPrs1(bytes, { ...options, signal: life });
        try {
          validate?.(file.metadata());
        } catch (error) {
          file.close();
          throw error;
        }
        return { file, exhausted: false };
      },
      finalize: async (s) => s.file.close(),
    },
    signal,
  );
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => session.state().file.metadata(),
    read: () =>
      session.run(async (s): Promise<R> => {
        if (s.exhausted) throw new LocalDeviceError("closed");
        const chunk = await s.file.read(),
          done = s.file.metadata().done;
        if (done) s.exhausted = true;
        return project({ source: options.source, chunk, done });
      }),
    close: session.close,
  });
}
