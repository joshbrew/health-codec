import { createBrowserGatewaySession } from "../../bridges/browser.js";
import type { BrowserGatewaySetup } from "../../api/bridges.js";
import type { NirsDeviceOptions } from "./lsl.js";
export type PinnedNirsGateway = Omit<
  BrowserGatewaySetup,
  "signal" | "processing"
>;
export type PinnedNirsGatewayConnection = Pick<
  ReturnType<typeof createBrowserGatewaySession>,
  "ready" | "closed" | "read" | "clockCorrection" | "close"
>;
export type PinnedNirsGatewayOptions = Omit<
  NirsDeviceOptions<Record<string, never>, PinnedNirsGatewayConnection>,
  "connect"
> & { readonly gateway: PinnedNirsGateway };
function dataObject(
  value: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new TypeError("Invalid NIRS gateway options");
  const own = Reflect.ownKeys(value),
    out: Record<string, unknown> = Object.create(null);
  if (own.length > keys.length)
    throw new TypeError("Invalid NIRS gateway options");
  for (const key of own) {
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (typeof key !== "string" || !keys.includes(key) || !("value" in d))
      throw new TypeError("Invalid NIRS gateway options");
    out[key] = d.value;
  }
  return out;
}
/** One existing browser worker;gateway credentials and stream choice are fixed
 * by the host. Empty start({});all observed NIRS publisher pins still apply.
 * No native library/vendor app is loaded into the browser. */
export function pinnedNirsGatewayOptions(
  input: PinnedNirsGatewayOptions,
): NirsDeviceOptions<Record<string, never>, PinnedNirsGatewayConnection> {
  const raw = dataObject(input, [
    "gateway",
    "emptyPollMs",
    "maxEmptyPollMs",
    "maxSamples",
    "maxPoints",
    "maxRetainedBytes",
    "validateDescriptor",
  ]);
  const { gateway: _rawGateway, ...limits } = raw;
  const gateway = dataObject(_rawGateway, [
    "url",
    "token",
    "streamId",
    "timeoutMs",
    "workerUrl",
  ]) as unknown as PinnedNirsGateway;
  if (
    !gateway ||
    typeof gateway.token !== "string" ||
    !gateway.token.length ||
    gateway.token.length > 8192 ||
    gateway.token.includes("\0") ||
    typeof gateway.streamId !== "string" ||
    !gateway.streamId.length ||
    gateway.streamId.length > 1024 ||
    /[\x00-\x1f\x7f]/.test(gateway.streamId)
  )
    throw new TypeError("Invalid NIRS gateway");
  if (
    typeof gateway.url !== "string" ||
    !gateway.url.length ||
    gateway.url.length > 8192 ||
    /[\x00-\x1f\x7f]/.test(gateway.url)
  )
    throw new TypeError("Invalid NIRS gateway URL");
  const url = new URL(gateway.url);
  if (
    !["ws:", "wss:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.hash
  )
    throw new TypeError("Invalid NIRS gateway URL");
  if (
    gateway.timeoutMs !== undefined &&
    (!Number.isSafeInteger(gateway.timeoutMs) ||
      gateway.timeoutMs < 1 ||
      gateway.timeoutMs > 120000)
  )
    throw new TypeError("Invalid NIRS gateway deadline");
  let workerUrl: URL | undefined;
  if (gateway.workerUrl !== undefined) {
    if (!(gateway.workerUrl instanceof URL))
      throw new TypeError("Invalid NIRS gateway worker URL");
    const href = URL.prototype.toString.call(gateway.workerUrl);
    if (href.length > 8192)
      throw new TypeError("Invalid NIRS gateway worker URL");
    workerUrl = new URL(href);
  }
  const fixed = {
    url: url.href,
    token: gateway.token,
    streamId: gateway.streamId,
    timeoutMs: gateway.timeoutMs,
    ...(workerUrl === undefined ? {} : { workerUrl }),
  };
  return {
    ...limits,
    connect: (setup: Record<string, never>): PinnedNirsGatewayConnection => {
      if (
        !setup ||
        typeof setup !== "object" ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(setup)) ||
        Reflect.ownKeys(setup).length
      )
        throw new TypeError("NIRS gateway setup is host-pinned");
      return createBrowserGatewaySession(fixed);
    },
  };
}
