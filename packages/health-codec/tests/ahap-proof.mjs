/** Runs unchanged in Node, an installed package, and an actual browser module worker. */
export async function proveAhap(load) {
  const { readAhap, writeAhap, AhapError } = await load();
  const text =
    ' {"Version":1.0,"Pattern":[{"Event":{"EventType":"HapticContinuous","Time":0,"Duration":0.25,"EventParameters":[{"ParameterID":"HapticIntensity","ParameterValue":0}]}},{"Parameter":{"ParameterID":"AudioPanControl","Time":0,"ParameterValue":-0}},{"ParameterCurve":{"ParameterID":"HapticIntensityControl","Time":0.5,"ParameterCurveControlPoints":[{"Time":0,"ParameterValue":0},{"Time":1,"ParameterValue":1}]}},{"Event":{"EventType":"AudioCustom","Time":0,"EventWaveformPath":"sounds/未開封.caf","EventWaveformLoopEnabled":false,"EventWaveformUseVolumeEnvelope":true}}],"metadata":{"__proto__":{"sentinel":true}}} ';
  const result = readAhap(new TextEncoder().encode(text));
  if (
    result.rawText !== text ||
    result.issues.length ||
    result.summary.events !== 2 ||
    result.summary.controlPoints !== 2 ||
    result.summary.waveformPaths[0] !== "sounds/未開封.caf"
  )
    throw Error("AHAP roundtrip");
  if (
    !Object.isFrozen(result.raw.Pattern[0].Event) ||
    Object.getPrototypeOf(result.raw) !== null ||
    !Object.is(result.raw.Pattern[1].Parameter.ParameterValue, -0)
  )
    throw Error("AHAP ownership");
  const again = readAhap(writeAhap(result.raw));
  if (
    !Object.is(again.raw.Pattern[1].Parameter.ParameterValue, -0) ||
    again.raw.metadata.__proto__.sentinel !== true
  )
    throw Error("AHAP native fields");
  let rejected = false;
  try {
    readAhap('{"Pattern":[],"Pattern":[]}');
  } catch (e) {
    rejected = e instanceof AhapError && e.code === "format";
  }
  if (!rejected) throw Error("AHAP duplicate keys");
  const future = readAhap(
    '{"Pattern":[{"Event":{"EventType":"FutureHaptic","Time":0,"EventParameters":[{"ParameterID":"HapticIntensity","ParameterValue":4}]}},{"FutureEntry":{"v":0}}]}',
  );
  if (
    future.raw.Pattern[0].Event.EventParameters[0].ParameterValue !== 4 ||
    future.issues.length !== 4
  )
    throw Error("AHAP unclamped future");
  return {
    format: "apple-ahap",
    nativeEntries: 4,
    events: 2,
    curves: 1,
    controlPoints: 2,
    exactText: true,
    negativeZero: true,
    immutableNativeJson: true,
    futureFields: true,
    noAssetAccess: true,
    noNativePlayback: true,
  };
}
