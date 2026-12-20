export async function proveLatin1(load) {
  const {
      parseHl7V2,
      hl7Field,
      buildHl7Ack,
      matchHl7Ack,
      createMllpDecoder,
      encodeMllp,
    } = await load("clinical/hl7-v2"),
    latin = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)),
    high = String.fromCharCode(
      ...Array.from({ length: 128 }, (_, i) => 128 + i),
    ),
    text =
      "MSH|^~\\&|Séndér|SF|RECEIVER|RF|20261101120000-0700||ORU^R01^ORU_R01|source-é|T|2.6||||||ISO8859_1\rOBX|1|ST|TEST||" +
      high +
      "\r",
    raw = latin(text),
    d = createMllpDecoder(),
    wire = encodeMllp(raw),
    frames = [];
  for (let i = 0; i < wire.length; i++)
    frames.push(...d.push(wire.subarray(i, i + 1)).frames);
  const r = parseHl7V2(frames[0].payload, { encoding: "iso-8859-1" });
  if (
    hl7Field(r, { segment: "OBX", field: 5 }).raw !== high ||
    r.header.characterSet !== "ISO8859_1"
  )
    throw Error("Native charset lost");
  const ack = buildHl7Ack(r, {
    decision: { code: "AA", responsibility: "application-accepted" },
    controlId: "reply-1",
    timestamp: "20261101120001-0700",
  });
  if (
    matchHl7Ack(r, ack).controlId !== "source-é" ||
    ack.raw.some((v, i) => v !== ack.text.charCodeAt(i))
  )
    throw Error("ACK encoding changed");
  return {
    highOctets: 128,
    c1Preserved: true,
    oneByteFraming: true,
    sameEncodingAck: true,
    nativeCharsetRetained: true,
    vendorProfileCompatibility: false,
    physicalHardware: false,
    optionalBackendsInstalled: 0,
  };
}
