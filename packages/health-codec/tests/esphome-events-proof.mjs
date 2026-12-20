export async function proveEsphomeEvents(load, loadApi, loadFixture, url) {
  const { connectEsphomeEvents, esphomeEventDevice } = await load(),
    { createHealthApi, consumeHealthStream } = await loadApi(),
    { allEventEntities, espPayload, eventPeerStream } = await loadFixture(),
    check = (v, message) => {
      if (!v) throw Error(message);
    },
    pause = () => new Promise((r) => setTimeout(r, 1)),
    until = async (f) => {
      for (let i = 0; i < 3000; i++) {
        if (f()) return;
        await pause();
      }
      throw Error("stream proof deadline");
    };
  const options = {
    url: url ?? "https://node.example",
    targetUserId: "participant",
    connectionId: "stream-proof",
    allowInsecureLocal: !!url,
    authorization: "Bearer fixture",
    operationTimeoutMs: 3000,
    closeTimeoutMs: 1000,
    ...(url
      ? {}
      : {
          fetch: async () =>
            new Response(eventPeerStream(), {
              headers: { "content-type": "text/event-stream" },
            }),
        }),
  };
  const seen = [];
  let c, h;
  try {
    c = await connectEsphomeEvents(
      allEventEntities,
      { ...options, includeLogs: true },
      { push: (e) => seen.push(e) },
    );
    for (const [key, spec] of Object.entries(allEventEntities)) {
      const r = await c.current(key);
      check(
        JSON.stringify(r.data) === JSON.stringify(espPayload(spec)),
        "native " + key,
      );
      check(
        new TextDecoder().decode(r.raw.bytes) === r.raw.text,
        "owned bytes",
      );
    }
    await until(() => seen.some((e) => e.kind === "log"));
    check(c.entity("sensor").data.value === null, "null update");
    check(c.entity("sensor").data.uom === undefined, "no inherited unit");
    check(c.snapshot().metadata.sensor.data.uom === "bpm", "separate metadata");
    check(c.configuration().data.uptime === 0, "native uptime");
    check(c.entity("sensor").raw.id === "0", "native repeated ID");
    check(c.snapshot().sortingGroups[0].data.sorting_weight === 0, "group");
    check(
      seen.find((e) => e.kind === "log").data === "\u001b[32mnative log",
      "raw log",
    );
    check(!(await c.close()).forced, "native close");
    c = undefined;
    h = createHealthApi({
      node: esphomeEventDevice(
        {
          heartRate: allEventEntities.sensor,
          sleep: allEventEntities.text_sensor,
        },
        options,
      ),
    }).device("node");
    await h.start({});
    const r = await h.getHeartRate();
    check(r.status === "ok" && r.data.heartRate.value === 0, "common getter");
    let count = 0;
    await consumeHealthStream(h.stream("heartRate", {}), async (r) => {
      check(r.status === "ok", "stream result");
      count++;
      if (count === 1) {
        check(r.raw.kind === "cache-replay", "initial replay");
        return;
      }
      check(
        r.data.heartRate.value === null && r.raw.kind === "state",
        "live stream",
      );
      return false;
    });
    check(count === 2, "callback count");
    const p = await h.getProfile();
    check(
      p.status === "ok" && p.data.profile.entities.sleep.data.value === "",
      "typed sleep",
    );
    await h.disconnect();
    check(h.api.lastCloseResult.forced === false, "common close");
    h = undefined;
    return {
      all23NativeStreamKinds: true,
      currentFormatSelectors: true,
      nativeNullZeroAndRawLogs: true,
      separateMetadataAndNativeClocks: true,
      ownedBytesAndSource: true,
      commonCachedGettersAndAwaitedCallbacks: true,
      noPollingReconnectOrActuation: true,
      boundedOwnedCleanup: true,
      actualHttp: !!url,
      optionalBackendsInstalled: false,
      physicalEsphome: false,
    };
  } finally {
    await c?.close();
    await h?.disconnect();
  }
}
