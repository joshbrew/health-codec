export const sdk = {
  mode: "remote",
  exclusiveSdk: true,
  endpointRawAccess: true,
  expectedSdkVersion: "3.2.1",
  coordinates: {
    kind: "vuh",
    view: 3,
    up: 6,
    handedness: 2,
    unitScale: 1,
    useWorldCoordinates: true,
  },
  host: { hostName: "fixture", ipAddress: "127.0.0.1" },
  streams: ["landscape", "ergonomics"],
  haptics: {
    exclusiveActuators: true,
    maxHoldMs: 1000,
    maxPower: 0.5,
    gloves: [{ id: 42, familyType: 9, side: 1, dongleID: 7, netDeviceID: 5 }],
  },
};
export async function runProof(executable) {
  const { createManusProcessHost } = await import("health-codec-node/manus"),
    { manusDevice } = await import("health-codec/local/manus"),
    { createHealthApi } = await import("health-codec/api");
  const host = createManusProcessHost({ executable, args: ["--gateway"], sdk }),
    definition = manusDevice({ host, expectedSdkVersion: "3.2.1" }),
    api = createHealthApi({ hands: definition }, { maxConcurrent: 1 }),
    hands = api.device("hands");
  const check = (x, m) => {
    if (!x) throw Error(m);
  };
  check(host.api.processStats().ordinaryPending === 0, "inert");
  try {
    await hands.start({ gloves: [{ id: 42, familyType: 9, side: 1 }] });
    const frame = await hands.getActivity();
    check(
      frame.status === "ok" && frame.data.activity.stream === "ergonomics",
      "source",
    );
    check(
      frame.data.activity.gloves[0].sample.publishTime.time ===
        18446744073709551615n,
      "clock",
    );
    const cue = await hands.command("output", {
      gloveId: 42,
      holdMs: 500,
      powers: [0.1, 0, 0, 0, 0],
    });
    check(cue.status === "ok" && cue.data.accepted, "output");
    const status = await hands.command("outputStatus");
    check(status.status === "ok" && status.data.active.length === 1, "status");
    const read = hands.getActivity();
    await new Promise((r) => setTimeout(r, 10));
    check(
      (await hands.command("outputStatus")).status === "busy",
      "ordinary bound",
    );
    const stopped = await hands.command("stop", { gloveId: 42 });
    check(
      stopped.status === "ok" && stopped.data.outcome === "sdk-zero-dispatched",
      "reserved stop",
    );
    await api.close();
    check((await read).status === "closed", "pending read fenced");
    check(
      definition.api.lastCloseResult.status === "reported",
      "native receipt",
    );
    check(
      definition.api.lastCloseResult.native.haptics.active.length === 0,
      "cleanup",
    );
    check(
      host.api.lastProcessClose.processExited &&
        !host.api.lastProcessClose.terminated,
      "exit",
    );
    return {
      actualNativeGateway: true,
      simulatedSdkOnly: true,
      readControlMultiplex: true,
      reservedCoordinator: true,
      nativeIntents: true,
      canonicalWire: true,
      cleanNativeReceipt: true,
      processExited: true,
      vendorBinaryLinked: false,
      sdkRuntimeExecuted: false,
      physicalOutput: false,
    };
  } finally {
    await api.close();
    await host.close().catch(() => {});
  }
}
