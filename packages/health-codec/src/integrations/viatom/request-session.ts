import type { CommandGattLink } from "../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../transports/bluetooth/types.js";
import {
  ViatomError,
  viatomGatt,
  type ViatomFrame,
  type ViatomWireFamily,
} from "./types.js";
import {
  createViatomDecoder,
  encodeViatomRequest,
  viatomBound,
} from "./codec.js";
import { createViatomCommandSession } from "./command-session.js";
type Exchange = (
  command: number,
  body?: Uint8Array,
  sequence?: number,
) => Promise<ViatomFrame>;
/** Strict reviewed A5 request facade on the shared command/push lifecycle. */
export function createViatomRequestSession(
  input: {
    readonly family: Exclude<ViatomWireFamily, "oxy" | "oxy2" | "pf10aw1">;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (
      signal: AbortSignal,
      fail: (error?: unknown) => void,
    ) => CommandGattLink | Promise<CommandGattLink>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly writePauseMs?: number;
    readonly maxPayloadBytes?: number;
    readonly initialSequence?: number;
    readonly responseCounter?: "echo-request" | "preserve";
    readonly responseStatus: number;
    readonly accessRequiredStatus?: number;
    readonly initialize: (exchange: Exchange) => Promise<void>;
  },
  pushBinding?: (frame: ViatomFrame) => boolean,
) {
  const o = { ...input };
  if (
    ![
      "er1",
      "er2",
      "er3",
      "ecn",
      "lepod",
      "bp2",
      "bp2w",
      "lpbp2w",
      "bp3",
    ].includes(o.family) ||
    !["echo-request", "preserve"].includes(o.responseCounter ?? "echo-request")
  )
    throw new ViatomError("input");
  const responseStatus = viatomBound(o.responseStatus, 0, 255);
  if (o.accessRequiredStatus !== undefined)
    viatomBound(o.accessRequiredStatus, 0, 255);
  return createViatomCommandSession<ViatomFrame>({
    ...o,
    protocol: viatomGatt.oxy,
    // Separate internal argument prevents untyped caller option spreads from enabling push in demand facades.
    onUnsolicited: pushBinding,
    rejectPartialWithoutRequest: !pushBinding,
    decoder: createViatomDecoder(o.family, o.maxPayloadBytes),
    encode: (command, sequence, body) =>
      encodeViatomRequest(o.family, command, sequence, body),
    matches: (frame, sequence) =>
      (o.responseCounter ?? "echo-request") === "preserve" ||
      frame.sequence === sequence,
    validate: (frame) => {
      if (frame.status !== responseStatus)
        throw new ViatomError(
          frame.status === o.accessRequiredStatus
            ? "access-required"
            : "device",
          frame.status,
        );
    },
  });
}
