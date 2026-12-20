/** Explicit native controls. No call occurs while constructing this handle. */
export function pluxControls({
  issue,
  state,
  close,
  ErrorType,
  calendar,
  acquisition,
  fault,
}) {
  const input = () => {
    throw new ErrorType("input");
  };
  const memory = () => {
    if (state().deviceClass !== "MemoryDev") throw new ErrorType("unsupported");
  };
  const stopped = () => {
    if (state().active) throw new ErrorType("busy");
  };
  const native = async (
    operation,
    request,
    requiresMemory = false,
    idle = false,
  ) => {
    if (requiresMemory) memory();
    if (idle) stopped();
    const receipt = await issue(operation, { request });
    if (
      receipt?.operation !== operation ||
      receipt.sdkReturned !== true ||
      !Object.hasOwn(receipt, "nativeResult")
    ) {
      fault();
      throw new ErrorType("schema");
    }
    return receipt;
  };
  const wallTime = (value) => {
    if (
      !value ||
      typeof value !== "object" ||
      Object.keys(value).some(
        (k) =>
          ![
            "year",
            "month",
            "day",
            "hour",
            "minute",
            "second",
            "microsecond",
            "fold",
            "utcOffsetSeconds",
          ].includes(k),
      )
    )
      input();
    const normalized = calendar(value);
    if (normalized.utcOffsetSeconds !== null || normalized.fold !== 0) input();
    return normalized;
  };
  const scheduleKey = (value) => (value === 1 ? 1 : wallTime(value));
  return Object.freeze({
    setDOut(state) {
      if (typeof state !== "boolean")
        return Promise.reject(new ErrorType("input"));
      return native("setDOut", { state });
    },
    async setTime(time) {
      return native("setTime", wallTime(time), true, true);
    },
    async addSchedule(value) {
      if (
        !value ||
        typeof value !== "object" ||
        Array.isArray(value) ||
        Object.keys(value).some(
          (k) =>
            ![
              "startTime",
              "duration",
              "baseFreq",
              "sources",
              "text",
              "nSessions",
              "repeatPeriod",
            ].includes(k),
        )
      )
        input();
      const configured = acquisition(value),
        duration = value.duration ?? 0,
        text = value.text ?? "";
      if (
        !Number.isSafeInteger(duration) ||
        duration < 0 ||
        duration > 4294967295 ||
        typeof text !== "string" ||
        !text.isWellFormed() ||
        text.includes("\0") ||
        [...text].length > 70 ||
        (value.nSessions !== undefined && value.nSessions !== 1) ||
        (value.repeatPeriod !== undefined && value.repeatPeriod !== 0)
      )
        input();
      return native(
        "addSchedule",
        {
          startTime: scheduleKey(value.startTime),
          duration,
          baseFreq: configured.baseFreq,
          sources: configured.sources,
          text,
          nSessions: 1,
          repeatPeriod: 0,
        },
        true,
        true,
      );
    },
    async deleteSchedule(startTime) {
      return native("deleteSchedule", scheduleKey(startTime), true, true);
    },
    deleteAllSchedules() {
      return native("deleteAllSchedules", null, true, true);
    },
    deleteAllSessions() {
      return native("deleteAllSessions", null, true, true);
    },
    stopSessionAcq() {
      return native("stopSessionAcq", null, true);
    },
    async reset() {
      stopped();
      const receipt = await native("reset", null, false, true);
      return { ...receipt, close: await close() };
    },
  });
}

/** Common command inputs keep native method names;the server must separately allow each command. */
export function pluxControlCommands(run, ErrorType, restart) {
  const clean = (request) => {
    if (!request || typeof request !== "object" || Array.isArray(request))
      throw new ErrorType("input");
    if (
      request.signal !== undefined &&
      !(request.signal instanceof AbortSignal)
    )
      throw new ErrorType("input");
    const { signal, ...value } = request;
    return value;
  };
  const field = (request, key) => {
    const value = clean(request);
    if (Object.keys(value).length !== 1 || !Object.hasOwn(value, key))
      throw new ErrorType("input");
    return value[key];
  };
  const empty = (request) => {
    if (request !== undefined && Object.keys(clean(request)).length)
      throw new ErrorType("input");
  };
  return Object.freeze({
    start: (request, context) =>
      run(context, (c) => {
        empty(request);
        return restart(c);
      }),
    stop: (request, context) =>
      run(context, (c) => {
        empty(request);
        return c.stop();
      }),
    read: (request, context) =>
      run(context, (c) => {
        const value = request === undefined ? {} : clean(request);
        if (Object.keys(value).some((k) => k !== "maxFrames"))
          throw new ErrorType("input");
        return c.read(value);
      }),
    setDOut: (request, context) =>
      run(context, (c) => c.setDOut(field(request, "state"))),
    setTime: (request, context) =>
      run(context, (c) => c.setTime(clean(request))),
    addSchedule: (request, context) =>
      run(context, (c) => c.addSchedule(clean(request))),
    deleteSchedule: (request, context) =>
      run(context, (c) => c.deleteSchedule(field(request, "startTime"))),
    deleteAllSchedules: (request, context) =>
      run(context, (c) => {
        empty(request);
        return c.deleteAllSchedules();
      }),
    deleteAllSessions: (request, context) =>
      run(context, (c) => {
        empty(request);
        return c.deleteAllSessions();
      }),
    stopSessionAcq: (request, context) =>
      run(context, (c) => {
        empty(request);
        return c.stopSessionAcq();
      }),
    reset: (request, context) =>
      run(context, (c) => {
        empty(request);
        return c.reset();
      }),
  });
}
