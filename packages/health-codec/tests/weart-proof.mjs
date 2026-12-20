export async function runProof({ entry, fixture: fixturePath }) {
  const { WeartDecoder, encodeWeartCommand, decodeWeartMessage } = await import(
      entry
    ),
    { jsonFixtures, status } = await import(fixturePath);
  const text = JSON.stringify(status),
    bytes = new TextEncoder().encode(text + "~"),
    decoder = new WeartDecoder(),
    frames = [];
  for (let i = 0; i < bytes.length; i += 3)
    frames.push(...decoder.push(bytes.subarray(i, i + 3)));
  decoder.finish();
  if (
    frames.length !== 1 ||
    frames[0].rawText !== text ||
    frames[0].message.data.errorDesc !== "café Ω 😀"
  )
    throw Error("WEART Unicode/framing proof");
  let known = 0;
  for (const f of jsonFixtures)
    if (decodeWeartMessage(JSON.stringify(f)).message.known) known++;
  const cmd = encodeWeartCommand({
    type: "texture",
    index: 21,
    velocity: [0.5, 0, 0.125],
    volume: 75,
    handSide: "LEFT",
    point: "ANNULAR",
  });
  if (
    decodeWeartMessage(new TextDecoder().decode(cmd).slice(0, -1)).message.data
      .velocity[2] !== 0.125
  )
    throw Error("WEART native command proof");
  return {
    protocolWorkflow: true,
    jsonFamilies: known,
    splitUtf8: true,
    rawPreserved: true,
    commandEncodingOnly: true,
    transportOpened: false,
    vendorRuntimeImported: false,
    physicalOutput: false,
  };
}
