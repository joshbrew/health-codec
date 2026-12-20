// src/rpc/types.ts
var HealthRpcError = class extends Error {
  constructor(code, action) {
    super(`Health RPC: ${code}`);
    this.code = code;
    this.action = action;
    this.name = "HealthRpcError";
  }
  code;
  action;
};
var HealthRpcAdmission = class {
  constructor(maxPending = 4) {
    this.maxPending = maxPending;
    if (!Number.isSafeInteger(maxPending) || maxPending < 1 || maxPending > 32)
      throw new HealthRpcError("input");
  }
  maxPending;
  reserved = /* @__PURE__ */ new Map();
  active = { ordinary: 0, reserved: 0, terminal: 0 };
  /** Snapshot advertised reserved names;unknown names or malformed metadata fail before replacing the current policy. */
  learn(listing) {
    const devices = listing?.devices;
    if (!Array.isArray(devices) || devices.length > 128)
      throw new HealthRpcError("transport");
    const next = /* @__PURE__ */ new Map();
    for (const item of devices) {
      const id = item?.source?.handleId, names = item?.capabilities?.reservedCommands === void 0 ? [] : item.capabilities.reservedCommands, commands = item?.capabilities?.commands;
      if (typeof id !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(id) || next.has(id) || ["constructor", "prototype", "__proto__"].includes(id) || !Array.isArray(commands) || commands.length > 128 || commands.some(
        (n) => typeof n !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(n)
      ) || !Array.isArray(names) || names.length > 128 || new Set(names).size !== names.length || names.some((n) => typeof n !== "string" || !commands.includes(n)))
        throw new HealthRpcError("transport");
      next.set(id, new Set(names));
    }
    this.reserved.clear();
    for (const [id, names] of next) this.reserved.set(id, names);
  }
  lane(command) {
    if (command.operation === "close") return "terminal";
    if (command.operation === "disconnect" || command.operation === "command" && this.reserved.get(command.deviceId ?? "")?.has(command.command ?? ""))
      return "reserved";
    return "ordinary";
  }
  /** No queue. The returned release is idempotent and does not depend on subsequent policy changes. */
  acquire(command) {
    const lane = this.lane(command), max = lane === "terminal" ? 1 : this.maxPending;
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
};
export {
  HealthRpcAdmission,
  HealthRpcError
};
