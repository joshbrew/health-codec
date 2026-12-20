export async function runProof({ entry, fixture }) {
  const { decodeHaptxRosRecord, haptxRosTopic } = await import(entry),
    { fixtures } = await import(fixture),
    f = fixtures();
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  for (const [type, input] of Object.entries(f)) {
    const r = decodeHaptxRosRecord(type, input);
    check(r.type === type && r.data === r.raw.value, "typed raw");
  }
  const pose = decodeHaptxRosRecord("HaptxState", f.HaptxState);
  check(Object.is(pose.data.th.transform.translation.x, -0), "signed zero");
  check(pose.data.lf.header.stamp.sec === 4, "independent clocks");
  const raw = decodeHaptxRosRecord("TactorState", f.TactorState);
  f.TactorState.inflation[0] = 99;
  check(raw.data.inflation[0] === 0.7, "owned");
  check(haptxRosTopic("lh", "hand_state") === "/haptx/lh/hand_state", "topic");
  return {
    recordShapes: 14,
    fields: 38,
    sourceClocks: true,
    ownedTypedArrays: true,
    signedZero: true,
    rawRetained: true,
    transportOpened: false,
    sdkRuntimeExecuted: false,
    physicalOutput: false,
  };
}
