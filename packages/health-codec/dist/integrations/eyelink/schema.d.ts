/** Result shapes of selected public PyLink2.2.596 getters, not callable SDK methods.
 * Values retain SDK names; derived/formatting convenience getters are intentionally omitted.
 * This single schema drives validation and TypeScript inference. No SDK is imported here.
 */
export declare const eyeLinkEyeSchema: {
    /** Display pixels in configured screen_pixel_coords; missing -32768 is retained. */
    readonly getGaze: "xy";
    /** Native HREF angular coordinates, not converted degrees. */
    readonly getHREF: "xy";
    /** Camera pupil-centre x/y, not screen gaze. */
    readonly getRawPupil: "xy";
    /** Arbitrary area OR diameter units, determined by tracker configuration; not mm. */
    readonly getPupilSize: "number";
};
export declare const eyeLinkSampleSchema: {
    /** Tracker milliseconds since activation; native event/sample times can arrive out of order. */
    readonly getTime: "time";
    readonly getType: "integer";
    readonly getPPD: "xy";
    /** Original tracking error/status bits; presence alone does not imply validity. */
    readonly getStatus: "integer";
    readonly getInput: "integer";
    /** Original sample field/presence bits; no validity score is synthesized. */
    readonly getFlags: "integer";
    readonly getButtons: "integer";
    /** Null means no left SampleData object, not an inferred zero or valid gaze. */
    readonly getLeftEye: "eye";
    /** Null means no right SampleData object; preserve both eyes independently. */
    readonly getRightEye: "eye";
    readonly getHData: "numbers";
    readonly isTarget: "boolean";
    readonly getTargetDistance: "number";
    readonly getTargetX: "number";
    readonly getTargetY: "number";
    readonly getTargetFlags: "number";
    readonly getHeadMarkerFlags: "integer";
    readonly getHeadRotationX: "number";
    readonly getHeadRotationY: "number";
    readonly getHeadRotationZ: "number";
    readonly getHeadPositionX: "number";
    readonly getHeadPositionY: "number";
    readonly getHeadPositionZ: "number";
    readonly getHeadInSpaceX: "number";
    readonly getHeadInSpaceY: "number";
    readonly getEyeInHeadLeftX: "number";
    readonly getEyeInHeadLeftY: "number";
    readonly getEyeInHeadRightX: "number";
    readonly getEyeInHeadRightY: "number";
    readonly getEyeInHeadCyclopeanX: "number";
    readonly getEyeInHeadCyclopeanY: "number";
    readonly getHeadInSpaceResX: "number";
    readonly getHeadInSpaceResY: "number";
    readonly getEyeInHeadResX: "number";
    readonly getEyeInHeadResY: "number";
    readonly getPupilEllipseLeftX: "number";
    readonly getPupilEllipseLeftY: "number";
    readonly getPupilEllipseRightX: "number";
    readonly getPupilEllipseRightY: "number";
    readonly getEmajorLeft: "number";
    readonly getEmajorRight: "number";
    readonly getEminorLeft: "number";
    readonly getEminorRight: "number";
    readonly getEangleLeft: "number";
    readonly getEangleRight: "number";
};
export declare const eyeLinkEventSchema: {
    readonly getTime: "time";
    readonly getType: "integer";
    readonly getEye: "integer";
    readonly getRead: "integer";
    readonly getStartTime: "time";
    readonly getStatus: "integer";
    readonly getEndTime: "time";
    readonly getStartGaze: "xy";
    readonly getStartHREF: "xy";
    readonly getStartVelocity: "number";
    readonly getStartPPD: "xy";
    readonly getEndGaze: "xy";
    readonly getEndHREF: "xy";
    readonly getEndVelocity: "number";
    readonly getEndPPD: "xy";
    readonly getAverageGaze: "xy";
    readonly getAverageHREF: "xy";
    readonly getAverageVelocity: "number";
    readonly getPeakVelocity: "number";
    readonly getStartPupilSize: "number";
    readonly getAveragePupilSize: "number";
    readonly getEndPupilSize: "number";
    readonly getHeadRotationStart: "xyz";
    readonly getHeadRotationAvg: "xyz";
    readonly getHeadRotationEnd: "xyz";
    readonly getHeadPositionStart: "xyz";
    readonly getHeadPositionAvg: "xyz";
    readonly getHeadPositionEnd: "xyz";
    readonly getHeadInSpaceStart: "xy";
    readonly getHeadInSpaceAvg: "xy";
    readonly getHeadInSpaceEnd: "xy";
    readonly getEyeInHeadStart: "xy";
    readonly getEyeInHeadAvg: "xy";
    readonly getEyeInHeadEnd: "xy";
};
/** The spelling Leftr/Rightr is the actual public SDK spelling. No compatibility alias. */
export declare const eyeLinkRawSchema: {
    readonly getRawSampleTime: "time";
    readonly getLeftrRawPupil: "xy";
    readonly getLeftRawCr: "xy";
    readonly getLeftPupilArea: "number";
    readonly getLeftCrArea: "number";
    readonly getLeftPupilDimension: "xy";
    readonly getLeftCrDimension: "xy";
    readonly getLeftWindowPosition: "xy";
    readonly getLeftPupilCr: "xy";
    readonly getLeftCrArea2: "number";
    readonly getLeftRawCr2: "xy";
    readonly getRightrRawPupil: "xy";
    readonly getRightRawCr: "xy";
    readonly getRightPupilArea: "number";
    readonly getRightCrArea: "number";
    readonly getRightPupilDimension: "xy";
    readonly getRightCrDimension: "xy";
    readonly getRightWindowPosition: "xy";
    readonly getRightPupilCr: "xy";
    readonly getRightCrArea2: "number";
    readonly getRightRawCr2: "xy";
};
export declare const eyeLinkSchemas: {
    readonly sample: {
        /** Tracker milliseconds since activation; native event/sample times can arrive out of order. */
        readonly getTime: "time";
        readonly getType: "integer";
        readonly getPPD: "xy";
        /** Original tracking error/status bits; presence alone does not imply validity. */
        readonly getStatus: "integer";
        readonly getInput: "integer";
        /** Original sample field/presence bits; no validity score is synthesized. */
        readonly getFlags: "integer";
        readonly getButtons: "integer";
        /** Null means no left SampleData object, not an inferred zero or valid gaze. */
        readonly getLeftEye: "eye";
        /** Null means no right SampleData object; preserve both eyes independently. */
        readonly getRightEye: "eye";
        readonly getHData: "numbers";
        readonly isTarget: "boolean";
        readonly getTargetDistance: "number";
        readonly getTargetX: "number";
        readonly getTargetY: "number";
        readonly getTargetFlags: "number";
        readonly getHeadMarkerFlags: "integer";
        readonly getHeadRotationX: "number";
        readonly getHeadRotationY: "number";
        readonly getHeadRotationZ: "number";
        readonly getHeadPositionX: "number";
        readonly getHeadPositionY: "number";
        readonly getHeadPositionZ: "number";
        readonly getHeadInSpaceX: "number";
        readonly getHeadInSpaceY: "number";
        readonly getEyeInHeadLeftX: "number";
        readonly getEyeInHeadLeftY: "number";
        readonly getEyeInHeadRightX: "number";
        readonly getEyeInHeadRightY: "number";
        readonly getEyeInHeadCyclopeanX: "number";
        readonly getEyeInHeadCyclopeanY: "number";
        readonly getHeadInSpaceResX: "number";
        readonly getHeadInSpaceResY: "number";
        readonly getEyeInHeadResX: "number";
        readonly getEyeInHeadResY: "number";
        readonly getPupilEllipseLeftX: "number";
        readonly getPupilEllipseLeftY: "number";
        readonly getPupilEllipseRightX: "number";
        readonly getPupilEllipseRightY: "number";
        readonly getEmajorLeft: "number";
        readonly getEmajorRight: "number";
        readonly getEminorLeft: "number";
        readonly getEminorRight: "number";
        readonly getEangleLeft: "number";
        readonly getEangleRight: "number";
    };
    readonly eyeEvent: {
        readonly getTime: "time";
        readonly getType: "integer";
        readonly getEye: "integer";
        readonly getRead: "integer";
        readonly getStartTime: "time";
        readonly getStatus: "integer";
        readonly getEndTime: "time";
        readonly getStartGaze: "xy";
        readonly getStartHREF: "xy";
        readonly getStartVelocity: "number";
        readonly getStartPPD: "xy";
        readonly getEndGaze: "xy";
        readonly getEndHREF: "xy";
        readonly getEndVelocity: "number";
        readonly getEndPPD: "xy";
        readonly getAverageGaze: "xy";
        readonly getAverageHREF: "xy";
        readonly getAverageVelocity: "number";
        readonly getPeakVelocity: "number";
        readonly getStartPupilSize: "number";
        readonly getAveragePupilSize: "number";
        readonly getEndPupilSize: "number";
        readonly getHeadRotationStart: "xyz";
        readonly getHeadRotationAvg: "xyz";
        readonly getHeadRotationEnd: "xyz";
        readonly getHeadPositionStart: "xyz";
        readonly getHeadPositionAvg: "xyz";
        readonly getHeadPositionEnd: "xyz";
        readonly getHeadInSpaceStart: "xy";
        readonly getHeadInSpaceAvg: "xy";
        readonly getHeadInSpaceEnd: "xy";
        readonly getEyeInHeadStart: "xy";
        readonly getEyeInHeadAvg: "xy";
        readonly getEyeInHeadEnd: "xy";
    };
    readonly raw: {
        readonly getRawSampleTime: "time";
        readonly getLeftrRawPupil: "xy";
        readonly getLeftRawCr: "xy";
        readonly getLeftPupilArea: "number";
        readonly getLeftCrArea: "number";
        readonly getLeftPupilDimension: "xy";
        readonly getLeftCrDimension: "xy";
        readonly getLeftWindowPosition: "xy";
        readonly getLeftPupilCr: "xy";
        readonly getLeftCrArea2: "number";
        readonly getLeftRawCr2: "xy";
        readonly getRightrRawPupil: "xy";
        readonly getRightRawCr: "xy";
        readonly getRightPupilArea: "number";
        readonly getRightCrArea: "number";
        readonly getRightPupilDimension: "xy";
        readonly getRightCrDimension: "xy";
        readonly getRightWindowPosition: "xy";
        readonly getRightPupilCr: "xy";
        readonly getRightCrArea2: "number";
        readonly getRightRawCr2: "xy";
    };
    readonly message: {
        readonly getTime: "time";
        readonly getType: "integer";
        readonly getText: "text";
    };
    readonly button: {
        readonly getTime: "time";
        readonly getType: "integer";
        readonly getData: "integer";
        readonly getButtons: "integers";
        readonly getStates: "integers";
    };
    readonly input: {
        readonly getTime: "time";
        readonly getType: "integer";
        readonly getData: "integer";
    };
    readonly lost: {
        readonly getTime: "time";
        readonly getType: "integer";
    };
};
