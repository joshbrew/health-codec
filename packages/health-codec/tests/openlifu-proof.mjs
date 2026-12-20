/** Original portable browser/installed-package vectors;no vendor runtime. */
export async function proveOpenLifu(load) {
  const {
    decodeOpenLifuPacket,
    createOpenLifuDecoder,
    decodeOpenLifuObservation,
    openLifuCrc16,
  } = await load();
  const raw = Uint8Array.of(
    0xaa,
    0xff,
    0xff,
    0xe3,
    0x06,
    2,
    0,
    0,
    4,
    1,
    0,
    128,
    63,
    0,
    0,
    0xdd,
  );
  const dv = new DataView(raw.buffer);
  dv.setUint16(13, openLifuCrc16(raw.subarray(1, 13)));
  const p = decodeOpenLifuPacket(raw),
    o = decodeOpenLifuObservation(p, { component: "transmitter" });
  if (
    o.kind !== "temperature" ||
    o.bits !== 0x3f800001 ||
    o.value !==
      new DataView(p.payload.buffer, p.payload.byteOffset, 4).getFloat32(
        0,
        true,
      ) ||
    p.id !== 65535
  )
    throw Error("Open-LIFU payload proof");
  const d = createOpenLifuDecoder({ maxPayloadBytes: 4 });
  let count = 0;
  for (let i = 0; i < raw.length; i++)
    d.feed(raw.subarray(i, i + 1), (value) => {
      if (value.id !== 65535) throw Error("Open-LIFU frame proof");
      count++;
    });
  raw.fill(0);
  if (p.payload[0] !== 1 || count !== 1)
    throw Error("Open-LIFU ownership proof");
  d.close();
  if (d.stats().capacityBytes !== 0) throw Error("Open-LIFU cleanup proof");
  const unknown = decodeOpenLifuObservation(
    { ...p, packetType: 0xe4 },
    { component: "transmitter" },
  );
  if (unknown.kind !== "opaque") throw Error("Open-LIFU type proof");
  return {
    nativePacket: true,
    unroundedFloat: true,
    byteFragmentation: true,
    ownedRawSnapshot: true,
    unknownsRetained: true,
    closedScratchCapacityBytes: 0,
    deviceOpened: false,
    optionalBackendsInstalled: 0,
  };
}
