import type { HealthMetric, HealthSetupAction } from "../api/types.js";
export type HealthRpcErrorCode =
  | "input"
  | "unauthorized"
  | "forbidden"
  | "busy"
  | "capacity"
  | "session"
  | "deadline"
  | "source"
  | "transport"
  | "workflow"
  | "closed";
/** Diagnostics never carry native exceptions,request parameters,credentials or health records. */
export class HealthRpcError extends Error {
  constructor(
    readonly code: HealthRpcErrorCode,
    readonly action?: HealthSetupAction,
  ) {
    super(`Health RPC: ${code}`);
    this.name = "HealthRpcError";
  }
}
export interface HealthRpcCommand {
  readonly operation: string;
  readonly deviceId?: string;
  readonly request?: unknown;
  readonly metric?: HealthMetric;
  readonly streamId?: string;
  readonly command?: string;
}
export type HealthRpcReply =
  | { readonly ok: true; readonly value: unknown }
  | {
      readonly ok: false;
      readonly error: { readonly code: HealthRpcErrorCode };
    };
export interface HealthRpcTransport {
  request(
    command: HealthRpcCommand,
    options?: { signal?: AbortSignal },
  ): Promise<unknown>;
  close(): Promise<void>;
}

/** Bounded request admission for HTTP/socket/custom RPC adapters. Learn only from an authenticated host listing (or a trusted local worker).
 * Separate ordinary/reserved lanes share the configured limit;one additional terminal close is admitted.
 * Admission never grants device permission. Release only when the request has settled or its owning session has been destroyed.
 */
export class HealthRpcAdmission {
  private readonly reserved = new Map<string, Set<string>>();
  private readonly active = { ordinary: 0, reserved: 0, terminal: 0 };
  constructor(readonly maxPending = 4) {
    if (!Number.isSafeInteger(maxPending) || maxPending < 1 || maxPending > 32)
      throw new HealthRpcError("input");
  }
  /** Snapshot advertised reserved names;unknown names or malformed metadata fail before replacing the current policy. */
  learn(listing: unknown): void {
    const devices = (listing as { devices?: unknown })?.devices;
    if (!Array.isArray(devices) || devices.length > 128)
      throw new HealthRpcError("transport");
    const next = new Map<string, Set<string>>();
    for (const item of devices) {
      const id = item?.source?.handleId,
        names =
          item?.capabilities?.reservedCommands === undefined
            ? []
            : item.capabilities.reservedCommands,
        commands = item?.capabilities?.commands;
      if (
        typeof id !== "string" ||
        !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(id) ||
        next.has(id) ||
        ["constructor", "prototype", "__proto__"].includes(id) ||
        !Array.isArray(commands) ||
        commands.length > 128 ||
        commands.some(
          (n) =>
            typeof n !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(n),
        ) ||
        !Array.isArray(names) ||
        names.length > 128 ||
        new Set(names).size !== names.length ||
        names.some((n) => typeof n !== "string" || !commands.includes(n))
      )
        throw new HealthRpcError("transport");
      next.set(id, new Set(names));
    }
    this.reserved.clear();
    for (const [id, names] of next) this.reserved.set(id, names);
  }
  lane(command: HealthRpcCommand): "ordinary" | "reserved" | "terminal" {
    if (command.operation === "close") return "terminal";
    if (
      command.operation === "disconnect" ||
      (command.operation === "command" &&
        this.reserved.get(command.deviceId ?? "")?.has(command.command ?? ""))
    )
      return "reserved";
    return "ordinary";
  }
  /** No queue. The returned release is idempotent and does not depend on subsequent policy changes. */
  acquire(command: HealthRpcCommand): () => void {
    const lane = this.lane(command),
      max = lane === "terminal" ? 1 : this.maxPending;
    if (this.active[lane] >= max) throw new HealthRpcError("busy");
    this.active[lane]++;
    let held = true;
    return () => {
      if (held) {
        held = false;
        this.active[lane]--;
      }
    };
  }
}
