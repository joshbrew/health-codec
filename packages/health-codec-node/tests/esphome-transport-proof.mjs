/** Portable native peer proof for a real worker and an offline installed package. */
export async function proveEsphomeTransport(load, options) {
  const { connectEsphomeNative } = await load(),
    check = (v, m) => {
      if (!v) throw Error(m);
    };
  let c;
  try {
    c = await connectEsphomeNative({
      ...options,
      expectedName: "fixture",
      expectedMac: "AA:BB:CC:DD:EE:FF",
    });
    check(c.peer.authenticated, "encrypted peer");
    check(c.peer.hello.event.message.data.api_version_minor === 19, "hello");
    check(
      c.peer.deviceInfo.event.message.data.name === "fixture",
      "authenticated labels",
    );
    await c.send("SubscribeStatesRequest", {});
    const r = (await c.messages.next()).value;
    check(
      r.event.name === "SensorStateResponse" &&
        r.event.message.data.state === 1.25,
      "native state",
    );
    check(r.event.message.data.key === 0x89abcdef, "native key");
    check(
      r.source.targetUserId === "participant" && r.wireBytes[0] === 1,
      "wire/source",
    );
    check(
      r.event.packet.format === "noise-data" && r.event.packet.bytes[0] === 0,
      "separate plaintext",
    );
    await c.send("SubscribeLogsRequest", { level: 6 });
    const log = (await c.messages.next()).value;
    check(log.event.message.data.message[0] === 255, "binary logs");
    check((await c.close()).forced === false, "owned cleanup");
    c = undefined;
    return {
      independentNoisePeer: true,
      encryptedNativeHelloAndInfo: true,
      authenticatedIdentityLabelConsistency: true,
      nativeStateAndBinaryLogTypes: true,
      originalCiphertextAndPlaintext: true,
      hostSourceLabels: true,
      cleanClose: true,
      externalRuntimeInstalled: false,
      physicalEsphome: false,
    };
  } finally {
    await c?.close();
  }
}
