import {
  TobiiProError,
  tobiiProControlArgument,
  validateTobiiProControlResult,
} from "health-codec/local/tobii-pro";
const writes = {
  setGazeOutputFrequency: "configuration",
  setEyeTrackingMode: "configuration",
  setDisplayArea: "configuration",
  setDeviceName: "configuration",
  applyCalibrationData: "calibration",
  applyLicenses: "licenses",
  clearAppliedLicenses: "licenses",
  calibrationEnter: "calibration",
  calibrationCollect: "calibration",
  calibrationDiscard: "calibration",
  calibrationCompute: "calibration",
  calibrationLeave: "calibration",
};
/** One explicit native request at a time;no retry/rollback/automatic state polling. Inputs snapshot before any await. */
export function tobiiProControlClient({
  ready,
  pipe,
  policy,
  decodeFailure,
  onFailure,
}) {
  let mode = null,
    busy = false;
  async function run(method, value) {
    if (busy) throw new TobiiProError("busy");
    const arg = tobiiProControlArgument(method, value, mode),
      grant = writes[method];
    if (grant && !policy.includes(grant))
      throw new TobiiProError("unsupported");
    if (method === "calibrationEnter" && mode !== null)
      throw new TobiiProError("busy");
    if (
      method.startsWith("calibration") &&
      method !== "calibrationEnter" &&
      mode === null
    )
      throw new TobiiProError("input");
    if (grant && !method.startsWith("calibration") && mode !== null)
      throw new TobiiProError("busy");
    busy = true;
    let requested = false;
    try {
      await ready;
      if (pipe.closed) throw new TobiiProError("closed");
      if (pipe.stats().pending) throw new TobiiProError("busy");
      requested = true;
      const raw = decodeFailure(
        await pipe.request("control", { method, value: arg }),
      );
      const result = validateTobiiProControlResult(method, raw);
      if (method === "calibrationEnter") mode = arg;
      if (method === "calibrationLeave") mode = null;
      return result;
    } catch (e) {
      if (requested) onFailure(e);
      throw e;
    } finally {
      busy = false;
    }
  }
  return Object.freeze({
    getSystemTimeStamp: () => run("getSystemTimeStamp"),
    getAllGazeOutputFrequencies: () => run("getAllGazeOutputFrequencies"),
    getGazeOutputFrequency: () => run("getGazeOutputFrequency"),
    setGazeOutputFrequency: (hz) => run("setGazeOutputFrequency", hz),
    getAllEyeTrackingModes: () => run("getAllEyeTrackingModes"),
    getEyeTrackingMode: () => run("getEyeTrackingMode"),
    setEyeTrackingMode: (mode) => run("setEyeTrackingMode", mode),
    getDisplayArea: () => run("getDisplayArea"),
    setDisplayArea: (area) => run("setDisplayArea", area),
    setDeviceName: (name) => run("setDeviceName", name),
    retrieveCalibrationData: () => run("retrieveCalibrationData"),
    applyCalibrationData: (data) => run("applyCalibrationData", data),
    applyLicenses: (keys) => run("applyLicenses", keys),
    clearAppliedLicenses: () => run("clearAppliedLicenses"),
    calibration: Object.freeze({
      enter: (mode) => run("calibrationEnter", mode),
      collect: (point) => run("calibrationCollect", point),
      discard: (point) => run("calibrationDiscard", point),
      computeAndApply: () => run("calibrationCompute"),
      leave: () => run("calibrationLeave"),
    }),
  });
}
