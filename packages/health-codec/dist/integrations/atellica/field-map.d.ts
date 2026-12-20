export declare const atellicaFields: {
    readonly header: {
        readonly delimiterCharacters: 2;
        readonly senderId: 5;
        readonly receiverId: 10;
        readonly processingId: 12;
        readonly version: 13;
        readonly generatedAt: 14;
    };
    readonly patient: {
        readonly sequence: 2;
        readonly practiceAssignedId: 3;
        readonly laboratoryId: 4;
        readonly name: 6;
        readonly birthDate: 8;
        readonly sex: 9;
        readonly attendingPhysician: 14;
        readonly species: 15;
        readonly patientStatus: 25;
        readonly location: 26;
    };
    readonly order: {
        readonly sequence: 2;
        readonly specimenId: 3;
        readonly tests: 5;
        readonly priority: 6;
        readonly orderedAt: 7;
        readonly collectedAt: 8;
        readonly actionCodes: 12;
        readonly receivedAt: 15;
        readonly specimenDescriptor: 16;
        readonly instrument: 25;
        readonly reportType: 26;
    };
    readonly result: {
        readonly sequence: 2;
        readonly testId: 3;
        readonly value: 4;
        readonly units: 5;
        readonly referenceRange: 6;
        readonly abnormalFlags: 7;
        readonly status: 9;
        readonly operators: 11;
        readonly completedAt: 13;
        readonly instrument: 14;
    };
    readonly comment: {
        readonly sequence: 2;
        readonly source: 3;
        readonly comment: 4;
        readonly commentType: 5;
    };
    readonly query: {
        readonly sequence: 2;
        readonly startingIds: 3;
        readonly endingIds: 4;
        readonly tests: 5;
        readonly timeLimitNature: 6;
        readonly beginDate: 7;
        readonly endDate: 8;
        readonly requestStatus: 13;
    };
    readonly "manufacturer-order": {
        readonly sequence: 2;
        readonly identifier: 3;
        readonly controlName: 4;
        readonly controlLot: 5;
    };
    readonly "manufacturer-calibration": {
        readonly sequence: 2;
        readonly identifier: 3;
        readonly calibrationLot: 4;
        readonly calibratorName: 5;
        readonly reagentLot: 6;
        readonly reagentPack: 7;
        readonly expiresAt: 8;
    };
    readonly "manufacturer-assay": {
        readonly sequence: 2;
        readonly identifier: 3;
        readonly testCode: 4;
        readonly specimenType: 5;
        readonly action: 6;
        readonly instrument: 7;
    };
    readonly "manufacturer-diagnostic": {
        readonly sequence: 2;
        readonly identifier: 3;
        readonly diagnosticData: 4;
    };
    readonly "manufacturer-unknown": {
        readonly sequence: 2;
        readonly identifier: 3;
    };
    readonly termination: {
        readonly sequence: 2;
        readonly code: 3;
    };
    readonly unknown: {};
};
