// src/integrations/manus/constants.ts
var manusSdkVersion = "3.2.1";
var manusLimits = Object.freeze({
  "NUM_FINGERS_ON_HAND": 5,
  "NUM_FLEX_SEGMENTS_PER_FINGER": 2,
  "MAX_NUM_IMUS_ON_GLOVE": 6,
  "MAX_USERS": 16,
  "MAX_NUM_CHARS_IN_USERNAME": 64,
  "MAX_NUM_CHARS_IN_MEASUREMENT": 64,
  "MAX_NUM_CHARS_IN_HOST_NAME": 256,
  "MAX_NUM_CHARS_IN_IP_ADDRESS": 40,
  "MAX_NUM_CHARS_IN_TRACKER_ID": 256,
  "MAX_NUM_CHARS_IN_TRACKER_MANUFACTURER": 256,
  "MAX_NUM_CHARS_IN_TRACKER_PRODUCTNAME": 256,
  "MAX_NUM_SETTINGS_IN_TRACKERS": 4,
  "MAX_NUM_TRACKER_SYSTEMS": 6,
  "MAX_NUM_CHARS_IN_TRACKERSYSTEM": 64,
  "MAX_NUM_CHARS_IN_TRACKERSYSTEM_FILE_PATH": 256,
  "MAX_NUM_CHARS_IN_TRACKERSYSTEM_FILE_EXTENSION": 16,
  "MAX_NUM_CHARS_IN_TARGET_ID": 256,
  "MAX_NUM_CHARS_IN_VERSION": 16,
  "UNINITIALIZED_ID": 0,
  "MAX_NUMBER_OF_HOSTS": 100,
  "MAX_NUMBER_OF_DONGLES": 16,
  "MAX_NUM_CHARS_IN_LICENSE_TYPE": 64,
  "MAX_NUM_CHARS_IN_CALIBRATION_TITLE": 64,
  "MAX_NUM_CHARS_IN_CALIBRATION_DESCRIPTION": 256,
  "MAX_NUM_CHARS_IN_CALIBRATION_FILE": 65536,
  "MAX_NUMBER_OF_GLOVES": 32,
  "MAX_NUMBER_OF_HAPTICS_DONGLES": 16,
  "MAX_NUMBER_OF_SKELETONS": 32,
  "MAX_NUMBER_OF_USERS": 16,
  "NUMBER_OF_TRACKERS_PER_POLYGON_SKELETON": 8,
  "MAX_NUMBER_OF_TRACKERS": 128,
  "MAX_NUM_CHARS_IN_NODE_NAME": 256,
  "MAX_CHAIN_LENGTH": 32,
  "MAX_NUM_FINGER_IDS": 10,
  "MAX_NUM_TOE_IDS": 10,
  "MAX_NUM_CHARS_IN_SYSTEM_ERROR_MESSAGE": 256,
  "MAX_NUM_CHAR_DEBUGGING_ID": 64,
  "MAX_NUMBER_OF_ERGONOMICS_DATA": 32,
  "MAX_RAW_DEVICE_DATA_SENSOR_SIZE": 5,
  "MAX_NUMBER_OF_SESSIONS": 8,
  "MAX_NUMBER_OF_SKELETONS_PER_SESSION": 32,
  "MAX_NUM_CHARS_IN_SKELETON_NAME": 256,
  "MAX_NUM_CHARS_IN_TIMECODE_INTERFACE_STRINGS": 64,
  "MAX_NUMBER_OF_AUDIO_INTERFACES": 32,
  "MAX_BONE_WEIGHTS_PER_VERTEX": 4,
  "MAX_NUMBER_OF_NODES_PER_ESTIMATION_SKELETON": 40,
  "MAX_GESTURE_DATA_CHUNK_SIZE": 64,
  "MAX_NUM_CHARS_IN_OPENXR_FEATURE_STRING": 64,
  "MAX_NUMBER_OF_NETDEVICES": 16,
  "MAX_NUM_CHARS_IN_LICENSE": 4096,
  "MAX_NUM_CHARS_IN_MESSAGE": 256,
  "SECONDS_TO_FIND_HOSTS": 2,
  "SECONDS_TO_FIND_LOCAL_HOSTS": 2,
  "DEFAULT_BUFFER_SIZE": 512
});
var manusEnums = Object.freeze({
  SDKReturnCode: Object.freeze({
    "SDKReturnCode_Success": 0,
    "SDKReturnCode_Error": 1,
    "SDKReturnCode_InvalidArgument": 2,
    "SDKReturnCode_ArgumentSizeMismatch": 3,
    "SDKReturnCode_UnsupportedStringSizeEncountered": 4,
    "SDKReturnCode_SdkNotAvailable": 5,
    "SDKReturnCode_HostFinderNotAvailable": 6,
    "SDKReturnCode_DataNotAvailable": 7,
    "SDKReturnCode_MemoryError": 8,
    "SDKReturnCode_InternalError": 9,
    "SDKReturnCode_FunctionCalledAtWrongTime": 10,
    "SDKReturnCode_NotConnected": 11,
    "SDKReturnCode_ConnectionTimeout": 12,
    "SDKReturnCode_InvalidID": 13,
    "SDKReturnCode_NullPointer": 14,
    "SDKReturnCode_InvalidSequence": 15,
    "SDKReturnCode_NoCoordinateSystemSet": 16,
    "SDKReturnCode_SdkIsTerminating": 17,
    "SDKReturnCode_StubNullPointer": 18,
    "SDKReturnCode_SkeletonNotLoaded": 19,
    "SDKReturnCode_FunctionNotAvailable": 20,
    "SDKReturnCode_MAX_SIZE": 21
  }),
  LogSeverity: Object.freeze({
    "LogSeverity_Debug": 0,
    "LogSeverity_Info": 1,
    "LogSeverity_Warn": 2,
    "LogSeverity_Error": 3
  }),
  SessionType: Object.freeze({
    "SessionType_Unknown": 0,
    "SessionType_UnityPlugin": 1,
    "SessionType_UnrealPlugin": 2,
    "SessionType_CoreSDK": 3
  }),
  TrackerType: Object.freeze({
    "TrackerType_Unknown": 0,
    "TrackerType_Head": 1,
    "TrackerType_Waist": 2,
    "TrackerType_LeftHand": 3,
    "TrackerType_RightHand": 4,
    "TrackerType_LeftFoot": 5,
    "TrackerType_RightFoot": 6,
    "TrackerType_LeftUpperArm": 7,
    "TrackerType_RightUpperArm": 8,
    "TrackerType_LeftUpperLeg": 9,
    "TrackerType_RightUpperLeg": 10,
    "TrackerType_Controller": 11,
    "TrackerType_Camera": 12,
    "TrackerType_MAX_SIZE": 13
  }),
  TrackingQuality: Object.freeze({
    "TrackingQuality_Untrackable": 0,
    "TrackingQuality_BadTracking": 1,
    "TrackingQuality_Trackable": 2
  }),
  TrackerSystemType: Object.freeze({
    "TrackerSystemType_Unknown": 0,
    "TrackerSystemType_Antilatency": 1,
    "TrackerSystemType_ART": 2,
    "TrackerSystemType_OpenVR": 3,
    "TrackerSystemType_Optitrack": 4,
    "TrackerSystemType_Vicon": 5,
    "TrackerSystemType_OpenXR": 6
  }),
  TrackerSystemSettingType: Object.freeze({
    "TrackerSystemSettingType_Undefined": 0,
    "TrackerSystemSettingType_SettingInt": 1,
    "TrackerSystemSettingType_SettingFile": 2,
    "TrackerSystemSettingType_SettingBool": 3,
    "TrackerSystemSettingType_SettingIp": 4,
    "TrackerSystemSettingType_MAX_SIZE": 5
  }),
  TrackedPoint: Object.freeze({
    "TrackedPoint_Unknown": 0,
    "TrackedPoint_Casing": 1,
    "TrackedPoint_Joint": 2
  }),
  DevicePairedState: Object.freeze({
    "DevicePairedState_Unknown": 0,
    "DevicePairedState_Paired": 1,
    "DevicePairedState_Unpaired": 2,
    "DevicePairedState_Pairing": 3
  }),
  DeviceClassType: Object.freeze({
    "DeviceClassType_Unknown": 0,
    "DeviceClassType_Dongle": 1,
    "DeviceClassType_Glove": 2,
    "DeviceClassType_Glongle": 3
  }),
  DeviceFamilyType: Object.freeze({
    "DeviceFamilyType_Unknown": 0,
    "DeviceFamilyType_Prime1": 1,
    "DeviceFamilyType_Prime2": 2,
    "DeviceFamilyType_PrimeX": 3,
    "DeviceFamilyType_Metaglove": 4,
    "DeviceFamilyType_Prime3": 5,
    "DeviceFamilyType_Virtual": 6,
    "DeviceFamilyType_MetaglovePro": 7,
    "DeviceFamilyType_MetagloveProPrecision": 8,
    "DeviceFamilyType_MetagloveProHaptics": 9,
    "DeviceFamilyType_MetagloveProPrecisionHaptics": 10,
    "DeviceFamilyType_MetagloveAir": 11,
    "DeviceFamilyType_MetagloveAirHaptic": 12,
    "DeviceFamilyType_MetagloveTopModule": 13
  }),
  ProfileType: Object.freeze({
    "ProfileType_Hands": 0,
    "ProfileType_FullBody": 1,
    "ProfileType_MAX_SIZE": 2
  }),
  GloveProfileType: Object.freeze({
    "GloveProfileType_Invalid": 0,
    "GloveProfileType_Metaglove": 1,
    "GloveProfileType_MetaglovePro": 2
  }),
  MeasurementType: Object.freeze({
    "MeasurementType_Unknown": 0,
    "MeasurementType_PlayerHeight": 1,
    "MeasurementType_SpineLength": 2,
    "MeasurementType_NeckLength": 3,
    "MeasurementType_UpperArmLength": 4,
    "MeasurementType_LowerArmLength": 5,
    "MeasurementType_ArmLength": 6,
    "MeasurementType_ArmSpan": 7,
    "MeasurementType_UpperLegLength": 8,
    "MeasurementType_LowerLegLength": 9,
    "MeasurementType_LegLength": 10,
    "MeasurementType_HandLength": 11,
    "MeasurementType_FootLength": 12,
    "MeasurementType_HipWidth": 13,
    "MeasurementType_ShoulderWidth": 14,
    "MeasurementType_ShoulderHeight": 15,
    "MeasurementType_HeadLength": 16,
    "MeasurementType_Thickness": 17,
    "MeasurementType_ArmRatio": 18,
    "MeasurementType_LegRatio": 19,
    "MeasurementType_MAX_SIZE": 20
  }),
  TrackerOffsetType: Object.freeze({
    "TrackerOffsetType_Unknown": 0,
    "TrackerOffsetType_HeadTrackerToHead": 1,
    "TrackerOffsetType_HeadTrackerToTopOfHead": 2,
    "TrackerOffsetType_LeftHandTrackerToWrist": 3,
    "TrackerOffsetType_RightHandTrackerToWrist": 4,
    "TrackerOffsetType_LeftFootTrackerToAnkle": 5,
    "TrackerOffsetType_RightFootTrackerToAnkle": 6,
    "TrackerOffsetType_HipTrackerToHip": 7,
    "TrackerOffsetType_HipTrackerToLeftLeg": 8,
    "TrackerOffsetType_HipTrackerToRightLeg": 9,
    "TrackerOffsetType_LeftUpperArmTrackerToElbow": 10,
    "TrackerOffsetType_RightUpperArmTrackerToElbow": 11,
    "TrackerOffsetType_LeftUpperArmTrackerToShoulder": 12,
    "TrackerOffsetType_RightUpperArmTrackerToShoulder": 13,
    "TrackerOffsetType_LeftHandTrackerToCasing": 14,
    "TrackerOffsetType_RightHandTrackerToCasing": 15,
    "TrackerOffsetType_MAX_SIZE": 16
  }),
  ExtraTrackerOffsetType: Object.freeze({
    "ExtraTrackerOffsetType_Unknown": 0,
    "ExtraTrackerOffsetType_HeadForward": 1,
    "ExtraTrackerOffsetType_HipForward": 2,
    "ExtraTrackerOffsetType_HipHeight": 3,
    "ExtraTrackerOffsetType_MAX_SIZE": 4
  }),
  MeasurementUnit: Object.freeze({
    "MeasurementUnit_Meters": 0,
    "MeasurementUnit_Percentage": 1
  }),
  MeasurementCategory: Object.freeze({
    "MeasurementCategory_Misc": 0,
    "MeasurementCategory_Generic": 1,
    "MeasurementCategory_Arms": 2,
    "MeasurementCategory_Legs": 3,
    "MeasurementCategory_Body": 4
  }),
  UpdateStatusEnum: Object.freeze({
    "UpdateStatusEnum_Unknown": 0,
    "UpdateStatusEnum_NoUpdateAvailable": 1,
    "UpdateStatusEnum_UpdateAvailable": 2,
    "UpdateStatusEnum_MandatoryUpdateAvailable": 3,
    "UpdateStatusEnum_UpdatingInitializing": 4,
    "UpdateStatusEnum_UpdatingBootloader": 5,
    "UpdateStatusEnum_UpdatingFirmware": 6,
    "UpdateStatusEnum_UpdatingFinalizing": 7,
    "UpdateStatusEnum_UpdatingFailed": 8,
    "UpdateStatusEnum_UpdatingRestartRequired": 9,
    "UpdateStatusEnum_UpdatingTimedOut": 10
  }),
  SkeletonType: Object.freeze({
    "SkeletonType_Invalid": 0,
    "SkeletonType_Hand": 1,
    "SkeletonType_Body": 2,
    "SkeletonType_Both": 3
  }),
  SkeletonTargetType: Object.freeze({
    "SkeletonTargetType_Invalid": 0,
    "SkeletonTargetType_UserData": 1,
    "SkeletonTargetType_UserIndexData": 2,
    "SkeletonTargetType_AnimationData": 3,
    "SkeletonTargetType_GloveData": 4
  }),
  NodeType: Object.freeze({
    "NodeType_Invalid": 0,
    "NodeType_Joint": 1,
    "NodeType_Mesh": 2,
    "NodeType_Leaf": 3,
    "NodeType_Collider": 4
  }),
  NodeSettingsFlag: Object.freeze({
    "NodeSettingsFlag_None": 0,
    "NodeSettingsFlag_IK": 1,
    "NodeSettingsFlag_Foot": 2,
    "NodeSettingsFlag_RotationOffset": 4,
    "NodeSettingsFlag_Leaf": 8
  }),
  ChainType: Object.freeze({
    "ChainType_Invalid": 0,
    "ChainType_Arm": 1,
    "ChainType_Leg": 2,
    "ChainType_Neck": 3,
    "ChainType_Spine": 4,
    "ChainType_FingerThumb": 5,
    "ChainType_FingerIndex": 6,
    "ChainType_FingerMiddle": 7,
    "ChainType_FingerRing": 8,
    "ChainType_FingerPinky": 9,
    "ChainType_Pelvis": 10,
    "ChainType_Head": 11,
    "ChainType_Shoulder": 12,
    "ChainType_Hand": 13,
    "ChainType_Foot": 14,
    "ChainType_Toe": 15
  }),
  CollisionType: Object.freeze({
    "CollisionType_None": 0,
    "CollisionType_Discrete": 1,
    "CollisionType_Continuous": 2
  }),
  ColliderType: Object.freeze({
    "ColliderType_Invalid": 0,
    "ColliderType_Sphere": 1,
    "ColliderType_Capsule": 2,
    "ColliderType_Box": 3
  }),
  Side: Object.freeze({
    "Side_Invalid": 0,
    "Side_Left": 1,
    "Side_Right": 2,
    "Side_Center": 3
  }),
  HandMotion: Object.freeze({
    "HandMotion_None": 0,
    "HandMotion_IMU": 1,
    "HandMotion_Tracker": 2,
    "HandMotion_Tracker_RotationOnly": 3,
    "HandMotion_Auto": 4
  }),
  AxisDirection: Object.freeze({
    "AxisDirection_Invalid": 0,
    "AxisDirection_Backward": 1,
    "AxisDirection_Left": 2,
    "AxisDirection_Down": 3,
    "AxisDirection_Up": 4,
    "AxisDirection_Right": 5,
    "AxisDirection_Forward": 6
  }),
  AxisView: Object.freeze({
    "AxisView_Invalid": 0,
    "AxisView_ZFromViewer": 1,
    "AxisView_YFromViewer": 2,
    "AxisView_XFromViewer": 3,
    "AxisView_XToViewer": 4,
    "AxisView_YToViewer": 5,
    "AxisView_ZToViewer": 6
  }),
  AxisPolarity: Object.freeze({
    "AxisPolarity_Invalid": 0,
    "AxisPolarity_NegativeZ": 1,
    "AxisPolarity_NegativeY": 2,
    "AxisPolarity_NegativeX": 3,
    "AxisPolarity_PositiveX": 4,
    "AxisPolarity_PositiveY": 5,
    "AxisPolarity_PositiveZ": 6
  }),
  SystemMessageType: Object.freeze({
    "SystemMessageType_Unknown": 0,
    "SystemMessageType_LibDebugReplugDongle": 1,
    "SystemMessageType_LibDebugRxStall": 2,
    "SystemMessageType_LibDebugTxStall": 3,
    "SystemMessageType_TrackerError": 4,
    "SystemMessageType_TrackerOk": 5,
    "SystemMessageType_TrackerSystemOutOfDate": 6,
    "SystemMessageType_GloveSanityErrorPSOCInit": 7,
    "SystemMessageType_GloveSanityErrorQCBatV": 8,
    "SystemMessageType_GloveSanityErrorQCLRACalib": 9,
    "SystemMessageType_GloveSanityErrorQCFlexInit": 10,
    "SystemMessageType_GloveSanityErrorQCIMUInit": 11,
    "SystemMessageType_GloveSanityErrorQCIMUCalib": 12,
    "SystemMessageType_GloveSanityErrorQCID": 13,
    "SystemMessageType_GloveSanityErrorQCInterCPU": 14,
    "SystemMessageType_SessionConnectionVersionMismatch": 15,
    "SystemMessageType_TemporarySkeletonModified": 16,
    "SystemMessageType_SessionRefusedDueToLicenseIssue": 17,
    "SystemMessageType_LaunchDevTools": 18,
    "SystemMessageType_MaxSeatMixing": 19,
    "SystemMessageType_DeprecatedLicense": 20,
    "SystemMessageType_LicenseSupportExpired": 21,
    "SystemMessageType_NetSeatsExhausted": 22
  }),
  ErgonomicsDataType: Object.freeze({
    "ErgonomicsDataType_LeftFingerThumbCMCSpread": 0,
    "ErgonomicsDataType_LeftFingerThumbCMCStretch": 1,
    "ErgonomicsDataType_LeftFingerThumbMCPStretch": 2,
    "ErgonomicsDataType_LeftFingerThumbIPStretch": 3,
    "ErgonomicsDataType_LeftFingerIndexMCPSpread": 4,
    "ErgonomicsDataType_LeftFingerIndexMCPStretch": 5,
    "ErgonomicsDataType_LeftFingerIndexPIPStretch": 6,
    "ErgonomicsDataType_LeftFingerIndexDIPStretch": 7,
    "ErgonomicsDataType_LeftFingerMiddleMCPSpread": 8,
    "ErgonomicsDataType_LeftFingerMiddleMCPStretch": 9,
    "ErgonomicsDataType_LeftFingerMiddlePIPStretch": 10,
    "ErgonomicsDataType_LeftFingerMiddleDIPStretch": 11,
    "ErgonomicsDataType_LeftFingerRingMCPSpread": 12,
    "ErgonomicsDataType_LeftFingerRingMCPStretch": 13,
    "ErgonomicsDataType_LeftFingerRingPIPStretch": 14,
    "ErgonomicsDataType_LeftFingerRingDIPStretch": 15,
    "ErgonomicsDataType_LeftFingerPinkyMCPSpread": 16,
    "ErgonomicsDataType_LeftFingerPinkyMCPStretch": 17,
    "ErgonomicsDataType_LeftFingerPinkyPIPStretch": 18,
    "ErgonomicsDataType_LeftFingerPinkyDIPStretch": 19,
    "ErgonomicsDataType_RightFingerThumbCMCSpread": 20,
    "ErgonomicsDataType_RightFingerThumbCMCStretch": 21,
    "ErgonomicsDataType_RightFingerThumbMCPStretch": 22,
    "ErgonomicsDataType_RightFingerThumbIPStretch": 23,
    "ErgonomicsDataType_RightFingerIndexMCPSpread": 24,
    "ErgonomicsDataType_RightFingerIndexMCPStretch": 25,
    "ErgonomicsDataType_RightFingerIndexPIPStretch": 26,
    "ErgonomicsDataType_RightFingerIndexDIPStretch": 27,
    "ErgonomicsDataType_RightFingerMiddleMCPSpread": 28,
    "ErgonomicsDataType_RightFingerMiddleMCPStretch": 29,
    "ErgonomicsDataType_RightFingerMiddlePIPStretch": 30,
    "ErgonomicsDataType_RightFingerMiddleDIPStretch": 31,
    "ErgonomicsDataType_RightFingerRingMCPSpread": 32,
    "ErgonomicsDataType_RightFingerRingMCPStretch": 33,
    "ErgonomicsDataType_RightFingerRingPIPStretch": 34,
    "ErgonomicsDataType_RightFingerRingDIPStretch": 35,
    "ErgonomicsDataType_RightFingerPinkyMCPSpread": 36,
    "ErgonomicsDataType_RightFingerPinkyMCPStretch": 37,
    "ErgonomicsDataType_RightFingerPinkyPIPStretch": 38,
    "ErgonomicsDataType_RightFingerPinkyDIPStretch": 39,
    "ErgonomicsDataType_MAX_SIZE": 40
  }),
  LicenseType: Object.freeze({
    "LicenseType_Undefined": 0,
    "LicenseType_Polygon": 1,
    "LicenseType_CoreXO": 2,
    "LicenseType_CorePro": 3,
    "LicenseType_CoreXOPro": 4,
    "LicenseType_CoreX": 5,
    "LicenseType_CoreO": 6,
    "LicenseType_CoreQ": 7,
    "LicenseType_CoreXPro": 8,
    "LicenseType_CoreOPro": 9,
    "LicenseType_CoreQPro": 10,
    "LicenseType_CoreXOQPro": 11,
    "LicenseType_CoreXR": 12,
    "LicenseType_CorePrimeThree": 13,
    "LicenseType_Feature": 14
  }),
  LicenseTermType: Object.freeze({
    "LicenseTermType_Unknown": 0,
    "LicenseTermType_Recurring": 1,
    "LicenseTermType_Perpetual": 2
  }),
  LicenseStatus: Object.freeze({
    "LicenseStatus_Unknown": 0,
    "LicenseStatus_Valid": 1,
    "LicenseStatus_Invalid": 2,
    "LicenseStatus_Expired": 3,
    "LicenseStatus_SupportExpired": 4
  }),
  NetSeatState: Object.freeze({
    "NetSeatState_Unknown": 0,
    "NetSeatState_SeatGranted": 1,
    "NetSeatState_AllSeatsTaken": 2,
    "NetSeatState_HostUnlicensed": 3
  }),
  TimecodeFPS: Object.freeze({
    "TimecodeFPS_Undefined": 0,
    "TimecodeFPS_23_976": 1,
    "TimecodeFPS_24": 2,
    "TimecodeFPS_25": 3,
    "TimecodeFPS_29_97": 4,
    "TimecodeFPS_30": 5,
    "TimecodeFPS_48": 6,
    "TimecodeFPS_50": 7,
    "TimecodeFPS_59_94": 8,
    "TimecodeFPS_60": 9,
    "TimecodeFPS_29_97DF": 10,
    "TimecodeFPS_59_94DF": 11
  }),
  FingerJointType: Object.freeze({
    "FingerJointType_Invalid": 0,
    "FingerJointType_Metacarpal": 1,
    "FingerJointType_Proximal": 2,
    "FingerJointType_Intermediate": 3,
    "FingerJointType_Distal": 4,
    "FingerJointType_Tip": 5
  }),
  SetGloveCalibrationReturnCode: Object.freeze({
    "SetGloveCalibrationReturnCode_Error": 0,
    "SetGloveCalibrationReturnCode_Success": 1,
    "SetGloveCalibrationReturnCode_VersionError": 2,
    "SetGloveCalibrationReturnCode_WrongSideError": 3,
    "SetGloveCalibrationReturnCode_GloveNotFoundError": 4,
    "SetGloveCalibrationReturnCode_UserServiceError": 5,
    "SetGloveCalibrationReturnCode_DeserializationError": 6,
    "SetGloveCalibrationReturnCode_MAX_SIZE": 7
  }),
  MessageType: Object.freeze({
    "MessageType_Unknown": 0,
    "MessageType_Info": 1,
    "MessageType_Success": 2,
    "MessageType_Warning": 3,
    "MessageType_Error": 4
  })
});

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/files/json.ts
function parseBoundedJson(text, maxValues, maxDepth, error3, options) {
  let at = 0, count = 0;
  const fail3 = () => {
    throw error3("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error3("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail3();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail3();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error3("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object3 = c === "{", result = object3 ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object3 ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object3) {
          if (text[at] !== '"') return fail3();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail3();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object3 ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail3();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail3();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error3("capacity");
        return BigInt(m[0]);
      }
      return fail3();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail3();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail3();
  return value;
}

// src/local/haptics-request.ts
function assertHapticsSignal(value, error3) {
  if (value === void 0) return;
  const s = value;
  if (!s || typeof s.aborted !== "boolean" || typeof s.addEventListener !== "function" || typeof s.removeEventListener !== "function")
    throw error3();
}
function hapticsFields(input, keys, error3) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error3();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error3();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/manus/schema.ts
var manusStructSchema = Object.freeze({
  ManusVec3: Object.freeze([
    {
      "name": "x",
      "type": "float"
    },
    {
      "name": "y",
      "type": "float"
    },
    {
      "name": "z",
      "type": "float"
    }
  ]),
  ManusVec2: Object.freeze([
    {
      "name": "x",
      "type": "float"
    },
    {
      "name": "y",
      "type": "float"
    }
  ]),
  ManusQuaternion: Object.freeze([
    {
      "name": "w",
      "type": "float"
    },
    {
      "name": "x",
      "type": "float"
    },
    {
      "name": "y",
      "type": "float"
    },
    {
      "name": "z",
      "type": "float"
    }
  ]),
  ManusTransform: Object.freeze([
    {
      "name": "position",
      "type": "ManusVec3"
    },
    {
      "name": "rotation",
      "type": "ManusQuaternion"
    },
    {
      "name": "scale",
      "type": "ManusVec3"
    }
  ]),
  Color: Object.freeze([
    {
      "name": "r",
      "type": "float"
    },
    {
      "name": "g",
      "type": "float"
    },
    {
      "name": "b",
      "type": "float"
    },
    {
      "name": "a",
      "type": "float"
    }
  ]),
  ManusTimestampInfo: Object.freeze([
    {
      "name": "fraction",
      "type": "uint16_t"
    },
    {
      "name": "second",
      "type": "uint8_t"
    },
    {
      "name": "minute",
      "type": "uint8_t"
    },
    {
      "name": "hour",
      "type": "uint8_t"
    },
    {
      "name": "day",
      "type": "uint8_t"
    },
    {
      "name": "month",
      "type": "uint8_t"
    },
    {
      "name": "year",
      "type": "uint32_t"
    },
    {
      "name": "timecode",
      "type": "bool"
    }
  ]),
  ManusTimestamp: Object.freeze([
    {
      "name": "time",
      "type": "uint64_t"
    }
  ]),
  IMUCalibrationInfo: Object.freeze([
    {
      "name": "mag",
      "type": "uint32_t"
    },
    {
      "name": "acc",
      "type": "uint32_t"
    },
    {
      "name": "gyr",
      "type": "uint32_t"
    },
    {
      "name": "sys",
      "type": "uint32_t"
    }
  ]),
  Version: Object.freeze([
    {
      "name": "major",
      "type": "uint32_t"
    },
    {
      "name": "minor",
      "type": "uint32_t"
    },
    {
      "name": "patch",
      "type": "uint32_t"
    },
    {
      "name": "label",
      "type": "char",
      "capacity": 16
    },
    {
      "name": "sha",
      "type": "char",
      "capacity": 16
    },
    {
      "name": "tag",
      "type": "char",
      "capacity": 16
    }
  ]),
  FirmwareVersion: Object.freeze([
    {
      "name": "version",
      "type": "int32_t"
    },
    {
      "name": "timestamp",
      "type": "ManusTimestamp"
    }
  ]),
  ManusVersion: Object.freeze([
    {
      "name": "versionInfo",
      "type": "char",
      "capacity": 16
    }
  ]),
  ManusHost: Object.freeze([
    {
      "name": "hostName",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "ipAddress",
      "type": "char",
      "capacity": 40
    },
    {
      "name": "manusCoreVersion",
      "type": "Version"
    }
  ]),
  Message: Object.freeze([
    {
      "name": "type",
      "type": "MessageType"
    },
    {
      "name": "message",
      "type": "char",
      "capacity": 256
    }
  ]),
  Response: Object.freeze([
    {
      "name": "result",
      "type": "bool"
    },
    {
      "name": "message",
      "type": "Message"
    }
  ]),
  TrackerId: Object.freeze([
    {
      "name": "id",
      "type": "char",
      "capacity": 256
    }
  ]),
  TrackerData: Object.freeze([
    {
      "name": "lastUpdateTime",
      "type": "ManusTimestamp"
    },
    {
      "name": "trackerId",
      "type": "TrackerId"
    },
    {
      "name": "userId",
      "type": "uint32_t"
    },
    {
      "name": "isHmd",
      "type": "bool"
    },
    {
      "name": "trackerType",
      "type": "TrackerType"
    },
    {
      "name": "rotation",
      "type": "ManusQuaternion"
    },
    {
      "name": "position",
      "type": "ManusVec3"
    },
    {
      "name": "quality",
      "type": "TrackingQuality"
    },
    {
      "name": "trackedPoint",
      "type": "TrackedPoint"
    }
  ]),
  TrackerStreamInfo: Object.freeze([
    {
      "name": "publishTime",
      "type": "ManusTimestamp"
    },
    {
      "name": "trackerCount",
      "type": "uint32_t"
    }
  ]),
  TrackingSystemInfo: Object.freeze([
    {
      "name": "name",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "description",
      "type": "char",
      "capacity": 64
    }
  ]),
  TrackerSystemSettingBool: Object.freeze([
    {
      "name": "value",
      "type": "bool"
    }
  ]),
  TrackerSystemSettingFile: Object.freeze([
    {
      "name": "value",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "extension",
      "type": "char",
      "capacity": 16
    }
  ]),
  TrackerSystemSettingInt: Object.freeze([
    {
      "name": "value",
      "type": "int32_t"
    },
    {
      "name": "min",
      "type": "int32_t"
    },
    {
      "name": "max",
      "type": "int32_t"
    }
  ]),
  TrackerSystemSettingIp: Object.freeze([
    {
      "name": "value",
      "type": "char",
      "capacity": 40
    }
  ]),
  TrackerSystemSetting: Object.freeze([
    {
      "name": "id",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "settingInt",
      "type": "TrackerSystemSettingInt"
    },
    {
      "name": "settingFile",
      "type": "TrackerSystemSettingFile"
    },
    {
      "name": "settingBool",
      "type": "TrackerSystemSettingBool"
    },
    {
      "name": "settingIp",
      "type": "TrackerSystemSettingIp"
    },
    {
      "name": "settingtype",
      "type": "TrackerSystemSettingType"
    }
  ]),
  TrackerSystem: Object.freeze([
    {
      "name": "id",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "active",
      "type": "bool"
    },
    {
      "name": "trackerSystemSettings",
      "type": "TrackerSystemSetting",
      "capacity": 4,
      "count": "currentSettingsCount"
    },
    {
      "name": "currentSettingsCount",
      "type": "uint32_t"
    }
  ]),
  GestureProbability: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "percent",
      "type": "float"
    }
  ]),
  GestureProbabilities: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "isUserID",
      "type": "bool"
    },
    {
      "name": "totalGestureCount",
      "type": "uint32_t"
    },
    {
      "name": "gestureData",
      "type": "GestureProbability",
      "capacity": 64,
      "count": "gestureCount"
    },
    {
      "name": "gestureCount",
      "type": "uint32_t"
    }
  ]),
  GestureStreamInfo: Object.freeze([
    {
      "name": "publishTime",
      "type": "ManusTimestamp"
    },
    {
      "name": "gestureProbabilitiesCount",
      "type": "uint32_t"
    }
  ]),
  SkeletonNode: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "transform",
      "type": "ManusTransform"
    }
  ]),
  SkeletonInfo: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "nodesCount",
      "type": "uint32_t"
    },
    {
      "name": "publishTime",
      "type": "ManusTimestamp"
    }
  ]),
  RawSkeletonInfo: Object.freeze([
    {
      "name": "gloveId",
      "type": "uint32_t"
    },
    {
      "name": "nodesCount",
      "type": "uint32_t"
    },
    {
      "name": "publishTime",
      "type": "ManusTimestamp"
    }
  ]),
  SkeletonStreamInfo: Object.freeze([
    {
      "name": "publishTime",
      "type": "ManusTimestamp"
    },
    {
      "name": "skeletonsCount",
      "type": "uint32_t"
    }
  ]),
  RawDeviceData: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "sensorCount",
      "type": "uint32_t"
    },
    {
      "name": "sensorData",
      "type": "ManusTransform",
      "capacity": 5,
      "count": "sensorCount"
    },
    {
      "name": "rotation",
      "type": "ManusQuaternion"
    }
  ]),
  RawDeviceDataInfo: Object.freeze([
    {
      "name": "publishTime",
      "type": "ManusTimestamp"
    },
    {
      "name": "rawDeviceDataCount",
      "type": "uint32_t"
    }
  ]),
  ErgonomicsData: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "isUserID",
      "type": "bool"
    },
    {
      "name": "data",
      "type": "float",
      "capacity": 40
    }
  ]),
  ErgonomicsStream: Object.freeze([
    {
      "name": "publishTime",
      "type": "ManusTimestamp"
    },
    {
      "name": "data",
      "type": "ErgonomicsData",
      "capacity": 32,
      "count": "dataCount"
    },
    {
      "name": "dataCount",
      "type": "uint32_t"
    }
  ]),
  DongleLandscapeData: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "classType",
      "type": "DeviceClassType"
    },
    {
      "name": "familyType",
      "type": "DeviceFamilyType"
    },
    {
      "name": "isHaptics",
      "type": "bool"
    },
    {
      "name": "hardwareVersion",
      "type": "Version"
    },
    {
      "name": "firmwareVersion",
      "type": "Version"
    },
    {
      "name": "firmwareTimestamp",
      "type": "ManusTimestamp"
    },
    {
      "name": "chargingState",
      "type": "uint32_t"
    },
    {
      "name": "channel",
      "type": "int32_t"
    },
    {
      "name": "updateStatus",
      "type": "UpdateStatusEnum"
    },
    {
      "name": "licenseType",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "lastSeen",
      "type": "ManusTimestamp"
    },
    {
      "name": "leftGloveID",
      "type": "uint32_t"
    },
    {
      "name": "rightGloveID",
      "type": "uint32_t"
    },
    {
      "name": "licenseLevel",
      "type": "LicenseType"
    },
    {
      "name": "licenseExpiration",
      "type": "ManusTimestamp"
    },
    {
      "name": "licenseMaxNumberOfGlovePairs",
      "type": "uint32_t"
    },
    {
      "name": "netDeviceID",
      "type": "uint32_t"
    },
    {
      "name": "licenseName",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "licenseTermType",
      "type": "LicenseTermType"
    },
    {
      "name": "licenseStatus",
      "type": "LicenseStatus"
    }
  ]),
  GloveLandscapeData: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "classType",
      "type": "DeviceClassType"
    },
    {
      "name": "familyType",
      "type": "DeviceFamilyType"
    },
    {
      "name": "side",
      "type": "Side"
    },
    {
      "name": "isHaptics",
      "type": "bool"
    },
    {
      "name": "pairedState",
      "type": "DevicePairedState"
    },
    {
      "name": "dongleID",
      "type": "uint32_t"
    },
    {
      "name": "hardwareVersion",
      "type": "Version"
    },
    {
      "name": "firmwareVersion",
      "type": "Version"
    },
    {
      "name": "firmwareTimestamp",
      "type": "ManusTimestamp"
    },
    {
      "name": "updateStatus",
      "type": "UpdateStatusEnum"
    },
    {
      "name": "batteryPercentage",
      "type": "uint32_t"
    },
    {
      "name": "transmissionStrength",
      "type": "int32_t"
    },
    {
      "name": "iMUCalibrationInfo",
      "type": "IMUCalibrationInfo",
      "capacity": 6
    },
    {
      "name": "lastSeen",
      "type": "ManusTimestamp"
    },
    {
      "name": "excluded",
      "type": "bool"
    },
    {
      "name": "netDeviceID",
      "type": "uint32_t"
    }
  ]),
  Measurement: Object.freeze([
    {
      "name": "entryType",
      "type": "MeasurementType"
    },
    {
      "name": "value",
      "type": "float"
    },
    {
      "name": "unit",
      "type": "MeasurementUnit"
    },
    {
      "name": "category",
      "type": "MeasurementCategory"
    },
    {
      "name": "displayName",
      "type": "char",
      "capacity": 64
    }
  ]),
  TrackerOffset: Object.freeze([
    {
      "name": "entryType",
      "type": "TrackerOffsetType"
    },
    {
      "name": "translation",
      "type": "ManusVec3"
    },
    {
      "name": "rotation",
      "type": "ManusQuaternion"
    }
  ]),
  ExtraTrackerOffset: Object.freeze([
    {
      "name": "entryType",
      "type": "ExtraTrackerOffsetType"
    },
    {
      "name": "value",
      "type": "float"
    }
  ]),
  TrackerLandscapeData: Object.freeze([
    {
      "name": "id",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "type",
      "type": "TrackerType"
    },
    {
      "name": "systemType",
      "type": "TrackerSystemType"
    },
    {
      "name": "user",
      "type": "uint32_t"
    },
    {
      "name": "isHMD",
      "type": "bool"
    },
    {
      "name": "manufacturer",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "productName",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "trackedPoint",
      "type": "TrackedPoint"
    }
  ]),
  UserProfileLandscapeData: Object.freeze([
    {
      "name": "profileType",
      "type": "ProfileType"
    },
    {
      "name": "measurements",
      "type": "Measurement",
      "capacity": 20
    },
    {
      "name": "trackerOffsets",
      "type": "TrackerOffset",
      "capacity": 16
    },
    {
      "name": "extraTrackerOffsets",
      "type": "ExtraTrackerOffset",
      "capacity": 4
    },
    {
      "name": "leftGloveCalibrationTimestamp",
      "type": "ManusTimestamp"
    },
    {
      "name": "rightGloveCalibrationTimestamp",
      "type": "ManusTimestamp"
    }
  ]),
  UserLandscapeData: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "name",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "dongleID",
      "type": "uint32_t"
    },
    {
      "name": "leftGloveID",
      "type": "uint32_t"
    },
    {
      "name": "rightGloveID",
      "type": "uint32_t"
    },
    {
      "name": "profile",
      "type": "UserProfileLandscapeData"
    },
    {
      "name": "userIndex",
      "type": "uint32_t"
    }
  ]),
  SkeletonLandscapeData: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "session",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "userId",
      "type": "uint32_t"
    },
    {
      "name": "type",
      "type": "SkeletonType"
    },
    {
      "name": "rootBoneName",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "scaled",
      "type": "bool"
    }
  ]),
  DeviceLandscape: Object.freeze([
    {
      "name": "dongles",
      "type": "DongleLandscapeData",
      "capacity": 16,
      "count": "dongleCount"
    },
    {
      "name": "dongleCount",
      "type": "uint32_t"
    },
    {
      "name": "gloves",
      "type": "GloveLandscapeData",
      "capacity": 32,
      "count": "gloveCount"
    },
    {
      "name": "gloveCount",
      "type": "uint32_t"
    }
  ]),
  UserLandscape: Object.freeze([
    {
      "name": "users",
      "type": "UserLandscapeData",
      "capacity": 16,
      "count": "userCount"
    },
    {
      "name": "userCount",
      "type": "uint32_t"
    }
  ]),
  SkeletonLandscape: Object.freeze([
    {
      "name": "skeletons",
      "type": "SkeletonLandscapeData",
      "capacity": 32,
      "count": "skeletonCount"
    },
    {
      "name": "skeletonCount",
      "type": "uint32_t"
    }
  ]),
  TrackerLandscape: Object.freeze([
    {
      "name": "trackers",
      "type": "TrackerLandscapeData",
      "capacity": 128,
      "count": "trackerCount"
    },
    {
      "name": "trackerCount",
      "type": "uint32_t"
    }
  ]),
  LicenseInfo: Object.freeze([
    {
      "name": "maxGlovePairs",
      "type": "uint32_t"
    },
    {
      "name": "recording",
      "type": "bool"
    },
    {
      "name": "exporting",
      "type": "bool"
    },
    {
      "name": "advancedExporting",
      "type": "bool"
    },
    {
      "name": "unitySession",
      "type": "bool"
    },
    {
      "name": "unrealSession",
      "type": "bool"
    },
    {
      "name": "openXRSession",
      "type": "bool"
    },
    {
      "name": "sdk",
      "type": "bool"
    },
    {
      "name": "raw",
      "type": "bool"
    },
    {
      "name": "mobuSession",
      "type": "bool"
    },
    {
      "name": "xsensSession",
      "type": "bool"
    },
    {
      "name": "optitrackSession",
      "type": "bool"
    },
    {
      "name": "qualisysSession",
      "type": "bool"
    },
    {
      "name": "viconSession",
      "type": "bool"
    },
    {
      "name": "nokovSession",
      "type": "bool"
    },
    {
      "name": "icidoSession",
      "type": "bool"
    },
    {
      "name": "siemensSession",
      "type": "bool"
    },
    {
      "name": "vredSession",
      "type": "bool"
    },
    {
      "name": "integrated",
      "type": "bool"
    },
    {
      "name": "cortexSession",
      "type": "bool"
    },
    {
      "name": "fzMotionSession",
      "type": "bool"
    },
    {
      "name": "worldVizSession",
      "type": "bool"
    },
    {
      "name": "noraxonSession",
      "type": "bool"
    },
    {
      "name": "noitomSession",
      "type": "bool"
    },
    {
      "name": "abletonSession",
      "type": "bool"
    },
    {
      "name": "linuxTarget",
      "type": "bool"
    },
    {
      "name": "netSeats",
      "type": "uint32_t"
    }
  ]),
  SettingsLandscape: Object.freeze([
    {
      "name": "manusCoreVersion",
      "type": "Version"
    },
    {
      "name": "license",
      "type": "LicenseInfo"
    },
    {
      "name": "playbackMode",
      "type": "bool"
    },
    {
      "name": "ignoreSessionTimeOuts",
      "type": "bool"
    },
    {
      "name": "firmwareOne",
      "type": "FirmwareVersion"
    },
    {
      "name": "firmwareTwo",
      "type": "FirmwareVersion"
    },
    {
      "name": "recordingMode",
      "type": "bool"
    },
    {
      "name": "isNetDevice",
      "type": "bool"
    },
    {
      "name": "isConnectedAsNetDevice",
      "type": "bool"
    }
  ]),
  TimecodeInterface: Object.freeze([
    {
      "name": "name",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "api",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "index",
      "type": "int"
    }
  ]),
  TimeLandscape: Object.freeze([
    {
      "name": "interfaces",
      "type": "TimecodeInterface",
      "capacity": 32,
      "count": "interfaceCount"
    },
    {
      "name": "interfaceCount",
      "type": "uint32_t"
    },
    {
      "name": "currentInterface",
      "type": "TimecodeInterface"
    },
    {
      "name": "fps",
      "type": "TimecodeFPS"
    },
    {
      "name": "fakeTimecode",
      "type": "bool"
    },
    {
      "name": "useSyncPulse",
      "type": "bool"
    },
    {
      "name": "deviceKeepAlive",
      "type": "bool"
    },
    {
      "name": "syncStatus",
      "type": "bool"
    },
    {
      "name": "timecodeStatus",
      "type": "bool"
    },
    {
      "name": "ltcChannel",
      "type": "int32_t"
    }
  ]),
  GestureLandscapeData: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "name",
      "type": "char",
      "capacity": 64
    }
  ]),
  NetDeviceLandscapeData: Object.freeze([
    {
      "name": "netDeviceID",
      "type": "uint32_t"
    },
    {
      "name": "hostname",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "ip",
      "type": "char",
      "capacity": 40
    },
    {
      "name": "netSeatState",
      "type": "NetSeatState"
    },
    {
      "name": "netSeatsTotal",
      "type": "uint32_t"
    },
    {
      "name": "netSeatsUsed",
      "type": "uint32_t"
    }
  ]),
  NetDevicesLandscape: Object.freeze([
    {
      "name": "numberOfNetDevices",
      "type": "uint32_t"
    },
    {
      "name": "netDevices",
      "type": "NetDeviceLandscapeData",
      "capacity": 16,
      "count": "numberOfNetDevices"
    }
  ]),
  Landscape: Object.freeze([
    {
      "name": "gloveDevices",
      "type": "DeviceLandscape"
    },
    {
      "name": "users",
      "type": "UserLandscape"
    },
    {
      "name": "skeletons",
      "type": "SkeletonLandscape"
    },
    {
      "name": "trackers",
      "type": "TrackerLandscape"
    },
    {
      "name": "settings",
      "type": "SettingsLandscape"
    },
    {
      "name": "netDevices",
      "type": "NetDevicesLandscape"
    },
    {
      "name": "time",
      "type": "TimeLandscape"
    },
    {
      "name": "gestureCount",
      "type": "uint32_t"
    }
  ]),
  NodeSettingsIK: Object.freeze([
    {
      "name": "ikAim",
      "type": "float"
    }
  ]),
  NodeSettingsFoot: Object.freeze([
    {
      "name": "heightFromGround",
      "type": "float"
    }
  ]),
  NodeSettingsRotationOffset: Object.freeze([
    {
      "name": "value",
      "type": "ManusQuaternion"
    }
  ]),
  NodeSettingsLeaf: Object.freeze([
    {
      "name": "direction",
      "type": "ManusVec3"
    },
    {
      "name": "length",
      "type": "float"
    }
  ]),
  NodeSettings: Object.freeze([
    {
      "name": "usedSettings",
      "type": "NodeSettingsFlag"
    },
    {
      "name": "ik",
      "type": "NodeSettingsIK"
    },
    {
      "name": "foot",
      "type": "NodeSettingsFoot"
    },
    {
      "name": "rotationOffset",
      "type": "NodeSettingsRotationOffset"
    },
    {
      "name": "leaf",
      "type": "NodeSettingsLeaf"
    }
  ]),
  NodeSetup: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "name",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "type",
      "type": "NodeType"
    },
    {
      "name": "transform",
      "type": "ManusTransform"
    },
    {
      "name": "parentID",
      "type": "uint32_t"
    },
    {
      "name": "settings",
      "type": "NodeSettings"
    }
  ]),
  ChainSettingsPelvis: Object.freeze([
    {
      "name": "hipHeight",
      "type": "float"
    },
    {
      "name": "hipBendOffset",
      "type": "float"
    },
    {
      "name": "thicknessMultiplier",
      "type": "float"
    }
  ]),
  ChainSettingsLeg: Object.freeze([
    {
      "name": "reverseKneeDirection",
      "type": "bool"
    },
    {
      "name": "kneeRotationOffset",
      "type": "float"
    },
    {
      "name": "footForwardOffset",
      "type": "float"
    },
    {
      "name": "footSideOffset",
      "type": "float"
    }
  ]),
  ChainSettingsSpine: Object.freeze([
    {
      "name": "spineBendOffset",
      "type": "float"
    }
  ]),
  ChainSettingsNeck: Object.freeze([
    {
      "name": "neckBendOffset",
      "type": "float"
    }
  ]),
  ChainSettingsHead: Object.freeze([
    {
      "name": "headPitchOffset",
      "type": "float"
    },
    {
      "name": "headYawOffset",
      "type": "float"
    },
    {
      "name": "headTiltOffset",
      "type": "float"
    },
    {
      "name": "useLeafAtEnd",
      "type": "bool"
    }
  ]),
  ChainSettingsArm: Object.freeze([
    {
      "name": "armLengthMultiplier",
      "type": "float"
    },
    {
      "name": "elbowRotationOffset",
      "type": "float"
    },
    {
      "name": "armRotationOffset",
      "type": "ManusVec3"
    },
    {
      "name": "positionMultiplier",
      "type": "ManusVec3"
    },
    {
      "name": "positionOffset",
      "type": "ManusVec3"
    }
  ]),
  ChainSettingsShoulder: Object.freeze([
    {
      "name": "forwardOffset",
      "type": "float"
    },
    {
      "name": "shrugOffset",
      "type": "float"
    },
    {
      "name": "forwardMultiplier",
      "type": "float"
    },
    {
      "name": "shrugMultiplier",
      "type": "float"
    }
  ]),
  ChainSettingsFinger: Object.freeze([
    {
      "name": "useLeafAtEnd",
      "type": "bool"
    },
    {
      "name": "metacarpalBoneId",
      "type": "int32_t"
    },
    {
      "name": "handChainId",
      "type": "int32_t"
    },
    {
      "name": "fingerWidth",
      "type": "float"
    }
  ]),
  ChainSettingsHand: Object.freeze([
    {
      "name": "fingerChainIds",
      "type": "int32_t",
      "capacity": 10,
      "count": "fingerChainIdsUsed"
    },
    {
      "name": "fingerChainIdsUsed",
      "type": "int32_t"
    },
    {
      "name": "handMotion",
      "type": "HandMotion"
    }
  ]),
  ChainSettingsFoot: Object.freeze([
    {
      "name": "toeChainIds",
      "type": "int32_t",
      "capacity": 10,
      "count": "toeChainIdsUsed"
    },
    {
      "name": "toeChainIdsUsed",
      "type": "int32_t"
    }
  ]),
  ChainSettingsToe: Object.freeze([
    {
      "name": "footChainId",
      "type": "int32_t"
    },
    {
      "name": "useLeafAtEnd",
      "type": "bool"
    }
  ]),
  ChainSettings: Object.freeze([
    {
      "name": "usedSettings",
      "type": "ChainType"
    },
    {
      "name": "pelvis",
      "type": "ChainSettingsPelvis"
    },
    {
      "name": "leg",
      "type": "ChainSettingsLeg"
    },
    {
      "name": "spine",
      "type": "ChainSettingsSpine"
    },
    {
      "name": "neck",
      "type": "ChainSettingsNeck"
    },
    {
      "name": "head",
      "type": "ChainSettingsHead"
    },
    {
      "name": "arm",
      "type": "ChainSettingsArm"
    },
    {
      "name": "shoulder",
      "type": "ChainSettingsShoulder"
    },
    {
      "name": "finger",
      "type": "ChainSettingsFinger"
    },
    {
      "name": "hand",
      "type": "ChainSettingsHand"
    },
    {
      "name": "foot",
      "type": "ChainSettingsFoot"
    },
    {
      "name": "toe",
      "type": "ChainSettingsToe"
    }
  ]),
  ChainSetup: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "type",
      "type": "ChainType"
    },
    {
      "name": "dataType",
      "type": "ChainType"
    },
    {
      "name": "dataIndex",
      "type": "uint32_t"
    },
    {
      "name": "nodeIdCount",
      "type": "uint32_t"
    },
    {
      "name": "nodeIds",
      "type": "uint32_t",
      "capacity": 32,
      "count": "nodeIdCount"
    },
    {
      "name": "settings",
      "type": "ChainSettings"
    },
    {
      "name": "side",
      "type": "Side"
    }
  ]),
  SphereColliderSetup: Object.freeze([
    {
      "name": "radius",
      "type": "float"
    }
  ]),
  CapsuleColliderSetup: Object.freeze([
    {
      "name": "radius",
      "type": "float"
    },
    {
      "name": "length",
      "type": "float"
    }
  ]),
  BoxColliderSetup: Object.freeze([
    {
      "name": "size",
      "type": "ManusVec3"
    }
  ]),
  ColliderSetup: Object.freeze([
    {
      "name": "nodeID",
      "type": "uint32_t"
    },
    {
      "name": "localPosition",
      "type": "ManusVec3"
    },
    {
      "name": "localRotation",
      "type": "ManusVec3"
    },
    {
      "name": "type",
      "type": "ColliderType"
    },
    {
      "name": "sphere",
      "type": "SphereColliderSetup"
    },
    {
      "name": "capsule",
      "type": "CapsuleColliderSetup"
    },
    {
      "name": "box",
      "type": "BoxColliderSetup"
    }
  ]),
  Weight: Object.freeze([
    {
      "name": "nodeID",
      "type": "uint32_t"
    },
    {
      "name": "weightValue",
      "type": "float"
    }
  ]),
  Vertex: Object.freeze([
    {
      "name": "position",
      "type": "ManusVec3"
    },
    {
      "name": "weightsCount",
      "type": "uint32_t"
    },
    {
      "name": "weights",
      "type": "Weight",
      "capacity": 4,
      "count": "weightsCount"
    }
  ]),
  Triangle: Object.freeze([
    {
      "name": "vertexIndex1",
      "type": "int32_t"
    },
    {
      "name": "vertexIndex2",
      "type": "int32_t"
    },
    {
      "name": "vertexIndex3",
      "type": "int32_t"
    }
  ]),
  SkeletonTargetUserData: Object.freeze([
    {
      "name": "userID",
      "type": "uint32_t"
    }
  ]),
  SkeletonTargetUserIndexData: Object.freeze([
    {
      "name": "userIndex",
      "type": "uint32_t"
    }
  ]),
  SkeletonTargetAnimationData: Object.freeze([
    {
      "name": "id",
      "type": "char",
      "capacity": 256
    }
  ]),
  SkeletonTargetGloveData: Object.freeze([
    {
      "name": "gloveID",
      "type": "uint32_t"
    }
  ]),
  SkeletonSettings: Object.freeze([
    {
      "name": "scaleToTarget",
      "type": "bool"
    },
    {
      "name": "useEndPointApproximations",
      "type": "bool"
    },
    {
      "name": "collisionType",
      "type": "CollisionType"
    },
    {
      "name": "targetType",
      "type": "SkeletonTargetType"
    },
    {
      "name": "skeletonTargetUserData",
      "type": "SkeletonTargetUserData"
    },
    {
      "name": "skeletonTargetUserIndexData",
      "type": "SkeletonTargetUserIndexData"
    },
    {
      "name": "skeletonTargetAnimationData",
      "type": "SkeletonTargetAnimationData"
    },
    {
      "name": "skeletonGloveData",
      "type": "SkeletonTargetGloveData"
    }
  ]),
  SkeletonSetupInfo: Object.freeze([
    {
      "name": "id",
      "type": "uint32_t"
    },
    {
      "name": "type",
      "type": "SkeletonType"
    },
    {
      "name": "settings",
      "type": "SkeletonSettings"
    },
    {
      "name": "name",
      "type": "char",
      "capacity": 256
    }
  ]),
  SkeletonSetupArraySizes: Object.freeze([
    {
      "name": "nodesCount",
      "type": "uint32_t"
    },
    {
      "name": "chainsCount",
      "type": "uint32_t"
    },
    {
      "name": "collidersCount",
      "type": "uint32_t"
    },
    {
      "name": "meshCount",
      "type": "uint32_t"
    }
  ]),
  TemporarySkeletonInfo: Object.freeze([
    {
      "name": "name",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "index",
      "type": "uint32_t"
    }
  ]),
  TemporarySkeletonsInfoForSession: Object.freeze([
    {
      "name": "sessionId",
      "type": "uint32_t"
    },
    {
      "name": "sessionName",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "skeletonCount",
      "type": "uint32_t"
    },
    {
      "name": "skeletonInfo",
      "type": "TemporarySkeletonInfo",
      "capacity": 32,
      "count": "skeletonCount"
    }
  ]),
  TemporarySkeletonCountForSession: Object.freeze([
    {
      "name": "sessionId",
      "type": "uint32_t"
    },
    {
      "name": "sessionName",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "skeletonCount",
      "type": "uint32_t"
    }
  ]),
  TemporarySkeletonCountForAllSessions: Object.freeze([
    {
      "name": "sessionsCount",
      "type": "uint32_t"
    },
    {
      "name": "temporarySkeletonCountForSessions",
      "type": "TemporarySkeletonCountForSession",
      "capacity": 8,
      "count": "sessionsCount"
    }
  ]),
  TemporarySkeletonSessionsData: Object.freeze([
    {
      "name": "sessionsCount",
      "type": "uint32_t"
    },
    {
      "name": "temporarySkeletonsSessions",
      "type": "TemporarySkeletonsInfoForSession",
      "capacity": 8,
      "count": "sessionsCount"
    }
  ]),
  SystemMessage: Object.freeze([
    {
      "name": "type",
      "type": "SystemMessageType"
    },
    {
      "name": "infoString",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "infoUInt",
      "type": "uint32_t"
    }
  ]),
  NodeInfo: Object.freeze([
    {
      "name": "nodeId",
      "type": "uint32_t"
    },
    {
      "name": "parentId",
      "type": "uint32_t"
    },
    {
      "name": "chainType",
      "type": "ChainType"
    },
    {
      "name": "side",
      "type": "Side"
    },
    {
      "name": "fingerJointType",
      "type": "FingerJointType"
    }
  ]),
  GloveCalibrationArgs: Object.freeze([
    {
      "name": "gloveId",
      "type": "uint32_t"
    }
  ]),
  GloveCalibrationStepArgs: Object.freeze([
    {
      "name": "gloveId",
      "type": "uint32_t"
    },
    {
      "name": "stepIndex",
      "type": "uint32_t"
    }
  ]),
  GloveCalibrationStepData: Object.freeze([
    {
      "name": "index",
      "type": "uint32_t"
    },
    {
      "name": "title",
      "type": "char",
      "capacity": 64
    },
    {
      "name": "description",
      "type": "char",
      "capacity": 256
    },
    {
      "name": "time",
      "type": "float"
    }
  ]),
  CoordinateSystemVUH: Object.freeze([
    {
      "name": "view",
      "type": "AxisView"
    },
    {
      "name": "up",
      "type": "AxisPolarity"
    },
    {
      "name": "handedness",
      "type": "Side"
    },
    {
      "name": "unitScale",
      "type": "float"
    }
  ]),
  CoordinateSystemDirection: Object.freeze([
    {
      "name": "x",
      "type": "AxisDirection"
    },
    {
      "name": "y",
      "type": "AxisDirection"
    },
    {
      "name": "z",
      "type": "AxisDirection"
    },
    {
      "name": "unitScale",
      "type": "float"
    }
  ]),
  TrackerDirection: Object.freeze([
    {
      "name": "type",
      "type": "TrackerOffsetType"
    },
    {
      "name": "side",
      "type": "ManusVec3"
    },
    {
      "name": "up",
      "type": "ManusVec3"
    },
    {
      "name": "forward",
      "type": "ManusVec3"
    }
  ]),
  CalibrationProfile: Object.freeze([
    {
      "name": "trackerOffsets",
      "type": "TrackerOffset",
      "capacity": 16
    },
    {
      "name": "trackerDirections",
      "type": "TrackerDirection",
      "capacity": 16
    },
    {
      "name": "measurements",
      "type": "Measurement",
      "capacity": 20
    }
  ])
});

// src/integrations/manus/reader.ts
var ManusDataError = class extends Error {
  constructor(code) {
    super(`MANUS data: ${code}`);
    this.code = code;
    this.name = "ManusDataError";
  }
  code;
};
var error = (code) => {
  throw new ManusDataError(code);
};
var u64max = 18446744073709551615n;
var intBounds = {
  uint8_t: [0, 255],
  uint16_t: [0, 65535],
  uint32_t: [0, 4294967295],
  int32_t: [-2147483648, 2147483647],
  int: [-2147483648, 2147483647]
};
var arrays = [
  Uint8Array,
  Uint8ClampedArray,
  Int8Array,
  Uint16Array,
  Int16Array,
  Uint32Array,
  Int32Array,
  Float32Array,
  Float64Array,
  BigUint64Array,
  BigInt64Array
];
var arrayTypes = new Map(
  arrays.map((c) => [c.prototype, c])
);
var numericArray = (value) => ArrayBuffer.isView(value) && arrayTypes.has(Object.getPrototypeOf(value));
var typedPrototype = Object.getPrototypeOf(Uint8Array.prototype);
var typedLength = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "length"
).get;
var typedBuffer = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "buffer"
).get;
var typedOffset = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "byteOffset"
).get;
var typedBytes = Object.getOwnPropertyDescriptor(
  typedPrototype,
  "byteLength"
).get;
function bytes(text) {
  try {
    return utf8Length(text);
  } catch {
    return error("format");
  }
}
function bounds(input) {
  const o = hapticsFields(
    input,
    ["maxBytes", "maxValues", "maxDepth"],
    () => new ManusDataError("input")
  );
  const integer2 = (k, fallback, max) => {
    const n = o[k] === void 0 ? fallback : o[k];
    if (!Number.isSafeInteger(n) || n < 1 || n > max)
      return error("input");
    return n;
  };
  return {
    maxBytes: integer2("maxBytes", 4194304, 16777216),
    maxValues: integer2("maxValues", 1e5, 1e6),
    maxDepth: integer2("maxDepth", 32, 64)
  };
}
function decodeManusStruct(type, input, options = {}) {
  if (typeof type !== "string" || !Object.hasOwn(manusStructSchema, type))
    return error("input");
  const snapshot = snapshotManusInput(input, options);
  return Object.freeze({
    type,
    data: projectManusStruct(type, snapshot.value),
    raw: Object.freeze({
      value: snapshot.value,
      ...snapshot.text === void 0 ? {} : { text: snapshot.text },
      ...snapshot.bytes ? { bytes: snapshot.bytes } : {}
    })
  });
}
function snapshotManusInput(input, options = {}) {
  const limit = bounds(options);
  let text, rawBytes, value = input;
  if (input instanceof Uint8Array) {
    const length = typedBytes.call(input), buffer = typedBuffer.call(input);
    if (length > limit.maxBytes) return error("capacity");
    if (typeof SharedArrayBuffer !== "undefined" && buffer instanceof SharedArrayBuffer)
      return error("input");
    rawBytes = new Uint8Array(
      new Uint8Array(buffer, typedOffset.call(input), length)
    );
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        rawBytes
      );
    } catch {
      return error("format");
    }
  } else if (typeof input === "string") text = input;
  if (text !== void 0) {
    if (bytes(text) > limit.maxBytes) return error("capacity");
    value = parseBoundedJson(
      text,
      limit.maxValues,
      limit.maxDepth,
      (code) => new ManusDataError(code),
      { unsafeIntegers: "bigint" }
    );
  }
  let values = 0, retainedBytes = 0;
  const active = /* @__PURE__ */ new Set();
  function charge(count = 1, size = 8) {
    values += count;
    retainedBytes += size;
    if (values > limit.maxValues || retainedBytes > limit.maxBytes)
      error("capacity");
  }
  function copy(v, depth) {
    if (depth > limit.maxDepth) return error("capacity");
    charge();
    if (v === null || typeof v === "boolean" || typeof v === "number") return v;
    if (typeof v === "bigint") {
      if (v < -9223372036854775808n || v > u64max) return error("format");
      return v;
    }
    if (typeof v === "string") {
      charge(0, bytes(v));
      return v;
    }
    if (!v || typeof v !== "object" || active.has(v)) return error("format");
    if (numericArray(v)) {
      const length = typedLength.call(v), buffer = typedBuffer.call(v);
      if (typeof SharedArrayBuffer !== "undefined" && buffer instanceof SharedArrayBuffer)
        return error("input");
      charge(length, typedBytes.call(v));
      if (Reflect.ownKeys(v).length !== length) return error("format");
      const C = arrayTypes.get(Object.getPrototypeOf(v));
      return new C(v);
    }
    const array = Array.isArray(v);
    if (!array && ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
      return error("format");
    const keys = Reflect.ownKeys(v);
    if (keys.length > limit.maxValues - values + (array ? 1 : 0))
      return error("capacity");
    active.add(v);
    let result;
    if (array) {
      if (keys.length !== v.length + 1) return error("format");
      const a = [];
      for (let i = 0; i < v.length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d?.enumerable || !("value" in d)) return error("format");
        a.push(copy(d.value, depth + 1));
      }
      result = Object.freeze(a);
    } else {
      const o = /* @__PURE__ */ Object.create(null);
      for (const k of keys) {
        const d = Object.getOwnPropertyDescriptor(v, k);
        if (typeof k !== "string" || !d.enumerable || !("value" in d))
          return error("format");
        charge(0, bytes(k));
        o[k] = copy(d.value, depth + 1);
      }
      result = Object.freeze(o);
    }
    active.delete(v);
    return result;
  }
  const raw = copy(value, 0);
  return Object.freeze({
    value: raw,
    logicalBytes: retainedBytes,
    ...text === void 0 ? {} : { text },
    ...rawBytes ? { bytes: rawBytes } : {}
  });
}
function projectManusStruct(type, raw) {
  if (typeof type !== "string" || !Object.hasOwn(manusStructSchema, type))
    return error("input");
  function number3(v, lo, hi) {
    if (typeof v !== "number" || !Number.isInteger(v) || v < lo || v > hi)
      return error("format");
    return v;
  }
  function field(f, v, record) {
    if (f.capacity !== void 0) {
      if (f.type === "char") {
        if (typeof v !== "string" || v.includes("\0") || bytes(v) >= f.capacity)
          return error("format");
        return v;
      }
      if (!Array.isArray(v) && !numericArray(v)) return error("format");
      const count = f.count ? number3(record[f.count], 0, f.capacity) : f.capacity;
      if (v.length !== count && v.length !== f.capacity) return error("format");
      const element = { name: f.name, type: f.type }, result = [];
      for (let i = 0; i < count; i++) result.push(field(element, v[i], record));
      return Object.freeze(result);
    }
    if (f.type === "uint64_t") {
      if (typeof v === "number") {
        if (!Number.isSafeInteger(v) || v < 0) return error("format");
        v = BigInt(v);
      }
      if (typeof v !== "bigint" || v < 0n || v > u64max) return error("format");
      return v;
    }
    if (f.type === "bool") {
      if (typeof v !== "boolean") return error("format");
      return v;
    }
    if (f.type === "float" || f.type === "double") {
      if (typeof v === "bigint") return Number(v);
      if (typeof v !== "number") return error("format");
      return v;
    }
    if (Object.hasOwn(intBounds, f.type))
      return number3(v, ...intBounds[f.type]);
    if (Object.hasOwn(manusEnums, f.type))
      return number3(v, -2147483648, 2147483647);
    return struct(f.type, v);
  }
  function struct(name, v) {
    if (!v || typeof v !== "object" || Array.isArray(v) || numericArray(v))
      return error("format");
    const r = v, out = Object.assign(/* @__PURE__ */ Object.create(null), r);
    for (const f of manusStructSchema[name]) {
      if (!Object.hasOwn(r, f.name)) return error("format");
      out[f.name] = field(f, r[f.name], r);
    }
    return Object.freeze(out);
  }
  return struct(type, raw);
}
function manusFingerPowers(input) {
  if (!Array.isArray(input) && !(input instanceof Float32Array) && !(input instanceof Float64Array))
    return error("input");
  const array = Array.isArray(input), length = array ? input.length : typedLength.call(input);
  if (length !== 5 || Reflect.ownKeys(input).length !== (array ? 6 : 5))
    return error("input");
  if (!array && typeof SharedArrayBuffer !== "undefined" && typedBuffer.call(input) instanceof SharedArrayBuffer)
    return error("input");
  const result = [];
  for (let i = 0; i < 5; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d?.enumerable || !("value" in d)) return error("input");
    const n = d.value;
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 1)
      return error("input");
    result.push(n);
  }
  return Object.freeze(result);
}

// src/integrations/manus/native-haptics.ts
var fail = () => {
  throw new ManusDataError("format");
};
var object = (v) => v && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v) ? v : fail();
var number = (v, min = 1, max = 4294967295) => typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max ? v : fail();
var bigint = (v, min = 1n, max = 18446744073709551615n) => typeof v === "bigint" && v >= min && v <= max ? v : fail();
function stop(input) {
  const r = object(input), gloveId = number(r.gloveId), cueId = bigint(r.cueId, 0n, 9007199254740991n);
  if (typeof r.reason !== "string" || !r.reason || r.reason.length > 64 || r.reason.includes("\0") || typeof r.attempted !== "boolean" || typeof r.identityVerified !== "boolean" || r.physicalConfirmation !== "not-reported")
    fail();
  for (const k of ["lookupCode", "sdkCode"])
    if (r[k] !== void 0) number(r[k], -2147483648, 2147483647);
  if (r.outcome === "idle") {
    if (cueId !== 0n || r.attempted || r.identityVerified || r.lookupCode !== void 0 || r.sdkCode !== void 0)
      fail();
  } else if (r.outcome === "sdk-zero-dispatched") {
    if (!cueId || !r.attempted || !r.identityVerified || r.lookupCode !== 0 || r.sdkCode !== 0)
      fail();
  } else if (r.outcome === "unconfirmed") {
    if (!cueId || r.attempted !== r.identityVerified || r.attempted && r.lookupCode !== 0 || !r.attempted && r.sdkCode !== void 0 || r.sdkCode === 0)
      fail();
  } else fail();
  return Object.freeze({ ...r, gloveId, cueId });
}
function projectManusHapticsStatus(input) {
  const r = object(input);
  if (typeof r.enabled !== "boolean" || typeof r.quarantined !== "boolean" || !Array.isArray(r.active) || r.active.length > 32 || !Array.isArray(r.lastStops) || r.lastStops.length > 32)
    fail();
  const active = r.active.map((x) => {
    const a = object(x);
    if (typeof a.uncertain !== "boolean" || a.uncertain && !r.quarantined)
      fail();
    return Object.freeze({
      ...a,
      gloveId: number(a.gloveId),
      cueId: bigint(a.cueId, 1n, 9007199254740991n),
      expiresMonotonicNs: bigint(a.expiresMonotonicNs),
      uncertain: a.uncertain
    });
  });
  const lastStops = r.lastStops.map(stop);
  for (const a of [active, lastStops])
    if (new Set(a.map((x) => x.gloveId)).size !== a.length) fail();
  if (!r.enabled && (r.quarantined || active.length || lastStops.length))
    fail();
  return Object.freeze({
    ...r,
    enabled: r.enabled,
    quarantined: r.quarantined,
    active: Object.freeze(active),
    lastStops: Object.freeze(lastStops)
  });
}
function decodeManusStopReceipt(input, options = {}) {
  return stop(snapshotManusInput(input, options).value);
}
function decodeManusHapticsStatus(input, options = {}) {
  return projectManusHapticsStatus(snapshotManusInput(input, options).value);
}
function decodeManusVibrationReceipt(input, options = {}) {
  const r = object(snapshotManusInput(input, options).value), gloveId = number(r.gloveId), cueId = bigint(r.cueId, 1n, 9007199254740991n), expiresMonotonicNs = bigint(r.expiresMonotonicNs);
  if (r.accepted !== true || r.sdkCode !== 0 || r.physicalConfirmation !== "not-reported")
    fail();
  const replaced = r.replaced === void 0 ? void 0 : stop(r.replaced);
  if (replaced && (replaced.gloveId !== gloveId || replaced.cueId >= cueId || replaced.outcome !== "sdk-zero-dispatched"))
    fail();
  return Object.freeze({
    ...r,
    gloveId,
    cueId,
    expiresMonotonicNs,
    powers: manusFingerPowers(r.powers),
    ...replaced ? { replaced } : {}
  });
}

// src/integrations/manus/native-reader.ts
var fail2 = () => {
  throw new ManusDataError("format");
};
var object2 = (v) => v && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v) ? v : fail2();
var integer = (v, min = 0, max = 4294967295) => typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max ? v : fail2();
var list = (v, count) => Array.isArray(v) && (count === void 0 || v.length === count) ? v : fail2();
var unique = (items, key) => {
  const ids = /* @__PURE__ */ new Set();
  for (const item of items) {
    const id = key(item);
    if (ids.has(id)) fail2();
    ids.add(id);
  }
};
var strings = (v) => typeof v === "string" && v.length > 0 && v.length <= 256 && !v.includes("\0") ? v : fail2();
var sdk = (name, v) => projectManusStruct(name, v);
function decodeManusNativeRecord(input, options = {}) {
  const snapshot = snapshotManusInput(input, options), r = object2(snapshot.value), p = r.payload;
  const sequence = integer(r.sequence, 1, Number.MAX_SAFE_INTEGER);
  if (typeof r.receivedMonotonicNs !== "bigint" || r.receivedMonotonicNs < 0n || r.receivedMonotonicNs > 18446744073709551615n)
    fail2();
  let payload;
  switch (r.stream) {
    case "connected":
    case "disconnected":
      payload = sdk("ManusHost", p);
      break;
    case "system":
      payload = sdk("SystemMessage", p);
      break;
    case "ergonomics": {
      const v = sdk("ErgonomicsStream", p);
      unique(v.data, (x) => {
        const a = x;
        return `${a.isUserID}:${a.id}`;
      });
      payload = v;
      break;
    }
    case "log": {
      const v = object2(p), length = integer(v.length), severity = integer(v.severity, -2147483648, 2147483647);
      if (!(v.bytes instanceof Uint8Array) || Object.getPrototypeOf(v.bytes) !== Uint8Array.prototype || v.bytes.length !== length)
        fail2();
      payload = Object.freeze({
        ...v,
        length,
        severity,
        bytes: new Uint8Array(v.bytes)
      });
      break;
    }
    case "landscape": {
      const v = object2(p), landscape = sdk("Landscape", v.landscape);
      unique(
        landscape.gloveDevices.gloves,
        (x) => x.id
      );
      const gestureNames = v.gestureNames === void 0 ? void 0 : list(v.gestureNames, landscape.gestureCount).map(
        (x) => sdk("GestureLandscapeData", x)
      );
      payload = Object.freeze({
        ...v,
        landscape,
        ...gestureNames === void 0 ? {} : { gestureNames: Object.freeze(gestureNames) }
      });
      break;
    }
    case "trackers": {
      const v = object2(p), info = sdk("TrackerStreamInfo", v.info), trackers = list(v.trackers, info.trackerCount).map(
        (x) => sdk("TrackerData", x)
      );
      unique(trackers, (x) => x.trackerId.id);
      payload = Object.freeze({
        ...v,
        info,
        trackers: Object.freeze(trackers)
      });
      break;
    }
    case "rawDevices": {
      const v = object2(p), info = sdk("RawDeviceDataInfo", v.info), devices = list(v.devices, info.rawDeviceDataCount).map(
        (x) => sdk("RawDeviceData", x)
      );
      unique(devices, (x) => x.id);
      payload = Object.freeze({ ...v, info, devices: Object.freeze(devices) });
      break;
    }
    case "skeletons":
    case "rawSkeletons": {
      const v = object2(p), info = sdk("SkeletonStreamInfo", v.info), raw = r.stream === "rawSkeletons";
      const skeletons = list(v.skeletons, info.skeletonsCount).map((x) => {
        const a = object2(x), rowInfo = raw ? sdk("RawSkeletonInfo", a.info) : sdk("SkeletonInfo", a.info);
        const nodes = list(a.nodes, rowInfo.nodesCount).map(
          (y) => sdk("SkeletonNode", y)
        );
        unique(nodes, (y) => y.id);
        const nodeInfo = a.nodeInfo === void 0 ? void 0 : list(a.nodeInfo).map((y) => sdk("NodeInfo", y));
        if (!raw && nodeInfo !== void 0) fail2();
        if (nodeInfo) unique(nodeInfo, (y) => y.nodeId);
        return Object.freeze({
          ...a,
          info: rowInfo,
          nodes: Object.freeze(nodes),
          ...nodeInfo === void 0 ? {} : { nodeInfo: Object.freeze(nodeInfo) }
        });
      });
      unique(skeletons, (x) => {
        const a = x.info;
        return raw ? a.gloveId : a.id;
      });
      payload = Object.freeze({
        ...v,
        info,
        skeletons: Object.freeze(skeletons)
      });
      break;
    }
    case "gestures": {
      const v = object2(p), info = sdk("GestureStreamInfo", v.info);
      const sets = list(v.sets, info.gestureProbabilitiesCount).map((x, i) => {
        const a = object2(x);
        if (integer(a.sourceIndex) !== i) fail2();
        const chunks = list(a.chunks).map(
          (y) => sdk("GestureProbabilities", y)
        );
        if (!chunks.length) fail2();
        const first = chunks[0];
        let count = 0;
        for (const chunk of chunks) {
          if (chunk.id !== first.id || chunk.isUserID !== first.isUserID || chunk.totalGestureCount !== first.totalGestureCount || !chunk.gestureCount && first.totalGestureCount !== 0)
            fail2();
          count += chunk.gestureCount;
          if (count > first.totalGestureCount) fail2();
        }
        if (count !== first.totalGestureCount || count === 0 && chunks.length !== 1)
          fail2();
        return Object.freeze({
          ...a,
          sourceIndex: i,
          chunks: Object.freeze(chunks)
        });
      });
      unique(sets, (x) => {
        const c = x.chunks[0];
        return `${c.isUserID}:${c.id}`;
      });
      payload = Object.freeze({ ...v, info, sets: Object.freeze(sets) });
      break;
    }
    default:
      fail2();
  }
  const data = Object.freeze({
    ...r,
    sequence,
    receivedMonotonicNs: r.receivedMonotonicNs,
    stream: r.stream,
    payload
  });
  return Object.freeze({
    data,
    raw: Object.freeze({
      value: snapshot.value,
      ...snapshot.text === void 0 ? {} : { text: snapshot.text },
      ...snapshot.bytes ? { bytes: snapshot.bytes } : {}
    }),
    logicalBytes: snapshot.logicalBytes
  });
}
function decodeManusNativeConnection(input, options = {}) {
  const r = object2(snapshotManusInput(input, options).value);
  if (r.compatible !== true) fail2();
  return Object.freeze({
    ...r,
    sdkVersion: strings(r.sdkVersion),
    coreVersion: strings(r.coreVersion),
    sessionId: integer(r.sessionId, 1),
    compatible: true,
    host: sdk("ManusHost", r.host)
  });
}
function decodeManusNativeClose(input, options = {}) {
  const r = object2(snapshotManusInput(input, options).value);
  for (const k of [
    "forced",
    "initialized",
    "callbacksDrained",
    "disconnectAttempted",
    "shutdownAttempted"
  ])
    if (typeof r[k] !== "boolean") fail2();
  for (const k of ["initializeCode", "disconnectCode", "shutdownCode"])
    if (r[k] !== void 0) integer(r[k], -2147483648, 2147483647);
  if (r.physicalConfirmation !== "not-reported") fail2();
  if (r.initialized && r.initializeCode !== 0) fail2();
  if (!r.initialized && (r.disconnectAttempted || r.shutdownAttempted)) fail2();
  if (!r.disconnectAttempted && r.disconnectCode !== void 0) fail2();
  if (!r.shutdownAttempted && r.shutdownCode !== void 0) fail2();
  if (!r.forced) {
    if (!r.callbacksDrained) fail2();
    if (r.initialized && (!r.shutdownAttempted || r.shutdownCode !== 0)) fail2();
    if (!r.initialized && r.initializeCode !== void 0) fail2();
    if (r.disconnectAttempted && r.disconnectCode !== 0 && r.disconnectCode !== 11)
      fail2();
  }
  const haptics = r.haptics === void 0 ? void 0 : projectManusHapticsStatus(r.haptics);
  if (haptics && !r.forced && (haptics.quarantined || haptics.active.length))
    fail2();
  return Object.freeze({
    ...r,
    ...haptics === void 0 ? {} : { haptics },
    ...r.lastDisconnect === void 0 ? {} : { lastDisconnect: sdk("ManusHost", r.lastDisconnect) }
  });
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/manus/device-input.ts
var ManusDeviceError = class extends Error {
  constructor(code) {
    super(`MANUS device: ${code}`);
    this.code = code;
    this.name = "ManusDeviceError";
  }
  code;
};
var error2 = (code) => {
  throw new ManusDeviceError(code);
};
var fields = (input, keys) => hapticsFields(input, keys, () => new ManusDeviceError("input"));
var number2 = (v, lo, hi) => typeof v === "number" && Number.isSafeInteger(v) && v >= lo && v <= hi ? v : error2("input");
async function bounded(fn, signal, ms) {
  assertHapticsSignal(signal, () => new ManusDeviceError("input"));
  if (signal?.aborted) return error2("aborted");
  const controller = new AbortController();
  const expires = performance.now() + ms;
  let abort = () => {
  }, timer;
  const stopped = new Promise((_, reject) => {
    abort = () => {
      controller.abort();
      reject(new ManusDeviceError("aborted"));
    };
    signal?.addEventListener("abort", abort, { once: true });
    timer = setTimeout(() => {
      controller.abort();
      reject(new ManusDeviceError("deadline"));
    }, ms);
    if (signal?.aborted) abort();
  });
  try {
    const result = await Promise.race([
      Promise.resolve().then(() => {
        if (performance.now() >= expires) {
          controller.abort();
          return error2("deadline");
        }
        if (controller.signal.aborted) return error2("aborted");
        return fn(controller.signal);
      }),
      stopped
    ]);
    if (performance.now() >= expires) {
      controller.abort();
      return error2("deadline");
    }
    return result;
  } finally {
    if (timer !== void 0) clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

// src/integrations/manus/commands.ts
var ManusHostCommandError = class extends Error {
  constructor(code) {
    super(`MANUS host command: ${code}`);
    this.code = code;
    this.name = "ManusHostCommandError";
  }
  code;
};
function hapticsSetup(input, sessionId) {
  const r = fields(
    snapshotManusInput(input, { maxBytes: 32768, maxValues: 1024, maxDepth: 5 }).value,
    ["sessionId", "maxHoldMs", "maxPower", "gloves"]
  );
  if (number2(r.sessionId, 1, 4294967295) !== sessionId) error2("identity");
  if (typeof r.maxPower !== "number" || !Number.isFinite(r.maxPower) || r.maxPower <= 0 || r.maxPower > 1 || Math.fround(r.maxPower) === 0)
    error2("format");
  if (!Array.isArray(r.gloves) || r.gloves.length < 1 || r.gloves.length > 32)
    error2("format");
  const gloves = r.gloves.map((x) => {
    const a = fields(x, [
      "id",
      "dongleID",
      "netDeviceID",
      "familyType",
      "side"
    ]);
    return Object.freeze({
      id: number2(a.id, 1, 4294967295),
      dongleID: number2(a.dongleID, 0, 4294967295),
      netDeviceID: number2(a.netDeviceID, 0, 4294967295),
      familyType: number2(a.familyType, -2147483648, 2147483647),
      side: number2(a.side, 1, 2)
    });
  });
  if (new Set(gloves.map((g) => g.id)).size !== gloves.length) error2("format");
  return Object.freeze({
    sessionId,
    maxHoldMs: number2(r.maxHoldMs, 1, 1e4),
    maxPower: Math.fround(r.maxPower),
    gloves: Object.freeze(gloves)
  });
}
var ManusControls = class {
  constructor(policy, host, selected, signal, close, limits, timeoutMs, closeTimeoutMs) {
    this.policy = policy;
    this.host = host;
    this.selected = selected;
    this.signal = signal;
    this.close = close;
    this.limits = limits;
    this.timeoutMs = timeoutMs;
    this.closeTimeoutMs = closeTimeoutMs;
    for (const g of selected) {
      const a = policy.gloves.find((a2) => a2.id === g.id);
      if (a && (a.familyType !== g.familyType || a.side !== g.side || a.dongleID !== g.dongleID || a.netDeviceID !== g.netDeviceID))
        error2("identity");
    }
  }
  policy;
  host;
  selected;
  signal;
  close;
  limits;
  timeoutMs;
  closeTimeoutMs;
  pending = /* @__PURE__ */ new Set();
  stopping = /* @__PURE__ */ new Map();
  epochs = /* @__PURE__ */ new Map();
  accepted = /* @__PURE__ */ new Map();
  stops = /* @__PURE__ */ new Map();
  statusBusy = false;
  quarantineRequired = false;
  get requiresQuarantine() {
    return this.quarantineRequired;
  }
  get lastStops() {
    return Object.freeze([...this.stops.values()]);
  }
  check(signal) {
    assertHapticsSignal(signal, () => new ManusDeviceError("input"));
    if (signal?.aborted) error2("aborted");
    if (this.signal.aborted) error2("closed");
  }
  glove(id) {
    const n = number2(id, 1, 4294967295), g = this.selected.find((g2) => g2.id === n);
    if (!g) error2("input");
    if (!g.isHaptics || !this.policy.gloves.some((a) => a.id === n))
      error2("unsupported");
    return n;
  }
  intent(id) {
    const previous = this.epochs.get(id) ?? 0n;
    if (previous === 18446744073709551615n) error2("capacity");
    const next = previous + 1n;
    this.epochs.set(id, next);
    return next;
  }
  async call(fn, signal, extra) {
    this.check(signal);
    this.check(extra);
    const combined = new AbortController(), abort = () => combined.abort(), expires = performance.now() + this.timeoutMs;
    signal?.addEventListener("abort", abort, { once: true });
    extra?.addEventListener("abort", abort, { once: true });
    this.signal.addEventListener("abort", abort, { once: true });
    if (signal?.aborted || extra?.aborted || this.signal.aborted) abort();
    try {
      return await bounded(
        (s) => fn(s, Math.max(1, Math.floor(expires - performance.now()))),
        combined.signal,
        this.timeoutMs
      );
    } finally {
      signal?.removeEventListener("abort", abort);
      extra?.removeEventListener("abort", abort);
      this.signal.removeEventListener("abort", abort);
    }
  }
  async failed(e) {
    await this.close();
    if (e instanceof ManusDeviceError) throw e;
    throw new ManusDeviceError(
      e instanceof ManusDataError ? "format" : "source"
    );
  }
  async output(input, signal) {
    this.check(signal);
    const r = fields(input, ["gloveId", "holdMs", "powers", "signal"]), id = this.glove(r.gloveId), holdMs = number2(r.holdMs, 1, this.policy.maxHoldMs), original = manusFingerPowers(r.powers);
    this.check(r.signal);
    if (original.some((p) => p > this.policy.maxPower)) error2("input");
    const powers = manusFingerPowers(original.map(Math.fround));
    if (!powers.some((p) => p > 0) || powers.some((p) => p > this.policy.maxPower))
      error2("input");
    if (this.pending.has(id) || this.stopping.has(id)) error2("busy");
    const intent = this.intent(id);
    this.pending.add(id);
    try {
      const receipt = decodeManusVibrationReceipt(
        await this.call(
          (s, timeoutMs) => this.host.output(Object.freeze({ gloveId: id, holdMs, powers }), {
            sessionId: this.policy.sessionId,
            intent,
            timeoutMs,
            signal: s
          }),
          signal,
          r.signal
        ),
        this.limits
      );
      const previous = this.accepted.get(id);
      if (receipt.gloveId !== id || receipt.powers.some((p, i) => !Object.is(p, powers[i])) || previous && receipt.cueId <= previous.cueId || receipt.replaced && receipt.replaced.cueId !== previous?.cueId)
        error2("identity");
      this.accepted.set(id, receipt);
      if (this.epochs.get(id) !== intent) {
        const stop2 = this.stopping.get(id);
        if (stop2) await stop2;
        error2("superseded");
      }
      return receipt;
    } catch (e) {
      if (e instanceof ManusHostCommandError && e.code === "busy" && this.epochs.get(id) === intent)
        throw new ManusDeviceError("busy");
      if ((e instanceof ManusHostCommandError || e instanceof ManusDeviceError) && e.code === "superseded" && this.epochs.get(id) !== intent && !this.signal.aborted) {
        const stop2 = this.stopping.get(id);
        if (stop2) await stop2;
        if (!this.signal.aborted) throw new ManusDeviceError("superseded");
      }
      return this.failed(e);
    } finally {
      this.pending.delete(id);
    }
  }
  async stop(input, signal) {
    this.check(signal);
    const r = fields(input, ["gloveId", "signal"]), id = this.glove(r.gloveId);
    this.check(r.signal);
    const old = this.stopping.get(id);
    if (old) return old;
    const intent = this.intent(id);
    const task = Promise.resolve().then(async () => {
      try {
        const result = decodeManusStopReceipt(
          await bounded(
            () => this.host.stop(id, { sessionId: this.policy.sessionId, intent }),
            void 0,
            this.closeTimeoutMs
          ),
          this.limits
        );
        if (result.gloveId !== id) error2("identity");
        this.stops.set(id, result);
        if (result.outcome === "unconfirmed") {
          this.quarantineRequired = true;
          await this.close();
        }
        return result;
      } catch (e) {
        return this.failed(e);
      } finally {
        this.stopping.delete(id);
      }
    });
    this.stopping.set(id, task);
    return task;
  }
  async status(input, signal) {
    const request = fields(input ?? {}, ["signal"]);
    this.check(request.signal);
    this.check(signal);
    if (this.statusBusy) error2("busy");
    this.statusBusy = true;
    try {
      const status = decodeManusHapticsStatus(
        await this.call(
          (s, timeoutMs) => this.host.status({
            sessionId: this.policy.sessionId,
            timeoutMs,
            signal: s
          }),
          signal,
          request.signal
        ),
        this.limits
      );
      if (!status.enabled || [...status.active, ...status.lastStops].some(
        (g) => !this.policy.gloves.some((a) => a.id === g.gloveId)
      ))
        error2("identity");
      if (status.quarantined || status.active.some((g) => g.uncertain)) {
        this.quarantineRequired = true;
        await this.close();
      }
      return status;
    } catch (e) {
      if (e instanceof ManusHostCommandError && e.code === "busy")
        throw new ManusDeviceError("busy");
      return this.failed(e);
    } finally {
      this.statusBusy = false;
    }
  }
};

// src/integrations/manus/device.ts
var usedHosts = /* @__PURE__ */ new WeakSet();
var gloveStreams = Object.freeze([
  "ergonomics",
  "rawDevices",
  "rawSkeletons",
  "gestures"
]);
var nativeStreams = Object.freeze([
  "connected",
  "disconnected",
  "log",
  "landscape",
  "ergonomics",
  "system",
  "trackers",
  "skeletons",
  "rawSkeletons",
  "rawDevices",
  "gestures"
]);
var isGloveStream = (s) => gloveStreams.includes(s);
function selection(input) {
  const r = fields(input, ["gloves"]), a = snapshotManusInput(r.gloves, {
    maxValues: 256,
    maxBytes: 16384,
    maxDepth: 4
  }).value;
  if (!Array.isArray(a) || !a.length || a.length > 32) return error2("input");
  const seen = /* @__PURE__ */ new Set();
  return Object.freeze(
    a.map((x) => {
      const g = fields(x, ["id", "familyType", "side"]), id = number2(g.id, 1, 4294967295), familyType = number2(g.familyType, -2147483648, 2147483647), side = number2(g.side, 1, 2);
      if (seen.has(id)) error2("input");
      seen.add(id);
      return Object.freeze({ id, familyType, side });
    })
  );
}
function sameVersion(a, b) {
  return a.major === b.major && a.minor === b.minor && a.patch === b.patch && a.label === b.label && a.sha === b.sha && a.tag === b.tag;
}
function sameGlove(a, b) {
  return a.id === b.id && a.familyType === b.familyType && a.side === b.side && a.dongleID === b.dongleID && a.netDeviceID === b.netDeviceID && a.classType === b.classType && a.isHaptics === b.isHaptics && a.pairedState === b.pairedState && sameVersion(a.hardwareVersion, b.hardwareVersion) && sameVersion(a.firmwareVersion, b.firmwareVersion) && a.firmwareTimestamp.time === b.firmwareTimestamp.time && !b.excluded;
}
function configure(options) {
  const o = fields(options, [
    "host",
    "expectedSdkVersion",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "maxSkippedRecords",
    "maxBytes",
    "maxValues",
    "maxDepth"
  ]);
  const host = options.host;
  if (!host || typeof host !== "object" || !host.api || typeof host.api !== "object")
    error2("input");
  assertHapticsSignal(host.signal, () => new ManusDeviceError("input"));
  for (const k of ["open", "read", "close"])
    if (typeof host[k] !== "function") error2("input");
  const haptics = host.haptics;
  if (haptics !== void 0) {
    if (!haptics || typeof haptics !== "object") error2("input");
    for (const k of ["output", "stop", "status"])
      if (typeof haptics[k] !== "function") error2("input");
  }
  if (typeof o.expectedSdkVersion !== "string" || !o.expectedSdkVersion || o.expectedSdkVersion.length > 256 || o.expectedSdkVersion.includes("\0"))
    error2("input");
  const limits = {
    maxBytes: o.maxBytes,
    maxValues: o.maxValues,
    maxDepth: o.maxDepth
  };
  snapshotManusInput(null, limits);
  return {
    host,
    haptics,
    expectedSdkVersion: o.expectedSdkVersion,
    requestTimeoutMs: number2(o.requestTimeoutMs ?? 3e4, 1, 3e5),
    closeTimeoutMs: number2(o.closeTimeoutMs ?? 5e3, 1, 3e4),
    maxSkippedRecords: number2(o.maxSkippedRecords ?? 256, 1, 65536),
    limits
  };
}
var Connection = class {
  constructor(config, selected) {
    this.config = config;
    this.selected = selected;
    config.host.signal?.addEventListener("abort", this.lost, { once: true });
  }
  config;
  selected;
  busy = false;
  ended = false;
  stopController = new AbortController();
  closing;
  lastSequence = 0;
  inspected = 0;
  skipped = 0;
  opened = false;
  initial;
  landscape;
  streams = [];
  nativeConnection;
  controls;
  hapticPolicy;
  lastCloseResult;
  lost = () => {
    void this.close();
  };
  get closed() {
    return this.ended;
  }
  get stats() {
    return Object.freeze({
      inspectedRecords: this.inspected,
      skippedRecords: this.skipped,
      lastSequence: this.lastSequence,
      closed: this.ended,
      reading: this.busy
    });
  }
  get profile() {
    if (this.ended || !this.nativeConnection || !this.initial || !this.landscape)
      return error2("closed");
    return Object.freeze({
      connection: this.nativeConnection,
      streams: this.streams,
      gloves: this.landscape.landscape.gloveDevices.gloves.filter(
        (g) => this.selected.some((s) => s.id === g.id)
      ),
      ...this.hapticPolicy ? { haptics: this.hapticPolicy } : {}
    });
  }
  get devices() {
    return Object.freeze(this.profile.gloves);
  }
  get sourceLandscape() {
    if (!this.landscape || this.ended) return error2("closed");
    return this.landscape;
  }
  close() {
    if (this.closing) return this.closing;
    this.ended = true;
    this.closing = Promise.resolve().then(async () => {
      let result;
      try {
        const native = decodeManusNativeClose(
          await bounded(
            () => this.config.host.close(),
            void 0,
            this.config.closeTimeoutMs
          ),
          this.config.limits
        );
        if (this.controls && (!native.haptics?.enabled || this.controls.requiresQuarantine && !native.haptics.quarantined))
          throw new ManusDataError("format");
        result = Object.freeze({ status: "reported", native });
      } catch (e) {
        result = Object.freeze({
          status: "unconfirmed",
          code: e instanceof ManusDeviceError && e.code === "deadline" ? "deadline" : e instanceof ManusDataError ? "format" : "source"
        });
      }
      this.lastCloseResult = result;
      return result;
    });
    this.stopController.abort();
    this.config.host.signal?.removeEventListener("abort", this.lost);
    return this.closing;
  }
  async operation(fn, signal) {
    assertHapticsSignal(signal, () => new ManusDeviceError("input"));
    if (signal?.aborted) return error2("aborted");
    if (this.ended) return error2("closed");
    if (this.busy) return error2("busy");
    this.busy = true;
    const combined = new AbortController(), stop2 = () => combined.abort();
    signal?.addEventListener("abort", stop2, { once: true });
    this.stopController.signal.addEventListener("abort", stop2, { once: true });
    if (signal?.aborted || this.stopController.signal.aborted) stop2();
    try {
      const result = await bounded(
        fn,
        combined.signal,
        this.config.requestTimeoutMs
      );
      if (result === null) await this.close();
      return result;
    } catch (e) {
      await this.close();
      if (e instanceof ManusDeviceError) throw e;
      if (e instanceof ManusDataError)
        throw new ManusDeviceError(e.code === "input" ? "format" : e.code);
      throw new ManusDeviceError("source");
    } finally {
      this.busy = false;
      signal?.removeEventListener("abort", stop2);
      this.stopController.signal.removeEventListener("abort", stop2);
    }
  }
  inspect(frame) {
    const r = frame.data;
    if (this.lastSequence && r.sequence !== this.lastSequence + 1)
      error2("identity");
    this.lastSequence = r.sequence;
    this.inspected++;
    if (r.stream === "disconnected") error2("closed");
    if (!["connected", "disconnected"].includes(r.stream) && !this.streams.includes(r.stream))
      error2("identity");
    if (r.stream === "connected") {
      const a = r.payload, b = this.nativeConnection.host;
      if (a.hostName !== b.hostName || a.ipAddress !== b.ipAddress)
        error2("identity");
    }
    if (r.stream === "landscape") {
      const gloves = r.payload.landscape.gloveDevices.gloves;
      const found = this.selected.map((s) => {
        const g = gloves.find((g2) => g2.id === s.id);
        if (!g || g.familyType !== s.familyType || g.side !== s.side || g.excluded)
          return error2("identity");
        return g;
      });
      if (this.initial && found.some((g, i) => !sameGlove(this.initial[i], g)))
        error2("identity");
      this.initial ??= Object.freeze(found);
      this.landscape = r.payload;
    }
  }
  async next(signal) {
    const input = await this.config.host.read(signal);
    if (signal.aborted) return error2("aborted");
    if (input === null) return null;
    const frame = decodeManusNativeRecord(input, this.config.limits);
    this.inspect(frame);
    return frame;
  }
  async start(signal) {
    return this.operation(async (s) => {
      if (this.opened) error2("busy");
      this.opened = true;
      const input = await this.config.host.open(s);
      if (s.aborted) error2("aborted");
      const opened = fields(input, ["connection", "streams", "haptics"]);
      this.nativeConnection = decodeManusNativeConnection(
        opened.connection,
        this.config.limits
      );
      if (this.nativeConnection.sdkVersion !== this.config.expectedSdkVersion)
        error2("version");
      if (opened.haptics !== void 0 !== (this.config.haptics !== void 0))
        error2("format");
      if (opened.haptics !== void 0)
        this.hapticPolicy = hapticsSetup(
          opened.haptics,
          this.nativeConnection.sessionId
        );
      const values = snapshotManusInput(opened.streams, {
        maxValues: 32,
        maxBytes: 4096,
        maxDepth: 2
      }).value;
      if (!Array.isArray(values) || !values.includes("landscape") || !values.some((v) => isGloveStream(v)) || new Set(values).size !== values.length || values.some((v) => !nativeStreams.includes(v)))
        error2("format");
      this.streams = Object.freeze(values);
      for (let i = 0; i < this.config.maxSkippedRecords; i++) {
        const frame = await this.next(s);
        if (!frame) error2("closed");
        if (this.landscape) {
          if (this.config.haptics && this.hapticPolicy)
            this.controls = new ManusControls(
              this.hapticPolicy,
              this.config.haptics,
              this.initial,
              this.stopController.signal,
              () => this.close(),
              this.config.limits,
              this.config.requestTimeoutMs,
              this.config.closeTimeoutMs
            );
          return;
        }
        this.skipped++;
      }
      return error2("capacity");
    }, signal);
  }
  /** Full unfiltered owned source record,including user gestures,retargeted skeletons,trackers and logs. */
  control() {
    if (this.ended) error2("closed");
    if (!this.controls) error2("unsupported");
    return this.controls;
  }
  output(request, signal) {
    return this.control().output(request, signal);
  }
  stop(request, signal) {
    return this.control().stop(request, signal);
  }
  outputStatus(request, signal) {
    return this.control().status(request, signal);
  }
  get lastStopResults() {
    return this.controls?.lastStops ?? Object.freeze([]);
  }
  readNative(signal) {
    return this.operation((s) => this.next(s), signal);
  }
  async read(request = {}, signal) {
    const r = fields(request, ["stream", "gloveId"]);
    if (r.stream !== void 0 && (!isGloveStream(r.stream) || !this.streams.includes(r.stream)))
      error2("unsupported");
    if (r.gloveId !== void 0 && (!this.selected.some((g) => g.id === r.gloveId) || !Number.isSafeInteger(r.gloveId)))
      error2("input");
    return this.operation(async (s) => {
      for (let i = 0; i < this.config.maxSkippedRecords; i++) {
        const f = await this.next(s);
        if (!f) return null;
        const frame = f.data;
        if (!isGloveStream(frame.stream) || r.stream !== void 0 && frame.stream !== r.stream) {
          this.skipped++;
          continue;
        }
        const ids = this.selected.filter((g) => r.gloveId === void 0 || g.id === r.gloveId).map((g) => g.id);
        const samples = [];
        switch (frame.stream) {
          case "ergonomics":
            for (const data2 of frame.payload.data)
              if (!data2.isUserID && ids.includes(data2.id))
                samples.push({
                  id: data2.id,
                  sample: Object.freeze({
                    publishTime: frame.payload.publishTime,
                    data: data2
                  })
                });
            break;
          case "rawDevices":
            for (const device of frame.payload.devices)
              if (ids.includes(device.id))
                samples.push({
                  id: device.id,
                  sample: Object.freeze({ info: frame.payload.info, device })
                });
            break;
          case "rawSkeletons":
            for (const skeleton of frame.payload.skeletons)
              if (ids.includes(skeleton.info.gloveId))
                samples.push({
                  id: skeleton.info.gloveId,
                  sample: Object.freeze({ info: frame.payload.info, skeleton })
                });
            break;
          case "gestures":
            for (const set of frame.payload.sets) {
              const c = set.chunks[0];
              if (!c.isUserID && ids.includes(c.id))
                samples.push({
                  id: c.id,
                  sample: Object.freeze({ info: frame.payload.info, set })
                });
            }
            break;
        }
        if (!samples.length) {
          this.skipped++;
          continue;
        }
        const data = Object.freeze({
          stream: frame.stream,
          sequence: frame.sequence,
          receivedMonotonicNs: frame.receivedMonotonicNs,
          gloves: Object.freeze(samples.map((v) => Object.freeze(v)))
        });
        return healthReading(data, f.raw);
      }
      return error2("capacity");
    }, signal);
  }
};
function manusDevice(options) {
  const config = configure(options);
  let active, starting = false, last;
  const current = () => {
    if (!active || active.closed) return error2("closed");
    return active;
  };
  return Object.freeze({
    id: "manus",
    transport: "manus-native",
    api: Object.freeze({
      native: config.host.api,
      connection: () => current().profile.connection,
      readNative: async (signal) => current().readNative(signal),
      /** Bounded counters only;selection skips are intentional,not native queue losses. */
      stats: () => last?.stats ?? Object.freeze({
        inspectedRecords: 0,
        skippedRecords: 0,
        lastSequence: 0,
        closed: false,
        reading: false
      }),
      get lastCloseResult() {
        return last?.lastCloseResult;
      },
      /** Last observed stop per selected glove;bounded source receipts,not a live actuator state. */
      get lastStopResults() {
        return last?.lastStopResults ?? Object.freeze([]);
      }
    }),
    async setup(request, c) {
      const selected = selection(request);
      if (c.signal.aborted) error2("aborted");
      if (config.host.signal?.aborted) error2("closed");
      if (starting || active && !active.closed || usedHosts.has(config.host))
        error2("busy");
      starting = true;
      usedHosts.add(config.host);
      active = last = new Connection(config, selected);
      try {
        await active.start(c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c) {
      await c.session.close();
      if (active === c.session) active = void 0;
    },
    /** Last checked SDK connection/configuration and selected native glove profiles. Cached landscape;no polling or live capability inference. */
    async getProfile(r, c) {
      fields(r ?? {}, []);
      if (c.signal.aborted) error2("aborted");
      return healthReading(c.session.profile, c.session.sourceLandscape);
    },
    /** Selected gloves from the latest consumed landscape;raw retains the endpoint-wide native landscape. */
    async getDevices(r, c) {
      fields(r ?? {}, []);
      if (c.signal.aborted) error2("aborted");
      return healthReading(c.session.devices, c.session.sourceLandscape);
    },
    /** Next matching source callback for selected gloves. Native40 ergonomics,raw transforms/raw skeletons/gesture chunks stay distinct.
     * No interpolation,coordinate conversion,synthetic IMU/PPG signals or user-to-glove attribution is performed.
     */
    async getActivity(r, c) {
      const frame = await c.session.read(r, c.signal);
      if (!frame) return error2("closed");
      return frame;
    },
    streams: Object.freeze({
      /** Source-paced,one shared reader,no prefetch or polling timer. Breaking leaves acquisition open;disconnect explicitly.
       * For awaited callbacks,use consumeHealthStream from health-codec/api.
       */
      async *activity(r, c) {
        for (; ; ) {
          const frame = await c.session.read(r, c.signal);
          if (!frame) return;
          yield frame;
        }
      }
    }),
    reservedCommands: Object.freeze(["stop"]),
    commands: Object.freeze({
      /** Dispatch finite five-finger vibration for one selected,host-authorized glove. Native worker owns hold/zero;receipt is not physical confirmation. */
      async output(request, c) {
        return c.session.output(request, c.signal);
      },
      /** Reserved native stop with ordered intent;continues after caller cancellation once dispatched. Unconfirmed stops end the context and retain their receipt. */
      async stop(request, c) {
        return c.session.stop(request, c.signal);
      },
      /** Full native haptic status for this host policy. Source quarantine closes the context;status remains returned as data. */
      async outputStatus(request, c) {
        return c.session.outputStatus(request, c.signal);
      }
    })
  });
}
export {
  ManusDataError,
  ManusDeviceError,
  ManusHostCommandError,
  decodeManusHapticsStatus,
  decodeManusNativeClose,
  decodeManusNativeConnection,
  decodeManusNativeRecord,
  decodeManusStopReceipt,
  decodeManusStruct,
  decodeManusVibrationReceipt,
  manusDevice,
  manusEnums,
  manusFingerPowers,
  manusLimits,
  manusSdkVersion
};
