/** MANUS SDK3.2.1 functional field/enum contracts;independent JS representation.
 * Vendor headers,comments,implementation and binaries are not redistributed. See source.json. */
import type { manusEnums } from './constants.js';
/** Native names scoped to avoid global SDK type collisions. All records permit retained extension fields. */
export declare namespace ManusSdk {
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type SDKReturnCode = (typeof manusEnums.SDKReturnCode)[keyof typeof manusEnums.SDKReturnCode] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type LogSeverity = (typeof manusEnums.LogSeverity)[keyof typeof manusEnums.LogSeverity] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type SessionType = (typeof manusEnums.SessionType)[keyof typeof manusEnums.SessionType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type TrackerType = (typeof manusEnums.TrackerType)[keyof typeof manusEnums.TrackerType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type TrackingQuality = (typeof manusEnums.TrackingQuality)[keyof typeof manusEnums.TrackingQuality] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type TrackerSystemType = (typeof manusEnums.TrackerSystemType)[keyof typeof manusEnums.TrackerSystemType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type TrackerSystemSettingType = (typeof manusEnums.TrackerSystemSettingType)[keyof typeof manusEnums.TrackerSystemSettingType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type TrackedPoint = (typeof manusEnums.TrackedPoint)[keyof typeof manusEnums.TrackedPoint] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type DevicePairedState = (typeof manusEnums.DevicePairedState)[keyof typeof manusEnums.DevicePairedState] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type DeviceClassType = (typeof manusEnums.DeviceClassType)[keyof typeof manusEnums.DeviceClassType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type DeviceFamilyType = (typeof manusEnums.DeviceFamilyType)[keyof typeof manusEnums.DeviceFamilyType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type ProfileType = (typeof manusEnums.ProfileType)[keyof typeof manusEnums.ProfileType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type GloveProfileType = (typeof manusEnums.GloveProfileType)[keyof typeof manusEnums.GloveProfileType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type MeasurementType = (typeof manusEnums.MeasurementType)[keyof typeof manusEnums.MeasurementType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type TrackerOffsetType = (typeof manusEnums.TrackerOffsetType)[keyof typeof manusEnums.TrackerOffsetType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type ExtraTrackerOffsetType = (typeof manusEnums.ExtraTrackerOffsetType)[keyof typeof manusEnums.ExtraTrackerOffsetType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type MeasurementUnit = (typeof manusEnums.MeasurementUnit)[keyof typeof manusEnums.MeasurementUnit] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type MeasurementCategory = (typeof manusEnums.MeasurementCategory)[keyof typeof manusEnums.MeasurementCategory] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type UpdateStatusEnum = (typeof manusEnums.UpdateStatusEnum)[keyof typeof manusEnums.UpdateStatusEnum] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type SkeletonType = (typeof manusEnums.SkeletonType)[keyof typeof manusEnums.SkeletonType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type SkeletonTargetType = (typeof manusEnums.SkeletonTargetType)[keyof typeof manusEnums.SkeletonTargetType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type NodeType = (typeof manusEnums.NodeType)[keyof typeof manusEnums.NodeType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type NodeSettingsFlag = (typeof manusEnums.NodeSettingsFlag)[keyof typeof manusEnums.NodeSettingsFlag] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type ChainType = (typeof manusEnums.ChainType)[keyof typeof manusEnums.ChainType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type CollisionType = (typeof manusEnums.CollisionType)[keyof typeof manusEnums.CollisionType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type ColliderType = (typeof manusEnums.ColliderType)[keyof typeof manusEnums.ColliderType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type Side = (typeof manusEnums.Side)[keyof typeof manusEnums.Side] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type HandMotion = (typeof manusEnums.HandMotion)[keyof typeof manusEnums.HandMotion] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type AxisDirection = (typeof manusEnums.AxisDirection)[keyof typeof manusEnums.AxisDirection] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type AxisView = (typeof manusEnums.AxisView)[keyof typeof manusEnums.AxisView] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type AxisPolarity = (typeof manusEnums.AxisPolarity)[keyof typeof manusEnums.AxisPolarity] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type SystemMessageType = (typeof manusEnums.SystemMessageType)[keyof typeof manusEnums.SystemMessageType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type ErgonomicsDataType = (typeof manusEnums.ErgonomicsDataType)[keyof typeof manusEnums.ErgonomicsDataType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type LicenseType = (typeof manusEnums.LicenseType)[keyof typeof manusEnums.LicenseType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type LicenseTermType = (typeof manusEnums.LicenseTermType)[keyof typeof manusEnums.LicenseTermType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type LicenseStatus = (typeof manusEnums.LicenseStatus)[keyof typeof manusEnums.LicenseStatus] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type NetSeatState = (typeof manusEnums.NetSeatState)[keyof typeof manusEnums.NetSeatState] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type TimecodeFPS = (typeof manusEnums.TimecodeFPS)[keyof typeof manusEnums.TimecodeFPS] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type FingerJointType = (typeof manusEnums.FingerJointType)[keyof typeof manusEnums.FingerJointType] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type SetGloveCalibrationReturnCode = (typeof manusEnums.SetGloveCalibrationReturnCode)[keyof typeof manusEnums.SetGloveCalibrationReturnCode] | (number & {});
    /** SDK numeric enum;unknown int32 values and bit combinations remain representable. */
    type MessageType = (typeof manusEnums.MessageType)[keyof typeof manusEnums.MessageType] | (number & {});
    /** ManusVec3 named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ManusVec3 {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly x: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly y: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly z: number;
    }
    /** ManusVec2 named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ManusVec2 {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly x: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly y: number;
    }
    /** ManusQuaternion named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ManusQuaternion {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly w: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly x: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly y: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly z: number;
    }
    /** ManusTransform named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ManusTransform {
        readonly [extension: string]: unknown;
        readonly position: ManusVec3;
        readonly rotation: ManusQuaternion;
        readonly scale: ManusVec3;
    }
    /** Color named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Color {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly r: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly g: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly b: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly a: number;
    }
    /** ManusTimestampInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ManusTimestampInfo {
        readonly [extension: string]: unknown;
        /** Frames in timecode mode,milliseconds otherwise;do not assume a common clock. */
        readonly fraction: number;
        readonly second: number;
        readonly minute: number;
        readonly hour: number;
        readonly day: number;
        readonly month: number;
        readonly year: number;
        readonly timecode: boolean;
    }
    /** ManusTimestamp named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ManusTimestamp {
        readonly [extension: string]: unknown;
        /** Native uint64;bigint,not a JS Date or assumed Unix time. */
        readonly time: bigint;
    }
    /** IMUCalibrationInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface IMUCalibrationInfo {
        readonly [extension: string]: unknown;
        readonly mag: number;
        readonly acc: number;
        readonly gyr: number;
        readonly sys: number;
    }
    /** Version named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Version {
        readonly [extension: string]: unknown;
        readonly major: number;
        readonly minor: number;
        readonly patch: number;
        /** Decoded NUL-terminated UTF-8;native capacity16 bytes. */
        readonly label: string;
        /** Decoded NUL-terminated UTF-8;native capacity16 bytes. */
        readonly sha: string;
        /** Decoded NUL-terminated UTF-8;native capacity16 bytes. */
        readonly tag: string;
    }
    /** FirmwareVersion named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface FirmwareVersion {
        readonly [extension: string]: unknown;
        readonly version: number;
        readonly timestamp: ManusTimestamp;
    }
    /** ManusVersion named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ManusVersion {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity16 bytes. */
        readonly versionInfo: string;
    }
    /** ManusHost named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ManusHost {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly hostName: string;
        /** Decoded NUL-terminated UTF-8;native capacity40 bytes. */
        readonly ipAddress: string;
        readonly manusCoreVersion: Version;
    }
    /** Message named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Message {
        readonly [extension: string]: unknown;
        readonly type: MessageType;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly message: string;
    }
    /** Response named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Response {
        readonly [extension: string]: unknown;
        readonly result: boolean;
        readonly message: Message;
    }
    /** TrackerId named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerId {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly id: string;
    }
    /** TrackerData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerData {
        readonly [extension: string]: unknown;
        readonly lastUpdateTime: ManusTimestamp;
        readonly trackerId: TrackerId;
        readonly userId: number;
        readonly isHmd: boolean;
        readonly trackerType: TrackerType;
        readonly rotation: ManusQuaternion;
        readonly position: ManusVec3;
        readonly quality: TrackingQuality;
        readonly trackedPoint: TrackedPoint;
    }
    /** TrackerStreamInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerStreamInfo {
        readonly [extension: string]: unknown;
        readonly publishTime: ManusTimestamp;
        readonly trackerCount: number;
    }
    /** TrackingSystemInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackingSystemInfo {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly name: string;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly description: string;
    }
    /** TrackerSystemSettingBool named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerSystemSettingBool {
        readonly [extension: string]: unknown;
        readonly value: boolean;
    }
    /** TrackerSystemSettingFile named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerSystemSettingFile {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly value: string;
        /** Decoded NUL-terminated UTF-8;native capacity16 bytes. */
        readonly extension: string;
    }
    /** TrackerSystemSettingInt named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerSystemSettingInt {
        readonly [extension: string]: unknown;
        readonly value: number;
        readonly min: number;
        readonly max: number;
    }
    /** TrackerSystemSettingIp named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerSystemSettingIp {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity40 bytes. */
        readonly value: string;
    }
    /** TrackerSystemSetting named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerSystemSetting {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly id: string;
        readonly settingInt: TrackerSystemSettingInt;
        readonly settingFile: TrackerSystemSettingFile;
        readonly settingBool: TrackerSystemSettingBool;
        readonly settingIp: TrackerSystemSettingIp;
        readonly settingtype: TrackerSystemSettingType;
    }
    /** TrackerSystem named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerSystem {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly id: string;
        readonly active: boolean;
        /** Active prefix per currentSettingsCount;native capacity4. */
        readonly trackerSystemSettings: readonly TrackerSystemSetting[];
        readonly currentSettingsCount: number;
    }
    /** GestureProbability named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface GestureProbability {
        readonly [extension: string]: unknown;
        readonly id: number;
        /** Native float;no unit conversion,normalization or synthetic default. Native probability field;no inferred percent-to-fraction rescaling. */
        readonly percent: number;
    }
    /** GestureProbabilities named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface GestureProbabilities {
        readonly [extension: string]: unknown;
        readonly id: number;
        readonly isUserID: boolean;
        readonly totalGestureCount: number;
        /** Active prefix per gestureCount;native capacity64. */
        readonly gestureData: readonly GestureProbability[];
        readonly gestureCount: number;
    }
    /** GestureStreamInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface GestureStreamInfo {
        readonly [extension: string]: unknown;
        readonly publishTime: ManusTimestamp;
        readonly gestureProbabilitiesCount: number;
    }
    /** SkeletonNode named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonNode {
        readonly [extension: string]: unknown;
        readonly id: number;
        /** Local/global interpretation comes from the explicitly initialized coordinate system. */
        readonly transform: ManusTransform;
    }
    /** SkeletonInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonInfo {
        readonly [extension: string]: unknown;
        readonly id: number;
        readonly nodesCount: number;
        readonly publishTime: ManusTimestamp;
    }
    /** RawSkeletonInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface RawSkeletonInfo {
        readonly [extension: string]: unknown;
        readonly gloveId: number;
        readonly nodesCount: number;
        readonly publishTime: ManusTimestamp;
    }
    /** SkeletonStreamInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonStreamInfo {
        readonly [extension: string]: unknown;
        readonly publishTime: ManusTimestamp;
        readonly skeletonsCount: number;
    }
    /** RawDeviceData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface RawDeviceData {
        readonly [extension: string]: unknown;
        readonly id: number;
        readonly sensorCount: number;
        /** Active prefix per sensorCount;native capacity5. */
        readonly sensorData: readonly ManusTransform[];
        readonly rotation: ManusQuaternion;
    }
    /** RawDeviceDataInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface RawDeviceDataInfo {
        readonly [extension: string]: unknown;
        readonly publishTime: ManusTimestamp;
        readonly rawDeviceDataCount: number;
    }
    /** ErgonomicsData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ErgonomicsData {
        readonly [extension: string]: unknown;
        readonly id: number;
        readonly isUserID: boolean;
        /** Native float;no unit conversion,normalization or synthetic default. Exactly40 native elements;ordering retained. */
        readonly data: readonly number[];
    }
    /** ErgonomicsStream named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ErgonomicsStream {
        readonly [extension: string]: unknown;
        readonly publishTime: ManusTimestamp;
        /** Active prefix per dataCount;native capacity32. */
        readonly data: readonly ErgonomicsData[];
        readonly dataCount: number;
    }
    /** DongleLandscapeData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface DongleLandscapeData {
        readonly [extension: string]: unknown;
        readonly id: number;
        readonly classType: DeviceClassType;
        readonly familyType: DeviceFamilyType;
        readonly isHaptics: boolean;
        readonly hardwareVersion: Version;
        readonly firmwareVersion: Version;
        readonly firmwareTimestamp: ManusTimestamp;
        readonly chargingState: number;
        readonly channel: number;
        readonly updateStatus: UpdateStatusEnum;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly licenseType: string;
        readonly lastSeen: ManusTimestamp;
        readonly leftGloveID: number;
        readonly rightGloveID: number;
        readonly licenseLevel: LicenseType;
        readonly licenseExpiration: ManusTimestamp;
        readonly licenseMaxNumberOfGlovePairs: number;
        readonly netDeviceID: number;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly licenseName: string;
        readonly licenseTermType: LicenseTermType;
        readonly licenseStatus: LicenseStatus;
    }
    /** GloveLandscapeData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface GloveLandscapeData {
        readonly [extension: string]: unknown;
        readonly id: number;
        readonly classType: DeviceClassType;
        readonly familyType: DeviceFamilyType;
        readonly side: Side;
        readonly isHaptics: boolean;
        readonly pairedState: DevicePairedState;
        readonly dongleID: number;
        readonly hardwareVersion: Version;
        readonly firmwareVersion: Version;
        readonly firmwareTimestamp: ManusTimestamp;
        readonly updateStatus: UpdateStatusEnum;
        readonly batteryPercentage: number;
        readonly transmissionStrength: number;
        /** Exactly6 native elements;ordering retained. */
        readonly iMUCalibrationInfo: readonly IMUCalibrationInfo[];
        readonly lastSeen: ManusTimestamp;
        readonly excluded: boolean;
        readonly netDeviceID: number;
    }
    /** Measurement named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Measurement {
        readonly [extension: string]: unknown;
        readonly entryType: MeasurementType;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly value: number;
        readonly unit: MeasurementUnit;
        readonly category: MeasurementCategory;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly displayName: string;
    }
    /** TrackerOffset named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerOffset {
        readonly [extension: string]: unknown;
        readonly entryType: TrackerOffsetType;
        readonly translation: ManusVec3;
        readonly rotation: ManusQuaternion;
    }
    /** ExtraTrackerOffset named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ExtraTrackerOffset {
        readonly [extension: string]: unknown;
        readonly entryType: ExtraTrackerOffsetType;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly value: number;
    }
    /** TrackerLandscapeData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerLandscapeData {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly id: string;
        readonly type: TrackerType;
        readonly systemType: TrackerSystemType;
        readonly user: number;
        readonly isHMD: boolean;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly manufacturer: string;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly productName: string;
        readonly trackedPoint: TrackedPoint;
    }
    /** UserProfileLandscapeData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface UserProfileLandscapeData {
        readonly [extension: string]: unknown;
        readonly profileType: ProfileType;
        /** Exactly20 native elements;ordering retained. */
        readonly measurements: readonly Measurement[];
        /** Exactly16 native elements;ordering retained. */
        readonly trackerOffsets: readonly TrackerOffset[];
        /** Exactly4 native elements;ordering retained. */
        readonly extraTrackerOffsets: readonly ExtraTrackerOffset[];
        readonly leftGloveCalibrationTimestamp: ManusTimestamp;
        readonly rightGloveCalibrationTimestamp: ManusTimestamp;
    }
    /** UserLandscapeData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface UserLandscapeData {
        readonly [extension: string]: unknown;
        readonly id: number;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly name: string;
        readonly dongleID: number;
        readonly leftGloveID: number;
        readonly rightGloveID: number;
        readonly profile: UserProfileLandscapeData;
        readonly userIndex: number;
    }
    /** SkeletonLandscapeData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonLandscapeData {
        readonly [extension: string]: unknown;
        readonly id: number;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly session: string;
        readonly userId: number;
        readonly type: SkeletonType;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly rootBoneName: string;
        readonly scaled: boolean;
    }
    /** DeviceLandscape named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface DeviceLandscape {
        readonly [extension: string]: unknown;
        /** Active prefix per dongleCount;native capacity16. */
        readonly dongles: readonly DongleLandscapeData[];
        readonly dongleCount: number;
        /** Active prefix per gloveCount;native capacity32. */
        readonly gloves: readonly GloveLandscapeData[];
        readonly gloveCount: number;
    }
    /** UserLandscape named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface UserLandscape {
        readonly [extension: string]: unknown;
        /** Active prefix per userCount;native capacity16. */
        readonly users: readonly UserLandscapeData[];
        readonly userCount: number;
    }
    /** SkeletonLandscape named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonLandscape {
        readonly [extension: string]: unknown;
        /** Active prefix per skeletonCount;native capacity32. */
        readonly skeletons: readonly SkeletonLandscapeData[];
        readonly skeletonCount: number;
    }
    /** TrackerLandscape named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerLandscape {
        readonly [extension: string]: unknown;
        /** Active prefix per trackerCount;native capacity128. */
        readonly trackers: readonly TrackerLandscapeData[];
        readonly trackerCount: number;
    }
    /** LicenseInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface LicenseInfo {
        readonly [extension: string]: unknown;
        readonly maxGlovePairs: number;
        readonly recording: boolean;
        readonly exporting: boolean;
        readonly advancedExporting: boolean;
        readonly unitySession: boolean;
        readonly unrealSession: boolean;
        readonly openXRSession: boolean;
        readonly sdk: boolean;
        readonly raw: boolean;
        readonly mobuSession: boolean;
        readonly xsensSession: boolean;
        readonly optitrackSession: boolean;
        readonly qualisysSession: boolean;
        readonly viconSession: boolean;
        readonly nokovSession: boolean;
        readonly icidoSession: boolean;
        readonly siemensSession: boolean;
        readonly vredSession: boolean;
        readonly integrated: boolean;
        readonly cortexSession: boolean;
        readonly fzMotionSession: boolean;
        readonly worldVizSession: boolean;
        readonly noraxonSession: boolean;
        readonly noitomSession: boolean;
        readonly abletonSession: boolean;
        readonly linuxTarget: boolean;
        readonly netSeats: number;
    }
    /** SettingsLandscape named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SettingsLandscape {
        readonly [extension: string]: unknown;
        readonly manusCoreVersion: Version;
        readonly license: LicenseInfo;
        readonly playbackMode: boolean;
        readonly ignoreSessionTimeOuts: boolean;
        readonly firmwareOne: FirmwareVersion;
        readonly firmwareTwo: FirmwareVersion;
        readonly recordingMode: boolean;
        readonly isNetDevice: boolean;
        readonly isConnectedAsNetDevice: boolean;
    }
    /** TimecodeInterface named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TimecodeInterface {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly name: string;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly api: string;
        readonly index: number;
    }
    /** TimeLandscape named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TimeLandscape {
        readonly [extension: string]: unknown;
        /** Active prefix per interfaceCount;native capacity32. */
        readonly interfaces: readonly TimecodeInterface[];
        readonly interfaceCount: number;
        readonly currentInterface: TimecodeInterface;
        readonly fps: TimecodeFPS;
        readonly fakeTimecode: boolean;
        readonly useSyncPulse: boolean;
        readonly deviceKeepAlive: boolean;
        readonly syncStatus: boolean;
        readonly timecodeStatus: boolean;
        readonly ltcChannel: number;
    }
    /** GestureLandscapeData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface GestureLandscapeData {
        readonly [extension: string]: unknown;
        readonly id: number;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly name: string;
    }
    /** NetDeviceLandscapeData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NetDeviceLandscapeData {
        readonly [extension: string]: unknown;
        readonly netDeviceID: number;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly hostname: string;
        /** Decoded NUL-terminated UTF-8;native capacity40 bytes. */
        readonly ip: string;
        readonly netSeatState: NetSeatState;
        readonly netSeatsTotal: number;
        readonly netSeatsUsed: number;
    }
    /** NetDevicesLandscape named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NetDevicesLandscape {
        readonly [extension: string]: unknown;
        readonly numberOfNetDevices: number;
        /** Active prefix per numberOfNetDevices;native capacity16. */
        readonly netDevices: readonly NetDeviceLandscapeData[];
    }
    /** Landscape named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Landscape {
        readonly [extension: string]: unknown;
        readonly gloveDevices: DeviceLandscape;
        readonly users: UserLandscape;
        readonly skeletons: SkeletonLandscape;
        readonly trackers: TrackerLandscape;
        readonly settings: SettingsLandscape;
        readonly netDevices: NetDevicesLandscape;
        readonly time: TimeLandscape;
        readonly gestureCount: number;
    }
    /** NodeSettingsIK named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NodeSettingsIK {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly ikAim: number;
    }
    /** NodeSettingsFoot named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NodeSettingsFoot {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly heightFromGround: number;
    }
    /** NodeSettingsRotationOffset named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NodeSettingsRotationOffset {
        readonly [extension: string]: unknown;
        readonly value: ManusQuaternion;
    }
    /** NodeSettingsLeaf named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NodeSettingsLeaf {
        readonly [extension: string]: unknown;
        readonly direction: ManusVec3;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly length: number;
    }
    /** NodeSettings named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NodeSettings {
        readonly [extension: string]: unknown;
        readonly usedSettings: NodeSettingsFlag;
        readonly ik: NodeSettingsIK;
        readonly foot: NodeSettingsFoot;
        readonly rotationOffset: NodeSettingsRotationOffset;
        readonly leaf: NodeSettingsLeaf;
    }
    /** NodeSetup named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NodeSetup {
        readonly [extension: string]: unknown;
        readonly id: number;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly name: string;
        readonly type: NodeType;
        readonly transform: ManusTransform;
        readonly parentID: number;
        readonly settings: NodeSettings;
    }
    /** ChainSettingsPelvis named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsPelvis {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly hipHeight: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly hipBendOffset: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly thicknessMultiplier: number;
    }
    /** ChainSettingsLeg named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsLeg {
        readonly [extension: string]: unknown;
        readonly reverseKneeDirection: boolean;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly kneeRotationOffset: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly footForwardOffset: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly footSideOffset: number;
    }
    /** ChainSettingsSpine named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsSpine {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly spineBendOffset: number;
    }
    /** ChainSettingsNeck named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsNeck {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly neckBendOffset: number;
    }
    /** ChainSettingsHead named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsHead {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly headPitchOffset: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly headYawOffset: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly headTiltOffset: number;
        readonly useLeafAtEnd: boolean;
    }
    /** ChainSettingsArm named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsArm {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly armLengthMultiplier: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly elbowRotationOffset: number;
        readonly armRotationOffset: ManusVec3;
        readonly positionMultiplier: ManusVec3;
        readonly positionOffset: ManusVec3;
    }
    /** ChainSettingsShoulder named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsShoulder {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly forwardOffset: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly shrugOffset: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly forwardMultiplier: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly shrugMultiplier: number;
    }
    /** ChainSettingsFinger named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsFinger {
        readonly [extension: string]: unknown;
        readonly useLeafAtEnd: boolean;
        readonly metacarpalBoneId: number;
        readonly handChainId: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly fingerWidth: number;
    }
    /** ChainSettingsHand named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsHand {
        readonly [extension: string]: unknown;
        /** Active prefix per fingerChainIdsUsed;native capacity10. */
        readonly fingerChainIds: readonly number[];
        readonly fingerChainIdsUsed: number;
        readonly handMotion: HandMotion;
    }
    /** ChainSettingsFoot named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsFoot {
        readonly [extension: string]: unknown;
        /** Active prefix per toeChainIdsUsed;native capacity10. */
        readonly toeChainIds: readonly number[];
        readonly toeChainIdsUsed: number;
    }
    /** ChainSettingsToe named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettingsToe {
        readonly [extension: string]: unknown;
        readonly footChainId: number;
        readonly useLeafAtEnd: boolean;
    }
    /** ChainSettings named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSettings {
        readonly [extension: string]: unknown;
        readonly usedSettings: ChainType;
        readonly pelvis: ChainSettingsPelvis;
        readonly leg: ChainSettingsLeg;
        readonly spine: ChainSettingsSpine;
        readonly neck: ChainSettingsNeck;
        readonly head: ChainSettingsHead;
        readonly arm: ChainSettingsArm;
        readonly shoulder: ChainSettingsShoulder;
        readonly finger: ChainSettingsFinger;
        readonly hand: ChainSettingsHand;
        readonly foot: ChainSettingsFoot;
        readonly toe: ChainSettingsToe;
    }
    /** ChainSetup named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ChainSetup {
        readonly [extension: string]: unknown;
        readonly id: number;
        readonly type: ChainType;
        readonly dataType: ChainType;
        readonly dataIndex: number;
        readonly nodeIdCount: number;
        /** Active prefix per nodeIdCount;native capacity32. */
        readonly nodeIds: readonly number[];
        readonly settings: ChainSettings;
        readonly side: Side;
    }
    /** SphereColliderSetup named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SphereColliderSetup {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly radius: number;
    }
    /** CapsuleColliderSetup named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface CapsuleColliderSetup {
        readonly [extension: string]: unknown;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly radius: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly length: number;
    }
    /** BoxColliderSetup named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface BoxColliderSetup {
        readonly [extension: string]: unknown;
        readonly size: ManusVec3;
    }
    /** ColliderSetup named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface ColliderSetup {
        readonly [extension: string]: unknown;
        readonly nodeID: number;
        readonly localPosition: ManusVec3;
        readonly localRotation: ManusVec3;
        readonly type: ColliderType;
        readonly sphere: SphereColliderSetup;
        readonly capsule: CapsuleColliderSetup;
        readonly box: BoxColliderSetup;
    }
    /** Weight named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Weight {
        readonly [extension: string]: unknown;
        readonly nodeID: number;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly weightValue: number;
    }
    /** Vertex named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Vertex {
        readonly [extension: string]: unknown;
        readonly position: ManusVec3;
        readonly weightsCount: number;
        /** Active prefix per weightsCount;native capacity4. */
        readonly weights: readonly Weight[];
    }
    /** Triangle named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface Triangle {
        readonly [extension: string]: unknown;
        readonly vertexIndex1: number;
        readonly vertexIndex2: number;
        readonly vertexIndex3: number;
    }
    /** SkeletonTargetUserData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonTargetUserData {
        readonly [extension: string]: unknown;
        readonly userID: number;
    }
    /** SkeletonTargetUserIndexData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonTargetUserIndexData {
        readonly [extension: string]: unknown;
        readonly userIndex: number;
    }
    /** SkeletonTargetAnimationData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonTargetAnimationData {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly id: string;
    }
    /** SkeletonTargetGloveData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonTargetGloveData {
        readonly [extension: string]: unknown;
        readonly gloveID: number;
    }
    /** SkeletonSettings named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonSettings {
        readonly [extension: string]: unknown;
        readonly scaleToTarget: boolean;
        readonly useEndPointApproximations: boolean;
        readonly collisionType: CollisionType;
        readonly targetType: SkeletonTargetType;
        readonly skeletonTargetUserData: SkeletonTargetUserData;
        readonly skeletonTargetUserIndexData: SkeletonTargetUserIndexData;
        readonly skeletonTargetAnimationData: SkeletonTargetAnimationData;
        readonly skeletonGloveData: SkeletonTargetGloveData;
    }
    /** SkeletonSetupInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonSetupInfo {
        readonly [extension: string]: unknown;
        readonly id: number;
        readonly type: SkeletonType;
        readonly settings: SkeletonSettings;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly name: string;
    }
    /** SkeletonSetupArraySizes named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SkeletonSetupArraySizes {
        readonly [extension: string]: unknown;
        readonly nodesCount: number;
        readonly chainsCount: number;
        readonly collidersCount: number;
        readonly meshCount: number;
    }
    /** TemporarySkeletonInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TemporarySkeletonInfo {
        readonly [extension: string]: unknown;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly name: string;
        readonly index: number;
    }
    /** TemporarySkeletonsInfoForSession named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TemporarySkeletonsInfoForSession {
        readonly [extension: string]: unknown;
        readonly sessionId: number;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly sessionName: string;
        readonly skeletonCount: number;
        /** Active prefix per skeletonCount;native capacity32. */
        readonly skeletonInfo: readonly TemporarySkeletonInfo[];
    }
    /** TemporarySkeletonCountForSession named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TemporarySkeletonCountForSession {
        readonly [extension: string]: unknown;
        readonly sessionId: number;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly sessionName: string;
        readonly skeletonCount: number;
    }
    /** TemporarySkeletonCountForAllSessions named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TemporarySkeletonCountForAllSessions {
        readonly [extension: string]: unknown;
        readonly sessionsCount: number;
        /** Active prefix per sessionsCount;native capacity8. */
        readonly temporarySkeletonCountForSessions: readonly TemporarySkeletonCountForSession[];
    }
    /** TemporarySkeletonSessionsData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TemporarySkeletonSessionsData {
        readonly [extension: string]: unknown;
        readonly sessionsCount: number;
        /** Active prefix per sessionsCount;native capacity8. */
        readonly temporarySkeletonsSessions: readonly TemporarySkeletonsInfoForSession[];
    }
    /** SystemMessage named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface SystemMessage {
        readonly [extension: string]: unknown;
        readonly type: SystemMessageType;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly infoString: string;
        readonly infoUInt: number;
    }
    /** NodeInfo named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface NodeInfo {
        readonly [extension: string]: unknown;
        readonly nodeId: number;
        readonly parentId: number;
        readonly chainType: ChainType;
        readonly side: Side;
        readonly fingerJointType: FingerJointType;
    }
    /** GloveCalibrationArgs named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface GloveCalibrationArgs {
        readonly [extension: string]: unknown;
        readonly gloveId: number;
    }
    /** GloveCalibrationStepArgs named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface GloveCalibrationStepArgs {
        readonly [extension: string]: unknown;
        readonly gloveId: number;
        readonly stepIndex: number;
    }
    /** GloveCalibrationStepData named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface GloveCalibrationStepData {
        readonly [extension: string]: unknown;
        readonly index: number;
        /** Decoded NUL-terminated UTF-8;native capacity64 bytes. */
        readonly title: string;
        /** Decoded NUL-terminated UTF-8;native capacity256 bytes. */
        readonly description: string;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly time: number;
    }
    /** CoordinateSystemVUH named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface CoordinateSystemVUH {
        readonly [extension: string]: unknown;
        readonly view: AxisView;
        readonly up: AxisPolarity;
        readonly handedness: Side;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly unitScale: number;
    }
    /** CoordinateSystemDirection named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface CoordinateSystemDirection {
        readonly [extension: string]: unknown;
        readonly x: AxisDirection;
        readonly y: AxisDirection;
        readonly z: AxisDirection;
        /** Native float;no unit conversion,normalization or synthetic default. */
        readonly unitScale: number;
    }
    /** TrackerDirection named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface TrackerDirection {
        readonly [extension: string]: unknown;
        readonly type: TrackerOffsetType;
        readonly side: ManusVec3;
        readonly up: ManusVec3;
        readonly forward: ManusVec3;
    }
    /** CalibrationProfile named-field DTO,SDK3.2.1. Counted arrays contain active elements only. */
    interface CalibrationProfile {
        readonly [extension: string]: unknown;
        /** Exactly16 native elements;ordering retained. */
        readonly trackerOffsets: readonly TrackerOffset[];
        /** Exactly16 native elements;ordering retained. */
        readonly trackerDirections: readonly TrackerDirection[];
        /** Exactly20 native elements;ordering retained. */
        readonly measurements: readonly Measurement[];
    }
}
export interface ManusSdkTypes {
    readonly ManusVec3: ManusSdk.ManusVec3;
    readonly ManusVec2: ManusSdk.ManusVec2;
    readonly ManusQuaternion: ManusSdk.ManusQuaternion;
    readonly ManusTransform: ManusSdk.ManusTransform;
    readonly Color: ManusSdk.Color;
    readonly ManusTimestampInfo: ManusSdk.ManusTimestampInfo;
    readonly ManusTimestamp: ManusSdk.ManusTimestamp;
    readonly IMUCalibrationInfo: ManusSdk.IMUCalibrationInfo;
    readonly Version: ManusSdk.Version;
    readonly FirmwareVersion: ManusSdk.FirmwareVersion;
    readonly ManusVersion: ManusSdk.ManusVersion;
    readonly ManusHost: ManusSdk.ManusHost;
    readonly Message: ManusSdk.Message;
    readonly Response: ManusSdk.Response;
    readonly TrackerId: ManusSdk.TrackerId;
    readonly TrackerData: ManusSdk.TrackerData;
    readonly TrackerStreamInfo: ManusSdk.TrackerStreamInfo;
    readonly TrackingSystemInfo: ManusSdk.TrackingSystemInfo;
    readonly TrackerSystemSettingBool: ManusSdk.TrackerSystemSettingBool;
    readonly TrackerSystemSettingFile: ManusSdk.TrackerSystemSettingFile;
    readonly TrackerSystemSettingInt: ManusSdk.TrackerSystemSettingInt;
    readonly TrackerSystemSettingIp: ManusSdk.TrackerSystemSettingIp;
    readonly TrackerSystemSetting: ManusSdk.TrackerSystemSetting;
    readonly TrackerSystem: ManusSdk.TrackerSystem;
    readonly GestureProbability: ManusSdk.GestureProbability;
    readonly GestureProbabilities: ManusSdk.GestureProbabilities;
    readonly GestureStreamInfo: ManusSdk.GestureStreamInfo;
    readonly SkeletonNode: ManusSdk.SkeletonNode;
    readonly SkeletonInfo: ManusSdk.SkeletonInfo;
    readonly RawSkeletonInfo: ManusSdk.RawSkeletonInfo;
    readonly SkeletonStreamInfo: ManusSdk.SkeletonStreamInfo;
    readonly RawDeviceData: ManusSdk.RawDeviceData;
    readonly RawDeviceDataInfo: ManusSdk.RawDeviceDataInfo;
    readonly ErgonomicsData: ManusSdk.ErgonomicsData;
    readonly ErgonomicsStream: ManusSdk.ErgonomicsStream;
    readonly DongleLandscapeData: ManusSdk.DongleLandscapeData;
    readonly GloveLandscapeData: ManusSdk.GloveLandscapeData;
    readonly Measurement: ManusSdk.Measurement;
    readonly TrackerOffset: ManusSdk.TrackerOffset;
    readonly ExtraTrackerOffset: ManusSdk.ExtraTrackerOffset;
    readonly TrackerLandscapeData: ManusSdk.TrackerLandscapeData;
    readonly UserProfileLandscapeData: ManusSdk.UserProfileLandscapeData;
    readonly UserLandscapeData: ManusSdk.UserLandscapeData;
    readonly SkeletonLandscapeData: ManusSdk.SkeletonLandscapeData;
    readonly DeviceLandscape: ManusSdk.DeviceLandscape;
    readonly UserLandscape: ManusSdk.UserLandscape;
    readonly SkeletonLandscape: ManusSdk.SkeletonLandscape;
    readonly TrackerLandscape: ManusSdk.TrackerLandscape;
    readonly LicenseInfo: ManusSdk.LicenseInfo;
    readonly SettingsLandscape: ManusSdk.SettingsLandscape;
    readonly TimecodeInterface: ManusSdk.TimecodeInterface;
    readonly TimeLandscape: ManusSdk.TimeLandscape;
    readonly GestureLandscapeData: ManusSdk.GestureLandscapeData;
    readonly NetDeviceLandscapeData: ManusSdk.NetDeviceLandscapeData;
    readonly NetDevicesLandscape: ManusSdk.NetDevicesLandscape;
    readonly Landscape: ManusSdk.Landscape;
    readonly NodeSettingsIK: ManusSdk.NodeSettingsIK;
    readonly NodeSettingsFoot: ManusSdk.NodeSettingsFoot;
    readonly NodeSettingsRotationOffset: ManusSdk.NodeSettingsRotationOffset;
    readonly NodeSettingsLeaf: ManusSdk.NodeSettingsLeaf;
    readonly NodeSettings: ManusSdk.NodeSettings;
    readonly NodeSetup: ManusSdk.NodeSetup;
    readonly ChainSettingsPelvis: ManusSdk.ChainSettingsPelvis;
    readonly ChainSettingsLeg: ManusSdk.ChainSettingsLeg;
    readonly ChainSettingsSpine: ManusSdk.ChainSettingsSpine;
    readonly ChainSettingsNeck: ManusSdk.ChainSettingsNeck;
    readonly ChainSettingsHead: ManusSdk.ChainSettingsHead;
    readonly ChainSettingsArm: ManusSdk.ChainSettingsArm;
    readonly ChainSettingsShoulder: ManusSdk.ChainSettingsShoulder;
    readonly ChainSettingsFinger: ManusSdk.ChainSettingsFinger;
    readonly ChainSettingsHand: ManusSdk.ChainSettingsHand;
    readonly ChainSettingsFoot: ManusSdk.ChainSettingsFoot;
    readonly ChainSettingsToe: ManusSdk.ChainSettingsToe;
    readonly ChainSettings: ManusSdk.ChainSettings;
    readonly ChainSetup: ManusSdk.ChainSetup;
    readonly SphereColliderSetup: ManusSdk.SphereColliderSetup;
    readonly CapsuleColliderSetup: ManusSdk.CapsuleColliderSetup;
    readonly BoxColliderSetup: ManusSdk.BoxColliderSetup;
    readonly ColliderSetup: ManusSdk.ColliderSetup;
    readonly Weight: ManusSdk.Weight;
    readonly Vertex: ManusSdk.Vertex;
    readonly Triangle: ManusSdk.Triangle;
    readonly SkeletonTargetUserData: ManusSdk.SkeletonTargetUserData;
    readonly SkeletonTargetUserIndexData: ManusSdk.SkeletonTargetUserIndexData;
    readonly SkeletonTargetAnimationData: ManusSdk.SkeletonTargetAnimationData;
    readonly SkeletonTargetGloveData: ManusSdk.SkeletonTargetGloveData;
    readonly SkeletonSettings: ManusSdk.SkeletonSettings;
    readonly SkeletonSetupInfo: ManusSdk.SkeletonSetupInfo;
    readonly SkeletonSetupArraySizes: ManusSdk.SkeletonSetupArraySizes;
    readonly TemporarySkeletonInfo: ManusSdk.TemporarySkeletonInfo;
    readonly TemporarySkeletonsInfoForSession: ManusSdk.TemporarySkeletonsInfoForSession;
    readonly TemporarySkeletonCountForSession: ManusSdk.TemporarySkeletonCountForSession;
    readonly TemporarySkeletonCountForAllSessions: ManusSdk.TemporarySkeletonCountForAllSessions;
    readonly TemporarySkeletonSessionsData: ManusSdk.TemporarySkeletonSessionsData;
    readonly SystemMessage: ManusSdk.SystemMessage;
    readonly NodeInfo: ManusSdk.NodeInfo;
    readonly GloveCalibrationArgs: ManusSdk.GloveCalibrationArgs;
    readonly GloveCalibrationStepArgs: ManusSdk.GloveCalibrationStepArgs;
    readonly GloveCalibrationStepData: ManusSdk.GloveCalibrationStepData;
    readonly CoordinateSystemVUH: ManusSdk.CoordinateSystemVUH;
    readonly CoordinateSystemDirection: ManusSdk.CoordinateSystemDirection;
    readonly TrackerDirection: ManusSdk.TrackerDirection;
    readonly CalibrationProfile: ManusSdk.CalibrationProfile;
}
export type ManusStructName = keyof ManusSdkTypes;
export type ManusFingerPowers = readonly [thumb: number, index: number, middle: number, ring: number, pinky: number];
