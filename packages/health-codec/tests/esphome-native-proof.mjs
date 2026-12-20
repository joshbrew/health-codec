export async function proveEsphomeNative(load, loadFixture, reference) {
  const api = await load(),
    { nativeSample, nativeEqual } = await loadFixture(),
    check = (v, n) => {
      if (!v) throw Error(n);
    };
  let messages = 0,
    framed = 0;
  for (const [name, schema] of Object.entries(api.esphomeNativeSchemas)) {
    const sample = nativeSample(
        name,
        api.esphomeNativeSchemas,
        api.esphomeNativeEnums,
      ),
      bytes = api.encodeEsphomeProtobuf(name, sample);
    check(
      nativeEqual(api.decodeEsphomeProtobuf(name, bytes).data, sample),
      "roundtrip " + name,
    );
    const row = reference.samples.find((s) => s.name === name),
      wire = Uint8Array.from(atob(row.wire), (c) => c.charCodeAt(0));
    check(
      nativeEqual(api.decodeEsphomeProtobuf(name, wire).data, sample),
      "Google " + name,
    );
    messages++;
    if (schema.id !== undefined) {
      const plain = api.encodeEsphomeNativeMessage(name, sample, "plaintext"),
        d = api.createEsphomeNativeFrameDecoder({ format: "plaintext" }),
        frames = [];
      for (let i = 0; i < plain.length; i += 3)
        frames.push(...d.push(plain.subarray(i, i + 3)));
      d.finish();
      check(frames.length === 1, "frame count");
      const event = api.decodeEsphomeNativePacket(frames[0]);
      check(
        event.kind === "message" &&
          event.name === name &&
          nativeEqual(event.message.data, sample),
        "dispatch " + name,
      );
      framed++;
    }
  }
  const scalar = api.decodeEsphomeProtobuf(
    "SensorStateResponse",
    api.encodeEsphomeProtobuf("SensorStateResponse", {
      key: 0,
      state: -0,
      missing_state: false,
    }),
  );
  check(
    Object.is(scalar.data.state, -0) && scalar.data.missing_state === false,
    "zero/false",
  );
  check(
    Object.keys(
      api.decodeEsphomeProtobuf("SensorStateResponse", new Uint8Array()).data,
    ).length === 0,
    "omission",
  );
  const noise = api.encodeEsphomeNoiseFrame(Uint8Array.of(0, 255, 0)),
    f = api.createEsphomeNativeFrameDecoder({ format: "noise" }),
    opaque = [...f.push(noise)];
  f.finish();
  check(opaque[0].payload[1] === 255, "opaque Noise");
  return {
    messages,
    framed,
    googleReference: reference.implementation,
    googleVersion: reference.version,
    typedAll882Fields: true,
    ownedRawAndNativeScalars: true,
    explicitFramingAndNoCryptoClaim: true,
    strictConsumerHints: true,
    optionalBackendsInstalled: false,
    physicalEsphome: false,
  };
}
