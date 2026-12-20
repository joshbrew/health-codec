import { createSource } from "../../core/index.js";
import { pullDevice } from "../../api/pull.js";
import { ownedPrs1Connection } from "./connection.js";
import { prs1Selector } from "./selector.js";
import type {
  PhilipsPrs1Selector,
  PhilipsPrs1DeviceOptions,
  PhilipsPrs1Connection,
  PhilipsPrs1Reading,
  PhilipsPrs1Chunk,
} from "./types.js";

/** Owned selected PRS1 chunk file. Setup validates first-header structure/checksum/pins only;payload CRC is checked on demand.
 * One exclusive cursor,whole-operation deadlines,abort/late-open cleanup and acknowledged native close use the shared file owner.
 */
export function connectPhilipsPrs1<
  Input,
  const S extends PhilipsPrs1Selector = {},
>(
  input: Input,
  inputOptions: PhilipsPrs1DeviceOptions<Input, S>,
  signal: AbortSignal,
): PhilipsPrs1Connection<S> {
  return ownedPrs1Connection(input, inputOptions, signal, (reading) => reading);
}
/** Finite getProfile/stream('profile') returns one original verified chunk,not interpreted therapy/sleep data.
 * Literal expected header pins narrow native data hints. .api.connection().metadata/read/close retain all unknown header/body bytes.
 * Every pull shares one cursor;no background prefetch,container resynchronization,body-format guessing or backend download.
 */
export function philipsPrs1Device<
  Input = undefined,
  const S extends PhilipsPrs1Selector = {},
>(inputOptions: PhilipsPrs1DeviceOptions<Input, S>) {
  const options = {
    ...inputOptions,
    expected: prs1Selector(inputOptions.expected),
    source: createSource(inputOptions.source),
  };
  const routes = {
    profile: {
      read: (c: PhilipsPrs1Connection<S>) => c.read(),
      select: (r: PhilipsPrs1Reading<S>): PhilipsPrs1Chunk<S> | null => r.chunk,
    },
  };
  return pullDevice<
    Input,
    PhilipsPrs1Connection<S>,
    PhilipsPrs1Reading<S>,
    typeof routes
  >({
    id: "philips-prs1:selected-file",
    transport: "file",
    connect: (input, signal) => connectPhilipsPrs1(input, options, signal),
    routes,
    isDone: (r) => r.done,
  });
}
