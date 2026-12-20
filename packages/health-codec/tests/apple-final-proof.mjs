/** Portable cross-route JS contract proof. No native Apple framework is loaded. */
export async function appleFinalRoutes(load, fixture) {
  const definitions = [
    [
      "apple-haptics",
      "connectAppleHaptics",
      "appleHapticsFixture",
      "AppleHapticsError",
    ],
    [
      "apple-uikit",
      "connectUIKitFeedback",
      "uikitFixture",
      "UIKitFeedbackError",
    ],
    [
      "apple-watchkit",
      "connectWatchKitFeedback",
      "watchKitFixture",
      "WatchKitFeedbackError",
    ],
    [
      "apple-appkit",
      "connectAppKitFeedback",
      "appKitFixture",
      "AppKitFeedbackError",
    ],
    [
      "apple-gamecontroller",
      "connectGameControllerHaptics",
      "gameControllerFixture",
      "AppleHapticsError",
    ],
  ];
  return Promise.all(
    definitions.map(async ([name, connect, make, error]) => {
      const m = await load(name),
        f = await fixture(name);
      return {
        name,
        connect: m[connect],
        make: f[make],
        Error: m[error],
        options:
          name === "apple-gamecontroller"
            ? {
                target: {
                  controllerId: "connection-a",
                  localityId: "sdk-left",
                },
              }
            : {},
        snapshot: (c) =>
          c.snapshot ? c.snapshot.bind(c) : (s) => c.command("snapshot", {}, s),
      };
    }),
  );
}
export async function proveAppleFinal(load, fixture) {
  const rows = await appleFinalRoutes(load, fixture),
    check = (v, s) => {
      if (!v) throw Error(s);
    },
    reject = async (fn, row, code) => {
      try {
        await fn();
      } catch (e) {
        check(
          e instanceof row.Error && e.code === code,
          row.name + " expected " + code,
        );
        return;
      }
      throw Error("Unexpected success:" + row.name);
    };
  for (const row of rows) {
    const f = row.make();
    await reject(
      () =>
        row.connect({
          bridge: f.bridge,
          ...row.options,
          signal: { aborted: false },
        }),
      row,
      "input",
    );
    check(f.calls.length === 0, "bad signal opened native host");
    const c = await row.connect({ bridge: f.bridge, ...row.options });
    check(
      f.calls.every((r) => r.method === "open"),
      "setup output",
    );
    await reject(() => row.snapshot(c)({ aborted: false }), row, "input");
    check(f.calls.length === 1, "bad operation signal crossed bridge");
    await row.snapshot(c)();
    await c.close();
    check(c.closed, "close");
  }
  for (const row of rows.filter((r) =>
    ["apple-haptics", "apple-gamecontroller"].includes(r.name),
  )) {
    const f = row.make(),
      reported = [];
    let mutated = 0;
    const options = {
      bridge: f.bridge,
      ...row.options,
      onEvent: async () => {
        throw Error("async event failure");
      },
      onCallbackError: async (e) => {
        reported.push(e);
        throw Error("report failure");
      },
    };
    const c = await row.connect(options);
    options.onEvent = () => mutated++;
    options.onCallbackError = () => mutated++;
    if (row.name === "apple-haptics") f.emit({ kind: "completed" });
    else f.emit(c.api.opened.session, { kind: "completed" });
    await new Promise((r) => setTimeout(r, 0));
    check(
      reported.length === 1 && mutated === 0,
      "callback snapshot/async failure",
    );
    await c.close();
    const g = row.make(),
      request = g.bridge.request;
    g.bridge.request = (m, r) =>
      m === "close"
        ? Promise.resolve({ session: r.session, stopped: true })
        : request(m, r);
    const invalid = await row.connect({ bridge: g.bridge, ...row.options });
    check(
      (await invalid.close()).native === "failed",
      "invalid receipt acknowledged",
    );
  }
  check(rows[0].Error === rows[4].Error, "canonical error identity");
  return {
    fixtureOnly: true,
    nativeApple: false,
    optionalBackendInstalled: false,
    routes: rows.map((r) => r.name),
    noSetupOutput: true,
    setupSignalValidation: true,
    operationSignalValidation: true,
    callbacksSnapshotted: true,
    asyncCallbackErrorsIsolated: true,
    malformedCloseQuarantined: true,
    canonicalCoreControllerError: true,
  };
}
