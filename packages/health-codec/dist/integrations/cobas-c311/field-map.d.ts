export declare const cobasC311Fields: {
    readonly header: {
        readonly delimiterCharacters: 2;
        readonly senderId: 5;
        readonly receiverId: 10;
        readonly messageType: 11;
        readonly processingId: 12;
        readonly version: 13;
    };
    readonly termination: {
        readonly sequence: 2;
        readonly code: 3;
    };
    readonly query: {
        readonly sequence: 2;
        readonly startingRangeId: 3;
        readonly testId: 5;
        readonly requestStatus: 13;
    };
    readonly patient: {
        readonly sequence: 2;
        readonly birthDate: 8;
        readonly sex: 9;
        readonly age: 15;
    };
    readonly order: {
        readonly sequence: 2;
        readonly specimenId: 3;
        readonly instrumentSpecimenId: 4;
        readonly testId: 5;
        readonly priority: 6;
        readonly collectedAt: 8;
        readonly actionCode: 12;
        readonly specimenDescriptor: 16;
        readonly reportedAt: 23;
        readonly reportType: 26;
    };
    readonly "order-comment": {
        readonly sequence: 2;
        readonly source: 3;
        readonly text: 4;
        readonly type: 5;
    };
    readonly "result-comment": {
        readonly sequence: 2;
        readonly source: 3;
        readonly text: 4;
        readonly type: 5;
    };
    readonly "comment-unknown": {
        readonly sequence: 2;
        readonly source: 3;
        readonly text: 4;
        readonly type: 5;
    };
    readonly result: {
        readonly sequence: 2;
        readonly testId: 3;
        readonly value: 4;
        readonly units: 5;
        readonly abnormalFlags: 7;
        readonly status: 9;
        readonly operatorId: 11;
        readonly startedAt: 12;
        readonly instrumentId: 14;
    };
    readonly "photometric-calibration": {
        readonly sequence: 2;
        readonly subtype: 3;
        readonly operatorId: 4;
        readonly testId: 5;
        readonly moduleId: 6;
        readonly calibrationAlarm: 7;
        readonly sd: 8;
        readonly standards: 9;
        readonly reagentLot: 10;
        readonly reagentBottle: 11;
        readonly expiredFlag: 12;
        readonly calibratorLot: 13;
        readonly pipettedAt: 14;
    };
    readonly "ise-calibration": {
        readonly sequence: 2;
        readonly subtype: 3;
        readonly operatorId: 4;
        readonly moduleId: 5;
        readonly sodiumCalibrationAlarm: 6;
        readonly potassiumCalibrationAlarm: 7;
        readonly chlorideCalibrationAlarm: 8;
        readonly sodiumAlarms: 9;
        readonly potassiumAlarms: 10;
        readonly chlorideAlarms: 11;
        readonly sodium: 12;
        readonly potassium: 13;
        readonly chloride: 14;
    };
    readonly absorbance: {
        readonly sequence: 2;
        readonly subtype: 3;
        readonly moduleId: 4;
        readonly cellNumber: 5;
        readonly reactionMinutes: 7;
        readonly pointCount: 8;
        readonly cellBlank: 9;
        readonly deltaAbsorbance: 10;
    };
    readonly "manufacturer-unknown": {
        readonly sequence: 2;
        readonly subtype: 3;
    };
    readonly unknown: {};
};
