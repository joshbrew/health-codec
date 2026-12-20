import { isIP } from "node:net";
import {
  IntersonRfError as E,
  intersonRfDevice,
} from "health-codec/local/interson";
import { OpenIgtLinkError } from "health-codec/clinical/openigtlink";
import { connectOpenIgtLink } from "../../openigtlink.mjs";
import {
  nativeObject,
  nativeInteger,
} from "../../transports/process/native-validation.mjs";
const tcpKeys = [
  "host",
  "port",
  "maxBodyBytes",
  "maxChunkBytes",
  "maxMessagesPerPush",
  "maxMetadataEntries",
  "maxMetadataBytes",
  "maxBufferedBytes",
  "connectTimeoutMs",
  "readTimeoutMs",
  "frameTimeoutMs",
  "closeTimeoutMs",
];
const sourceKeys = [
  "maxRetainedBytes",
  "timeoutMs",
  "closeTimeoutMs",
  "maxNativeBytes",
  "maxNativeNodes",
  "maxNativeDepth",
  "emptyPollMs",
  "maxEmptyPollMs",
  "maxSkippedReadings",
];
function options(input, device) {
  const o = nativeObject(
    input,
    ["format", "deviceName", ...tcpKeys, ...(device ? sourceKeys : ["signal"])],
    E,
  );
  if (
    (o.format !== "seemore-sdk1-rf" && o.format !== "simpli-array-sdk2-rf") ||
    typeof o.deviceName !== "string" ||
    !/^[\x20-\x7e]{1,20}$/.test(o.deviceName) ||
    typeof o.host !== "string" ||
    !isIP(o.host)
  )
    throw new E("input");
  nativeInteger(o.port, 1, 65535, E);
  if (!device && o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new E("input");
  return Object.freeze(o);
}
const pick = (o, keys) =>
  Object.fromEntries(
    keys.filter((k) => Object.hasOwn(o, k)).map((k) => [k, o[k]]),
  );
const nativeError = (error) => {
  if (error instanceof E) return error;
  const failure = new E(
    error instanceof OpenIgtLinkError &&
      [
        "input",
        "format",
        "capacity",
        "aborted",
        "closed",
        "busy",
        "deadline",
        "checksum",
        "truncated",
        "unsupported",
        "transport",
      ].includes(error.code)
      ? error.code
      : "source-error",
  );
  if (error instanceof OpenIgtLinkError && error.closeResult)
    Object.defineProperty(failure, "closeResult", { value: error.closeResult });
  return failure;
};
/** One explicit receive-only RF channel. Other native messages remain events;selected malformed RF fails.
 * No GET/STT/STP,probe control,SDK discovery,reconnect or scan conversion. */
export async function connectIntersonOpenIgtLink(input) {
  const o = options(input, false),
    lines = o.format === "seemore-sdk1-rf" ? 241 : 127;
  let link,
    reading = false;
  try {
    link = await connectOpenIgtLink({
      ...pick(o, tcpKeys),
      ...(o.signal ? { signal: o.signal } : {}),
    });
  } catch (error) {
    throw nativeError(error);
  }
  return Object.freeze({
    format: o.format,
    api: Object.freeze({ connection: () => link }),
    close: () => link.close(),
    async read(signal) {
      if (!(signal instanceof AbortSignal)) throw new E("input");
      if (signal.aborted) throw new E("aborted");
      // Reject competing consumers before installing cancellation or entering
      // the protocol reader: a busy caller must not close the active owner.
      if (reading) throw new E("busy");
      reading = true;
      const abort = () => {
        void link.close();
      };
      signal.addEventListener("abort", abort, { once: true });
      try {
        const next = await link.messages.next();
        if (signal.aborted) throw new E("aborted");
        if (next.done) return { kind: "end" };
        const native = next.value,
          m = native.message;
        if (m.kind !== "image" || m.header.deviceName !== o.deviceName)
          return { kind: "event", native };
        if (
          m.scalarName !== "int16" ||
          m.components !== 1 ||
          m.size[0] !== 2048 ||
          m.size[1] !== lines ||
          m.size[2] !== 1 ||
          m.subvolume.offset.some((n) => n !== 0) ||
          m.subvolume.size.some((n, i) => n !== m.size[i])
        )
          throw new E("format");
        let data = m.pixelBytes;
        if (m.endian === "big") {
          data = data.slice();
          for (let i = 0; i < data.length; i += 2) {
            const byte = data[i];
            data[i] = data[i + 1];
            data[i + 1] = byte;
          }
        }
        return { kind: "rf", data, native };
      } catch (error) {
        await link.close();
        throw nativeError(error);
      } finally {
        signal.removeEventListener("abort", abort);
        reading = false;
      }
    },
  });
}
/** Host-pinned endpoint/format/name. Empty generic setup cannot retarget the native peer. */
export function intersonOpenIgtLinkDevice(input) {
  const o = options(input, true);
  return intersonRfDevice({
    format: o.format,
    ...pick(o, sourceKeys),
    maxNativeBytes: o.maxNativeBytes ?? 2097152,
    open: (setup, signal) => {
      nativeObject(setup, [], E);
      return connectIntersonOpenIgtLink({
        ...pick(o, ["format", "deviceName", ...tcpKeys]),
        signal,
      });
    },
  });
}
