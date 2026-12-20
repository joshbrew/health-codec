/** MANUS SDK3.2.1 functional field/enum contracts;independent JS representation.
 * Vendor headers,comments,implementation and binaries are not redistributed. See source.json. */
export interface ManusField { readonly name:string;readonly type:string;readonly capacity?:number;readonly count?:string; }
export const manusStructSchema:Readonly<Record<string,readonly ManusField[]>> = Object.freeze({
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
]),
});
