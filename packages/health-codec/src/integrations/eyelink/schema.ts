/** Result shapes of selected public PyLink2.2.596 getters, not callable SDK methods.
 * Values retain SDK names; derived/formatting convenience getters are intentionally omitted.
 * This single schema drives validation and TypeScript inference. No SDK is imported here.
 */
export const eyeLinkEyeSchema = {
  /** Display pixels in configured screen_pixel_coords; missing -32768 is retained. */
  getGaze: "xy",
  /** Native HREF angular coordinates, not converted degrees. */
  getHREF: "xy",
  /** Camera pupil-centre x/y, not screen gaze. */
  getRawPupil: "xy",
  /** Arbitrary area OR diameter units, determined by tracker configuration; not mm. */
  getPupilSize: "number",
} as const;
export const eyeLinkSampleSchema = {
  /** Tracker milliseconds since activation; native event/sample times can arrive out of order. */
  getTime: "time",
  getType: "integer",
  getPPD: "xy",
  /** Original tracking error/status bits; presence alone does not imply validity. */
  getStatus: "integer",
  getInput: "integer",
  /** Original sample field/presence bits; no validity score is synthesized. */
  getFlags: "integer",
  getButtons: "integer",
  /** Null means no left SampleData object, not an inferred zero or valid gaze. */
  getLeftEye: "eye",
  /** Null means no right SampleData object; preserve both eyes independently. */
  getRightEye: "eye",
  getHData: "numbers",
  isTarget: "boolean",
  getTargetDistance: "number",
  getTargetX: "number",
  getTargetY: "number",
  getTargetFlags: "number",
  getHeadMarkerFlags: "integer",
  getHeadRotationX: "number",
  getHeadRotationY: "number",
  getHeadRotationZ: "number",
  getHeadPositionX: "number",
  getHeadPositionY: "number",
  getHeadPositionZ: "number",
  getHeadInSpaceX: "number",
  getHeadInSpaceY: "number",
  getEyeInHeadLeftX: "number",
  getEyeInHeadLeftY: "number",
  getEyeInHeadRightX: "number",
  getEyeInHeadRightY: "number",
  getEyeInHeadCyclopeanX: "number",
  getEyeInHeadCyclopeanY: "number",
  getHeadInSpaceResX: "number",
  getHeadInSpaceResY: "number",
  getEyeInHeadResX: "number",
  getEyeInHeadResY: "number",
  getPupilEllipseLeftX: "number",
  getPupilEllipseLeftY: "number",
  getPupilEllipseRightX: "number",
  getPupilEllipseRightY: "number",
  getEmajorLeft: "number",
  getEmajorRight: "number",
  getEminorLeft: "number",
  getEminorRight: "number",
  getEangleLeft: "number",
  getEangleRight: "number",
} as const;
export const eyeLinkEventSchema = {
  getTime: "time",
  getType: "integer",
  getEye: "integer",
  getRead: "integer",
  getStartTime: "time",
  getStatus: "integer",
  getEndTime: "time",
  getStartGaze: "xy",
  getStartHREF: "xy",
  getStartVelocity: "number",
  getStartPPD: "xy",
  getEndGaze: "xy",
  getEndHREF: "xy",
  getEndVelocity: "number",
  getEndPPD: "xy",
  getAverageGaze: "xy",
  getAverageHREF: "xy",
  getAverageVelocity: "number",
  getPeakVelocity: "number",
  getStartPupilSize: "number",
  getAveragePupilSize: "number",
  getEndPupilSize: "number",
  getHeadRotationStart: "xyz",
  getHeadRotationAvg: "xyz",
  getHeadRotationEnd: "xyz",
  getHeadPositionStart: "xyz",
  getHeadPositionAvg: "xyz",
  getHeadPositionEnd: "xyz",
  getHeadInSpaceStart: "xy",
  getHeadInSpaceAvg: "xy",
  getHeadInSpaceEnd: "xy",
  getEyeInHeadStart: "xy",
  getEyeInHeadAvg: "xy",
  getEyeInHeadEnd: "xy",
} as const;
/** The spelling Leftr/Rightr is the actual public SDK spelling. No compatibility alias. */
export const eyeLinkRawSchema = {
  getRawSampleTime: "time",
  getLeftrRawPupil: "xy",
  getLeftRawCr: "xy",
  getLeftPupilArea: "number",
  getLeftCrArea: "number",
  getLeftPupilDimension: "xy",
  getLeftCrDimension: "xy",
  getLeftWindowPosition: "xy",
  getLeftPupilCr: "xy",
  getLeftCrArea2: "number",
  getLeftRawCr2: "xy",
  getRightrRawPupil: "xy",
  getRightRawCr: "xy",
  getRightPupilArea: "number",
  getRightCrArea: "number",
  getRightPupilDimension: "xy",
  getRightCrDimension: "xy",
  getRightWindowPosition: "xy",
  getRightPupilCr: "xy",
  getRightCrArea2: "number",
  getRightRawCr2: "xy",
} as const;
export const eyeLinkSchemas = {
  sample: eyeLinkSampleSchema,
  eyeEvent: eyeLinkEventSchema,
  raw: eyeLinkRawSchema,
  message: { getTime: "time", getType: "integer", getText: "text" },
  button: {
    getTime: "time",
    getType: "integer",
    getData: "integer",
    getButtons: "integers",
    getStates: "integers",
  },
  input: { getTime: "time", getType: "integer", getData: "integer" },
  lost: { getTime: "time", getType: "integer" },
} as const;
// Exported schema hints cannot alter admission policy at runtime.
Object.freeze(eyeLinkEyeSchema);
for (const schema of Object.values(eyeLinkSchemas)) Object.freeze(schema);
Object.freeze(eyeLinkSchemas);
