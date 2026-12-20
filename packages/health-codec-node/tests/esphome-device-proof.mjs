export async function proveEsphomeDevice(load, loadApi, options) {
  const { esphomeNativeDevice } = await load(),
    { createHealthApi, consumeHealthStream } = await loadApi(),
    check = (v, m) => {
      if (!v) throw Error(m);
    };
  const h = createHealthApi({
    node: esphomeNativeDevice(
      {
        heartRate: { domain: "sensor", objectId: "pulse" },
        sleep: { domain: "text_sensor", name: "Sleep" },
        activity: { domain: "binary_sensor", key: 2 },
      },
      options,
    ),
  }).device("node");
  try {
    await h.start({});
    const r = await h.getHeartRate();
    check(r.status === "ok" && r.data.heartRate.state === 0, "native getter");
    check(
      r.raw.entity.data.unit_of_measurement === "bpm" &&
        r.data.heartRate.unit_of_measurement === undefined,
      "units separate",
    );
    check((await h.getSleep()).data.sleep.state === "", "empty text");
    check((await h.getActivity()).data.activity.state === false, "false");
    const profile = await h.getProfile();
    check(profile.data.profile.catalog.length === 5, "catalog");
    check(
      profile.data.profile.catalog.some(
        (d) => d.domain === "service" && d.data.args[0].name === "label",
      ),
      "service args",
    );
    check(
      (await h.getDevices()).data.devices.name === "fixture",
      "native device info",
    );
    let count = 0;
    await consumeHealthStream(h.stream("heartRate", {}), async (reading) => {
      check(reading.status === "ok", "stream");
      count++;
      if (count === 1) {
        check(reading.raw.kind === "cache-replay", "replay");
        queueMicrotask(
          () =>
            void h.api.connection().session.send("SubscribeStatesRequest", {}),
        );
        return;
      }
      check(reading.data.heartRate.state === 0, "live value");
      return false;
    });
    check(count === 2, "callback");
    check(h.api.connection().session.peer.authenticated, "native tools");
    await h.disconnect();
    check(h.api.lastCloseResult.forced === false, "close");
    return {
      selectedNativeGetters: true,
      metadataUnitsSeparate: true,
      nativeZeroFalseEmpty: true,
      catalogAndServices: true,
      fullNativeSession: true,
      commonReplayAndLiveCallback: true,
      ownedCleanup: true,
      optionalBackendsInstalled: false,
      physicalEsphome: false,
    };
  } finally {
    await h.disconnect();
  }
}
