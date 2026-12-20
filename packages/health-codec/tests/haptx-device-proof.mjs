export async function runDeviceProof({ entry, apiEntry, fixture }) {
  const { haptxRosDevice } = await import(entry),
    { createHealthApi, consumeHealthStream } = await import(apiEntry),
    { hostFixture, pose } = await import(fixture),
    f = hostFixture(),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition });
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  check(f.state.opens === 0, "inert");
  try {
    const d = await api.device("glove").start();
    check(d.api.connection() === f.state.connection, "native");
    const p = await d.getProfile();
    check(p.data.profile.subscriptionId === "subscription-1", "profile");
    let sent = f.emit();
    const reading = await d.getActivity();
    await sent;
    check(
      Object.is(reading.data.activity.message.th.transform.translation.x, -0),
      "source float",
    );
    check(reading.raw === reading.data.activity, "raw source");
    const work = consumeHealthStream(d.stream("events"), async (r) => {
      check(
        r.status === "ok" && r.data.events.receivedMonotonicNs === 2n,
        "callback source clock",
      );
      return false;
    });
    sent = f.emit();
    await work;
    await sent;
    check(d.api.stats().retainedReadings === 0, "credit");
    await api.close();
    check(d.api.lastCloseResult.forced === false, "unsubscribe");
    check(f.state.closes === 1, "one close");
    return {
      commonPassiveDevice: true,
      sourceIdentity: true,
      framePolicy: true,
      awaitedCallbacks: true,
      typedNativeApi: true,
      sourceClocks: true,
      ownedRaw: true,
      cleanUnsubscribe: true,
      simulatedRosHostOnly: true,
      transportOpened: false,
      sdkRuntimeExecuted: false,
      physicalOutput: false,
    };
  } finally {
    await api.close();
  }
}
