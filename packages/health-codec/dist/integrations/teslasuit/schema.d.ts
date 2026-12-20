/** Vendor functional web snapshot identifier,not an installed SDK version. */
export declare const teslasuitDocumentationSnapshot: '2026-11-03';
export declare const teslasuitEnums: {
    readonly TsBoneIndex: {
        readonly TsBoneIndex_Hips: 0;
        readonly TsBoneIndex_LeftUpperLeg: 1;
        readonly TsBoneIndex_RightUpperLeg: 2;
        readonly TsBoneIndex_LeftLowerLeg: 3;
        readonly TsBoneIndex_RightLowerLeg: 4;
        readonly TsBoneIndex_LeftFoot: 5;
        readonly TsBoneIndex_RightFoot: 6;
        readonly TsBoneIndex_Spine: 7;
        readonly TsBoneIndex_Chest: 8;
        readonly TsBoneIndex_UpperSpine: 9;
        readonly TsBoneIndex_Neck: 10;
        readonly TsBoneIndex_Head: 11;
        readonly TsBoneIndex_LeftShoulder: 12;
        readonly TsBoneIndex_RightShoulder: 13;
        readonly TsBoneIndex_LeftUpperArm: 14;
        readonly TsBoneIndex_RightUpperArm: 15;
        readonly TsBoneIndex_LeftLowerArm: 16;
        readonly TsBoneIndex_RightLowerArm: 17;
        readonly TsBoneIndex_LeftHand: 18;
        readonly TsBoneIndex_RightHand: 19;
        readonly TsBoneIndex_LeftThumbProximal: 20;
        readonly TsBoneIndex_LeftThumbIntermediate: 21;
        readonly TsBoneIndex_LeftThumbDistal: 22;
        readonly TsBoneIndex_LeftIndexProximal: 23;
        readonly TsBoneIndex_LeftIndexIntermediate: 24;
        readonly TsBoneIndex_LeftIndexDistal: 25;
        readonly TsBoneIndex_LeftMiddleProximal: 26;
        readonly TsBoneIndex_LeftMiddleIntermediate: 27;
        readonly TsBoneIndex_LeftMiddleDistal: 28;
        readonly TsBoneIndex_LeftRingProximal: 29;
        readonly TsBoneIndex_LeftRingIntermediate: 30;
        readonly TsBoneIndex_LeftRingDistal: 31;
        readonly TsBoneIndex_LeftLittleProximal: 32;
        readonly TsBoneIndex_LeftLittleIntermediate: 33;
        readonly TsBoneIndex_LeftLittleDistal: 34;
        readonly TsBoneIndex_RightThumbProximal: 35;
        readonly TsBoneIndex_RightThumbIntermediate: 36;
        readonly TsBoneIndex_RightThumbDistal: 37;
        readonly TsBoneIndex_RightIndexProximal: 38;
        readonly TsBoneIndex_RightIndexIntermediate: 39;
        readonly TsBoneIndex_RightIndexDistal: 40;
        readonly TsBoneIndex_RightMiddleProximal: 41;
        readonly TsBoneIndex_RightMiddleIntermediate: 42;
        readonly TsBoneIndex_RightMiddleDistal: 43;
        readonly TsBoneIndex_RightRingProximal: 44;
        readonly TsBoneIndex_RightRingIntermediate: 45;
        readonly TsBoneIndex_RightRingDistal: 46;
        readonly TsBoneIndex_RightLittleProximal: 47;
        readonly TsBoneIndex_RightLittleIntermediate: 48;
        readonly TsBoneIndex_RightLittleDistal: 49;
        readonly TsBoneIndex_BonesCount: 50;
    };
    readonly TsBiomechanicalIndex: {
        readonly TsBiomechanicalIndex_PelvisTilt: 0;
        readonly TsBiomechanicalIndex_PelvisList: 1;
        readonly TsBiomechanicalIndex_PelvisRotation: 2;
        readonly TsBiomechanicalIndex_HipFlexExtR: 3;
        readonly TsBiomechanicalIndex_HipAddAbdR: 4;
        readonly TsBiomechanicalIndex_HipRotR: 5;
        readonly TsBiomechanicalIndex_KneeFlexExtR: 6;
        readonly TsBiomechanicalIndex_AnkleFlexExtR: 7;
        readonly TsBiomechanicalIndex_AnkleProSupR: 8;
        readonly TsBiomechanicalIndex_HipFlexExtL: 9;
        readonly TsBiomechanicalIndex_HipAddAbdL: 10;
        readonly TsBiomechanicalIndex_HipRotL: 11;
        readonly TsBiomechanicalIndex_KneeFlexExtL: 12;
        readonly TsBiomechanicalIndex_AnkleFlexExtL: 13;
        readonly TsBiomechanicalIndex_AnkleProSupL: 14;
        readonly TsBiomechanicalIndex_ElbowFlexExtR: 15;
        readonly TsBiomechanicalIndex_ForearmProSupR: 16;
        readonly TsBiomechanicalIndex_WristFlexExtR: 17;
        readonly TsBiomechanicalIndex_WristDeviationR: 18;
        readonly TsBiomechanicalIndex_ElbowFlexExtL: 19;
        readonly TsBiomechanicalIndex_ForearmProSupL: 20;
        readonly TsBiomechanicalIndex_WristFlexExtL: 21;
        readonly TsBiomechanicalIndex_WristDeviationL: 22;
        readonly TsBiomechanicalIndex_ShoulderAddAbdR: 36;
        readonly TsBiomechanicalIndex_ShoulderRotR: 37;
        readonly TsBiomechanicalIndex_ShoulderFlexExtR: 38;
        readonly TsBiomechanicalIndex_ShoulderAddAbdL: 39;
        readonly TsBiomechanicalIndex_ShoulderRotL: 40;
        readonly TsBiomechanicalIndex_ShoulderFlexExtL: 41;
    };
    readonly TsProductType: {
        readonly TsProductType_Undefined: 0;
        readonly TsProductType_Suit: 1;
        readonly TsProductType_Glove: 2;
    };
    readonly TsDeviceSide: {
        readonly TsDeviceSide_Undefined: 0;
        readonly TsDeviceSide_Right: 1;
        readonly TsDeviceSide_Left: 2;
    };
    readonly TsDeviceEvent: {
        readonly TsDeviceEvent_DeviceAttached: 1;
        readonly TsDeviceEvent_DeviceDetached: 2;
    };
    readonly TsDeviceEventPolicy: {
        readonly TsDeviceEventPolicy_Enumerate: 1;
    };
    readonly TsForceFeedbackLockDirection: {
        readonly TsForceFeedbackLockDirection_Up: 1;
        readonly TsForceFeedbackLockDirection_Down: 2;
        readonly TsForceFeedbackLockDirection_Both: 3;
    };
    readonly TsAssetType: {
        readonly Undefined: 0;
        readonly Spline: 1;
        readonly HapticEffect: 2;
        readonly Material: 3;
        readonly TouchSequence: 4;
        readonly PresetAnimation: 5;
        readonly SceneAnimation: 6;
    };
    readonly TsMapping2dVersion: {
        readonly Undefined: 0;
        readonly Mapping_4_5_4: 1;
        readonly Mapping_4_5_5: 2;
        readonly Mapping_4_6_0: 3;
        readonly MappingLeftGlove_1_0_0: 4;
        readonly MappingRightGlove_1_0_0: 5;
        readonly Mapping_4_5_4_Legacy: 6;
        readonly Mapping_4_5_5_Legacy: 7;
        readonly Mapping_5_0_0: 8;
        readonly MappingLeftGlove_1_2_0: 9;
        readonly MappingRightGlove_1_2_0: 10;
        readonly Mapping_5_0_1: 11;
        readonly Mapping_5_0_2: 12;
        readonly Mapping_5_0_3: 13;
        readonly Mapping_4_7_0: 14;
        readonly MappingLeftGlove_1_3_0: 15;
        readonly MappingRightGlove_1_3_0: 16;
        readonly Mapping_4_X_Medical: 17;
        readonly Mapping_4_5_6: 18;
    };
    readonly TsLayout2dType: {
        readonly Undefined: 0;
        readonly Electric: 1;
        readonly Temperature: 2;
        readonly Vibration: 3;
        readonly Emg: 4;
        readonly Ecg: 5;
    };
    readonly TsLayout2dElementType: {
        readonly Undefined: 0;
        readonly Cell: 1;
        readonly Channel: 2;
    };
    readonly TsBone2dSide: {
        readonly Undefined: 0;
        readonly Front: 1;
        readonly Back: 2;
    };
    readonly TsHapticParamType: {
        readonly Undefined: 0;
        readonly Period: 1;
        readonly Amplitude: 2;
        readonly PulseWidth: 3;
        readonly Temperature: 4;
    };
};
export declare const teslasuitRecordSchema: {
    readonly TsVersion: {
        readonly major: "uint32";
        readonly minor: "uint32";
        readonly patch: "uint32";
        readonly build: "uint32";
    };
    readonly TsDevice: {
        readonly uuid: "bytes16";
    };
    readonly TsVec2f: {
        readonly x: "float32";
        readonly y: "float32";
    };
    readonly TsVec3f: {
        readonly x: "float32";
        readonly y: "float32";
        readonly z: "float32";
    };
    readonly TsQuat: {
        readonly w: "float32";
        readonly x: "float32";
        readonly y: "float32";
        readonly z: "float32";
    };
    readonly TsMocapBone: {
        readonly position: "TsVec3f";
        readonly rotation: "TsQuat";
    };
    readonly TsMocapSensor: {
        readonly quat9x: "TsQuat";
        readonly quat6x: "TsQuat";
        readonly accel: "TsVec3f";
        readonly gyro: "TsVec3f";
        readonly magn: "TsVec3f";
        readonly linear_accel: "TsVec3f";
        readonly timestamp: "uint64";
    };
    readonly TsForceFeedbackConfig: {
        readonly bone: "int32";
        readonly angle: "float32";
        readonly hardness_percent: "uint8";
        readonly lock_direction: "int32";
    };
    readonly TsHapticParam: {
        readonly type: "uint32";
        readonly value: "uint64";
    };
    readonly TsHapticParamMultiplier: {
        readonly type: "uint32";
        readonly value: "float32";
    };
    readonly TsEmgOptions: {
        readonly lower_bandwidth: "uint32";
        readonly upper_bandwidth: "uint32";
        readonly sampling_frequency: "uint32";
        readonly sample_size: "uint8";
    };
    readonly TsBiaConfig: {
        readonly channels: "uint32[]";
        readonly number_of_channels: "uint32";
        readonly start_frequency: "uint32";
        readonly frequency_step: "uint32";
        readonly number_of_steps: "uint32";
    };
    readonly TsComplex: {
        readonly real_value: "int32";
        readonly im_value: "int32";
    };
    readonly TsHrv: {
        readonly mean_rr: "float32";
        readonly sdnn: "float32";
        readonly sdsd: "float32";
        readonly rmssd: "float32";
        readonly sd1: "float32";
        readonly sd2: "float32";
        readonly lf_hf: "float32";
    };
};
