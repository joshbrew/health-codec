#pragma once
// Independent named-field visitors for pinned SDK3.2.1 declarations.
// No vendor header or implementation is included in this package.
#include "value.hpp"
#include <ManusSDKTypes.h>
#include <cstring>
#include <type_traits>
namespace health_codec_manus {
inline Value sdkValue(bool v, Budget &b) {
  b.charge();
  return Value(v);
}
inline Value sdkValue(std::uint64_t v, Budget &b) {
  b.charge();
  return Value(v);
}
template <class T,
          std::enable_if_t<(std::is_integral_v<T> || std::is_enum_v<T>) &&
                               !std::is_same_v<T, bool> &&
                               !std::is_same_v<T, std::uint64_t>,
                           int> = 0>
Value sdkValue(T v, Budget &b) {
  b.charge();
  return Value(static_cast<std::int64_t>(v));
}
template <class T, std::enable_if_t<std::is_floating_point_v<T>, int> = 0>
Value sdkValue(T v, Budget &b) {
  b.charge();
  return Value(static_cast<double>(v));
}
template <std::size_t N> Value sdkValue(const char (&v)[N], Budget &b) {
  auto end = static_cast<const char *>(std::memchr(v, 0, N));
  if (!end || !validUtf8(v, static_cast<std::size_t>(end - v)))
    throw Error("format", true);
  const auto size = static_cast<std::size_t>(end - v);
  b.charge(1, size + 16);
  return Value(std::string(v, size));
}
inline Value sdkValue(const ManusVec3 &, Budget &);
inline Value sdkValue(const ManusVec2 &, Budget &);
inline Value sdkValue(const ManusQuaternion &, Budget &);
inline Value sdkValue(const ManusTransform &, Budget &);
inline Value sdkValue(const Color &, Budget &);
inline Value sdkValue(const ManusTimestampInfo &, Budget &);
inline Value sdkValue(const ManusTimestamp &, Budget &);
inline Value sdkValue(const IMUCalibrationInfo &, Budget &);
inline Value sdkValue(const Version &, Budget &);
inline Value sdkValue(const FirmwareVersion &, Budget &);
inline Value sdkValue(const ManusVersion &, Budget &);
inline Value sdkValue(const ManusHost &, Budget &);
inline Value sdkValue(const Message &, Budget &);
inline Value sdkValue(const Response &, Budget &);
inline Value sdkValue(const TrackerId &, Budget &);
inline Value sdkValue(const TrackerData &, Budget &);
inline Value sdkValue(const TrackerStreamInfo &, Budget &);
inline Value sdkValue(const TrackingSystemInfo &, Budget &);
inline Value sdkValue(const TrackerSystemSettingBool &, Budget &);
inline Value sdkValue(const TrackerSystemSettingFile &, Budget &);
inline Value sdkValue(const TrackerSystemSettingInt &, Budget &);
inline Value sdkValue(const TrackerSystemSettingIp &, Budget &);
inline Value sdkValue(const TrackerSystemSetting &, Budget &);
inline Value sdkValue(const TrackerSystem &, Budget &);
inline Value sdkValue(const GestureProbability &, Budget &);
inline Value sdkValue(const GestureProbabilities &, Budget &);
inline Value sdkValue(const GestureStreamInfo &, Budget &);
inline Value sdkValue(const SkeletonNode &, Budget &);
inline Value sdkValue(const SkeletonInfo &, Budget &);
inline Value sdkValue(const RawSkeletonInfo &, Budget &);
inline Value sdkValue(const SkeletonStreamInfo &, Budget &);
inline Value sdkValue(const RawDeviceData &, Budget &);
inline Value sdkValue(const RawDeviceDataInfo &, Budget &);
inline Value sdkValue(const ErgonomicsData &, Budget &);
inline Value sdkValue(const ErgonomicsStream &, Budget &);
inline Value sdkValue(const DongleLandscapeData &, Budget &);
inline Value sdkValue(const GloveLandscapeData &, Budget &);
inline Value sdkValue(const Measurement &, Budget &);
inline Value sdkValue(const TrackerOffset &, Budget &);
inline Value sdkValue(const ExtraTrackerOffset &, Budget &);
inline Value sdkValue(const TrackerLandscapeData &, Budget &);
inline Value sdkValue(const UserProfileLandscapeData &, Budget &);
inline Value sdkValue(const UserLandscapeData &, Budget &);
inline Value sdkValue(const SkeletonLandscapeData &, Budget &);
inline Value sdkValue(const DeviceLandscape &, Budget &);
inline Value sdkValue(const UserLandscape &, Budget &);
inline Value sdkValue(const SkeletonLandscape &, Budget &);
inline Value sdkValue(const TrackerLandscape &, Budget &);
inline Value sdkValue(const LicenseInfo &, Budget &);
inline Value sdkValue(const SettingsLandscape &, Budget &);
inline Value sdkValue(const TimecodeInterface &, Budget &);
inline Value sdkValue(const TimeLandscape &, Budget &);
inline Value sdkValue(const GestureLandscapeData &, Budget &);
inline Value sdkValue(const NetDeviceLandscapeData &, Budget &);
inline Value sdkValue(const NetDevicesLandscape &, Budget &);
inline Value sdkValue(const Landscape &, Budget &);
inline Value sdkValue(const NodeSettingsIK &, Budget &);
inline Value sdkValue(const NodeSettingsFoot &, Budget &);
inline Value sdkValue(const NodeSettingsRotationOffset &, Budget &);
inline Value sdkValue(const NodeSettingsLeaf &, Budget &);
inline Value sdkValue(const NodeSettings &, Budget &);
inline Value sdkValue(const NodeSetup &, Budget &);
inline Value sdkValue(const ChainSettingsPelvis &, Budget &);
inline Value sdkValue(const ChainSettingsLeg &, Budget &);
inline Value sdkValue(const ChainSettingsSpine &, Budget &);
inline Value sdkValue(const ChainSettingsNeck &, Budget &);
inline Value sdkValue(const ChainSettingsHead &, Budget &);
inline Value sdkValue(const ChainSettingsArm &, Budget &);
inline Value sdkValue(const ChainSettingsShoulder &, Budget &);
inline Value sdkValue(const ChainSettingsFinger &, Budget &);
inline Value sdkValue(const ChainSettingsHand &, Budget &);
inline Value sdkValue(const ChainSettingsFoot &, Budget &);
inline Value sdkValue(const ChainSettingsToe &, Budget &);
inline Value sdkValue(const ChainSettings &, Budget &);
inline Value sdkValue(const ChainSetup &, Budget &);
inline Value sdkValue(const SphereColliderSetup &, Budget &);
inline Value sdkValue(const CapsuleColliderSetup &, Budget &);
inline Value sdkValue(const BoxColliderSetup &, Budget &);
inline Value sdkValue(const ColliderSetup &, Budget &);
inline Value sdkValue(const Weight &, Budget &);
inline Value sdkValue(const Vertex &, Budget &);
inline Value sdkValue(const Triangle &, Budget &);
inline Value sdkValue(const SkeletonTargetUserData &, Budget &);
inline Value sdkValue(const SkeletonTargetUserIndexData &, Budget &);
inline Value sdkValue(const SkeletonTargetAnimationData &, Budget &);
inline Value sdkValue(const SkeletonTargetGloveData &, Budget &);
inline Value sdkValue(const SkeletonSettings &, Budget &);
inline Value sdkValue(const SkeletonSetupInfo &, Budget &);
inline Value sdkValue(const SkeletonSetupArraySizes &, Budget &);
inline Value sdkValue(const TemporarySkeletonInfo &, Budget &);
inline Value sdkValue(const TemporarySkeletonsInfoForSession &, Budget &);
inline Value sdkValue(const TemporarySkeletonCountForSession &, Budget &);
inline Value sdkValue(const TemporarySkeletonCountForAllSessions &, Budget &);
inline Value sdkValue(const TemporarySkeletonSessionsData &, Budget &);
inline Value sdkValue(const SystemMessage &, Budget &);
inline Value sdkValue(const NodeInfo &, Budget &);
inline Value sdkValue(const GloveCalibrationArgs &, Budget &);
inline Value sdkValue(const GloveCalibrationStepArgs &, Budget &);
inline Value sdkValue(const GloveCalibrationStepData &, Budget &);
inline Value sdkValue(const CoordinateSystemVUH &, Budget &);
inline Value sdkValue(const CoordinateSystemDirection &, Budget &);
inline Value sdkValue(const TrackerDirection &, Budget &);
inline Value sdkValue(const CalibrationProfile &, Budget &);
template <class T, std::size_t N, class C>
Value sdkArray(const T (&v)[N], C count, Budget &b) {
  if constexpr (std::is_signed_v<C>)
    if (count < 0)
      throw Error("format", true);
  if (static_cast<std::uint64_t>(count) > N)
    throw Error("format", true);
  b.charge();
  Value::Array out;
  out.reserve(static_cast<std::size_t>(count));
  for (std::size_t i = 0; i < static_cast<std::size_t>(count); i++)
    out.push_back(sdkValue(v[i], b));
  return Value(std::move(out));
}
inline Value sdkValue(const ManusVec3 &v, Budget &b) {
  b.charge(1, 115);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("x", sdkValue(v.x, b));
  out.emplace_back("y", sdkValue(v.y, b));
  out.emplace_back("z", sdkValue(v.z, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ManusVec2 &v, Budget &b) {
  b.charge(1, 82);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("x", sdkValue(v.x, b));
  out.emplace_back("y", sdkValue(v.y, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ManusQuaternion &v, Budget &b) {
  b.charge(1, 148);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("w", sdkValue(v.w, b));
  out.emplace_back("x", sdkValue(v.x, b));
  out.emplace_back("y", sdkValue(v.y, b));
  out.emplace_back("z", sdkValue(v.z, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ManusTransform &v, Budget &b) {
  b.charge(1, 133);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("position", sdkValue(v.position, b));
  out.emplace_back("rotation", sdkValue(v.rotation, b));
  out.emplace_back("scale", sdkValue(v.scale, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Color &v, Budget &b) {
  b.charge(1, 148);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("r", sdkValue(v.r, b));
  out.emplace_back("g", sdkValue(v.g, b));
  out.emplace_back("b", sdkValue(v.b, b));
  out.emplace_back("a", sdkValue(v.a, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ManusTimestampInfo &v, Budget &b) {
  b.charge(1, 316);
  Value::Object out;
  out.reserve(8);
  out.emplace_back("fraction", sdkValue(v.fraction, b));
  out.emplace_back("second", sdkValue(v.second, b));
  out.emplace_back("minute", sdkValue(v.minute, b));
  out.emplace_back("hour", sdkValue(v.hour, b));
  out.emplace_back("day", sdkValue(v.day, b));
  out.emplace_back("month", sdkValue(v.month, b));
  out.emplace_back("year", sdkValue(v.year, b));
  out.emplace_back("timecode", sdkValue(v.timecode, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ManusTimestamp &v, Budget &b) {
  b.charge(1, 52);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("time", sdkValue(v.time, b));
  return Value(std::move(out));
}
inline Value sdkValue(const IMUCalibrationInfo &v, Budget &b) {
  b.charge(1, 156);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("mag", sdkValue(v.mag, b));
  out.emplace_back("acc", sdkValue(v.acc, b));
  out.emplace_back("gyr", sdkValue(v.gyr, b));
  out.emplace_back("sys", sdkValue(v.sys, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Version &v, Budget &b) {
  b.charge(1, 234);
  Value::Object out;
  out.reserve(6);
  out.emplace_back("major", sdkValue(v.major, b));
  out.emplace_back("minor", sdkValue(v.minor, b));
  out.emplace_back("patch", sdkValue(v.patch, b));
  out.emplace_back("label", sdkValue(v.label, b));
  out.emplace_back("sha", sdkValue(v.sha, b));
  out.emplace_back("tag", sdkValue(v.tag, b));
  return Value(std::move(out));
}
inline Value sdkValue(const FirmwareVersion &v, Budget &b) {
  b.charge(1, 96);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("version", sdkValue(v.version, b));
  out.emplace_back("timestamp", sdkValue(v.timestamp, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ManusVersion &v, Budget &b) {
  b.charge(1, 59);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("versionInfo", sdkValue(v.versionInfo, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ManusHost &v, Budget &b) {
  b.charge(1, 145);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("hostName", sdkValue(v.hostName, b));
  out.emplace_back("ipAddress", sdkValue(v.ipAddress, b));
  out.emplace_back("manusCoreVersion", sdkValue(v.manusCoreVersion, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Message &v, Budget &b) {
  b.charge(1, 91);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("message", sdkValue(v.message, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Response &v, Budget &b) {
  b.charge(1, 93);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("result", sdkValue(v.result, b));
  out.emplace_back("message", sdkValue(v.message, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerId &v, Budget &b) {
  b.charge(1, 50);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("id", sdkValue(v.id, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerData &v, Budget &b) {
  b.charge(1, 384);
  Value::Object out;
  out.reserve(9);
  out.emplace_back("lastUpdateTime", sdkValue(v.lastUpdateTime, b));
  out.emplace_back("trackerId", sdkValue(v.trackerId, b));
  out.emplace_back("userId", sdkValue(v.userId, b));
  out.emplace_back("isHmd", sdkValue(v.isHmd, b));
  out.emplace_back("trackerType", sdkValue(v.trackerType, b));
  out.emplace_back("rotation", sdkValue(v.rotation, b));
  out.emplace_back("position", sdkValue(v.position, b));
  out.emplace_back("quality", sdkValue(v.quality, b));
  out.emplace_back("trackedPoint", sdkValue(v.trackedPoint, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerStreamInfo &v, Budget &b) {
  b.charge(1, 103);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("publishTime", sdkValue(v.publishTime, b));
  out.emplace_back("trackerCount", sdkValue(v.trackerCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackingSystemInfo &v, Budget &b) {
  b.charge(1, 95);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("name", sdkValue(v.name, b));
  out.emplace_back("description", sdkValue(v.description, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerSystemSettingBool &v, Budget &b) {
  b.charge(1, 53);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("value", sdkValue(v.value, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerSystemSettingFile &v, Budget &b) {
  b.charge(1, 94);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("value", sdkValue(v.value, b));
  out.emplace_back("extension", sdkValue(v.extension, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerSystemSettingInt &v, Budget &b) {
  b.charge(1, 123);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("value", sdkValue(v.value, b));
  out.emplace_back("min", sdkValue(v.min, b));
  out.emplace_back("max", sdkValue(v.max, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerSystemSettingIp &v, Budget &b) {
  b.charge(1, 53);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("value", sdkValue(v.value, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerSystemSetting &v, Budget &b) {
  b.charge(1, 262);
  Value::Object out;
  out.reserve(6);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("settingInt", sdkValue(v.settingInt, b));
  out.emplace_back("settingFile", sdkValue(v.settingFile, b));
  out.emplace_back("settingBool", sdkValue(v.settingBool, b));
  out.emplace_back("settingIp", sdkValue(v.settingIp, b));
  out.emplace_back("settingtype", sdkValue(v.settingtype, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerSystem &v, Budget &b) {
  b.charge(1, 193);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("active", sdkValue(v.active, b));
  out.emplace_back(
      "trackerSystemSettings",
      sdkArray(v.trackerSystemSettings, v.currentSettingsCount, b));
  out.emplace_back("currentSettingsCount", sdkValue(v.currentSettingsCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const GestureProbability &v, Budget &b) {
  b.charge(1, 89);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("percent", sdkValue(v.percent, b));
  return Value(std::move(out));
}
inline Value sdkValue(const GestureProbabilities &v, Budget &b) {
  b.charge(1, 226);
  Value::Object out;
  out.reserve(5);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("isUserID", sdkValue(v.isUserID, b));
  out.emplace_back("totalGestureCount", sdkValue(v.totalGestureCount, b));
  out.emplace_back("gestureData", sdkArray(v.gestureData, v.gestureCount, b));
  out.emplace_back("gestureCount", sdkValue(v.gestureCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const GestureStreamInfo &v, Budget &b) {
  b.charge(1, 116);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("publishTime", sdkValue(v.publishTime, b));
  out.emplace_back("gestureProbabilitiesCount",
                   sdkValue(v.gestureProbabilitiesCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonNode &v, Budget &b) {
  b.charge(1, 91);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("transform", sdkValue(v.transform, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonInfo &v, Budget &b) {
  b.charge(1, 135);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("nodesCount", sdkValue(v.nodesCount, b));
  out.emplace_back("publishTime", sdkValue(v.publishTime, b));
  return Value(std::move(out));
}
inline Value sdkValue(const RawSkeletonInfo &v, Budget &b) {
  b.charge(1, 140);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("gloveId", sdkValue(v.gloveId, b));
  out.emplace_back("nodesCount", sdkValue(v.nodesCount, b));
  out.emplace_back("publishTime", sdkValue(v.publishTime, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonStreamInfo &v, Budget &b) {
  b.charge(1, 105);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("publishTime", sdkValue(v.publishTime, b));
  out.emplace_back("skeletonsCount", sdkValue(v.skeletonsCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const RawDeviceData &v, Budget &b) {
  b.charge(1, 175);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("sensorCount", sdkValue(v.sensorCount, b));
  out.emplace_back("sensorData", sdkArray(v.sensorData, v.sensorCount, b));
  out.emplace_back("rotation", sdkValue(v.rotation, b));
  return Value(std::move(out));
}
inline Value sdkValue(const RawDeviceDataInfo &v, Budget &b) {
  b.charge(1, 109);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("publishTime", sdkValue(v.publishTime, b));
  out.emplace_back("rawDeviceDataCount", sdkValue(v.rawDeviceDataCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ErgonomicsData &v, Budget &b) {
  b.charge(1, 126);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("isUserID", sdkValue(v.isUserID, b));
  out.emplace_back("data", sdkArray(v.data, 40, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ErgonomicsStream &v, Budget &b) {
  b.charge(1, 136);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("publishTime", sdkValue(v.publishTime, b));
  out.emplace_back("data", sdkArray(v.data, v.dataCount, b));
  out.emplace_back("dataCount", sdkValue(v.dataCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const DongleLandscapeData &v, Budget &b) {
  b.charge(1, 946);
  Value::Object out;
  out.reserve(21);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("classType", sdkValue(v.classType, b));
  out.emplace_back("familyType", sdkValue(v.familyType, b));
  out.emplace_back("isHaptics", sdkValue(v.isHaptics, b));
  out.emplace_back("hardwareVersion", sdkValue(v.hardwareVersion, b));
  out.emplace_back("firmwareVersion", sdkValue(v.firmwareVersion, b));
  out.emplace_back("firmwareTimestamp", sdkValue(v.firmwareTimestamp, b));
  out.emplace_back("chargingState", sdkValue(v.chargingState, b));
  out.emplace_back("channel", sdkValue(v.channel, b));
  out.emplace_back("updateStatus", sdkValue(v.updateStatus, b));
  out.emplace_back("licenseType", sdkValue(v.licenseType, b));
  out.emplace_back("lastSeen", sdkValue(v.lastSeen, b));
  out.emplace_back("leftGloveID", sdkValue(v.leftGloveID, b));
  out.emplace_back("rightGloveID", sdkValue(v.rightGloveID, b));
  out.emplace_back("licenseLevel", sdkValue(v.licenseLevel, b));
  out.emplace_back("licenseExpiration", sdkValue(v.licenseExpiration, b));
  out.emplace_back("licenseMaxNumberOfGlovePairs",
                   sdkValue(v.licenseMaxNumberOfGlovePairs, b));
  out.emplace_back("netDeviceID", sdkValue(v.netDeviceID, b));
  out.emplace_back("licenseName", sdkValue(v.licenseName, b));
  out.emplace_back("licenseTermType", sdkValue(v.licenseTermType, b));
  out.emplace_back("licenseStatus", sdkValue(v.licenseStatus, b));
  return Value(std::move(out));
}
inline Value sdkValue(const GloveLandscapeData &v, Budget &b) {
  b.charge(1, 754);
  Value::Object out;
  out.reserve(17);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("classType", sdkValue(v.classType, b));
  out.emplace_back("familyType", sdkValue(v.familyType, b));
  out.emplace_back("side", sdkValue(v.side, b));
  out.emplace_back("isHaptics", sdkValue(v.isHaptics, b));
  out.emplace_back("pairedState", sdkValue(v.pairedState, b));
  out.emplace_back("dongleID", sdkValue(v.dongleID, b));
  out.emplace_back("hardwareVersion", sdkValue(v.hardwareVersion, b));
  out.emplace_back("firmwareVersion", sdkValue(v.firmwareVersion, b));
  out.emplace_back("firmwareTimestamp", sdkValue(v.firmwareTimestamp, b));
  out.emplace_back("updateStatus", sdkValue(v.updateStatus, b));
  out.emplace_back("batteryPercentage", sdkValue(v.batteryPercentage, b));
  out.emplace_back("transmissionStrength", sdkValue(v.transmissionStrength, b));
  out.emplace_back("iMUCalibrationInfo", sdkArray(v.iMUCalibrationInfo, 6, b));
  out.emplace_back("lastSeen", sdkValue(v.lastSeen, b));
  out.emplace_back("excluded", sdkValue(v.excluded, b));
  out.emplace_back("netDeviceID", sdkValue(v.netDeviceID, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Measurement &v, Budget &b) {
  b.charge(1, 213);
  Value::Object out;
  out.reserve(5);
  out.emplace_back("entryType", sdkValue(v.entryType, b));
  out.emplace_back("value", sdkValue(v.value, b));
  out.emplace_back("unit", sdkValue(v.unit, b));
  out.emplace_back("category", sdkValue(v.category, b));
  out.emplace_back("displayName", sdkValue(v.displayName, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerOffset &v, Budget &b) {
  b.charge(1, 140);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("entryType", sdkValue(v.entryType, b));
  out.emplace_back("translation", sdkValue(v.translation, b));
  out.emplace_back("rotation", sdkValue(v.rotation, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ExtraTrackerOffset &v, Budget &b) {
  b.charge(1, 94);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("entryType", sdkValue(v.entryType, b));
  out.emplace_back("value", sdkValue(v.value, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerLandscapeData &v, Budget &b) {
  b.charge(1, 332);
  Value::Object out;
  out.reserve(8);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("systemType", sdkValue(v.systemType, b));
  out.emplace_back("user", sdkValue(v.user, b));
  out.emplace_back("isHMD", sdkValue(v.isHMD, b));
  out.emplace_back("manufacturer", sdkValue(v.manufacturer, b));
  out.emplace_back("productName", sdkValue(v.productName, b));
  out.emplace_back("trackedPoint", sdkValue(v.trackedPoint, b));
  return Value(std::move(out));
}
inline Value sdkValue(const UserProfileLandscapeData &v, Budget &b) {
  b.charge(1, 323);
  Value::Object out;
  out.reserve(6);
  out.emplace_back("profileType", sdkValue(v.profileType, b));
  out.emplace_back("measurements", sdkArray(v.measurements, 20, b));
  out.emplace_back("trackerOffsets", sdkArray(v.trackerOffsets, 16, b));
  out.emplace_back("extraTrackerOffsets",
                   sdkArray(v.extraTrackerOffsets, 4, b));
  out.emplace_back("leftGloveCalibrationTimestamp",
                   sdkValue(v.leftGloveCalibrationTimestamp, b));
  out.emplace_back("rightGloveCalibrationTimestamp",
                   sdkValue(v.rightGloveCalibrationTimestamp, b));
  return Value(std::move(out));
}
inline Value sdkValue(const UserLandscapeData &v, Budget &b) {
  b.charge(1, 293);
  Value::Object out;
  out.reserve(7);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("name", sdkValue(v.name, b));
  out.emplace_back("dongleID", sdkValue(v.dongleID, b));
  out.emplace_back("leftGloveID", sdkValue(v.leftGloveID, b));
  out.emplace_back("rightGloveID", sdkValue(v.rightGloveID, b));
  out.emplace_back("profile", sdkValue(v.profile, b));
  out.emplace_back("userIndex", sdkValue(v.userIndex, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonLandscapeData &v, Budget &b) {
  b.charge(1, 245);
  Value::Object out;
  out.reserve(6);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("session", sdkValue(v.session, b));
  out.emplace_back("userId", sdkValue(v.userId, b));
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("rootBoneName", sdkValue(v.rootBoneName, b));
  out.emplace_back("scaled", sdkValue(v.scaled, b));
  return Value(std::move(out));
}
inline Value sdkValue(const DeviceLandscape &v, Budget &b) {
  b.charge(1, 178);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("dongles", sdkArray(v.dongles, v.dongleCount, b));
  out.emplace_back("dongleCount", sdkValue(v.dongleCount, b));
  out.emplace_back("gloves", sdkArray(v.gloves, v.gloveCount, b));
  out.emplace_back("gloveCount", sdkValue(v.gloveCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const UserLandscape &v, Budget &b) {
  b.charge(1, 94);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("users", sdkArray(v.users, v.userCount, b));
  out.emplace_back("userCount", sdkValue(v.userCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonLandscape &v, Budget &b) {
  b.charge(1, 102);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("skeletons", sdkArray(v.skeletons, v.skeletonCount, b));
  out.emplace_back("skeletonCount", sdkValue(v.skeletonCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerLandscape &v, Budget &b) {
  b.charge(1, 100);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("trackers", sdkArray(v.trackers, v.trackerCount, b));
  out.emplace_back("trackerCount", sdkValue(v.trackerCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const LicenseInfo &v, Budget &b) {
  b.charge(1, 1200);
  Value::Object out;
  out.reserve(27);
  out.emplace_back("maxGlovePairs", sdkValue(v.maxGlovePairs, b));
  out.emplace_back("recording", sdkValue(v.recording, b));
  out.emplace_back("exporting", sdkValue(v.exporting, b));
  out.emplace_back("advancedExporting", sdkValue(v.advancedExporting, b));
  out.emplace_back("unitySession", sdkValue(v.unitySession, b));
  out.emplace_back("unrealSession", sdkValue(v.unrealSession, b));
  out.emplace_back("openXRSession", sdkValue(v.openXRSession, b));
  out.emplace_back("sdk", sdkValue(v.sdk, b));
  out.emplace_back("raw", sdkValue(v.raw, b));
  out.emplace_back("mobuSession", sdkValue(v.mobuSession, b));
  out.emplace_back("xsensSession", sdkValue(v.xsensSession, b));
  out.emplace_back("optitrackSession", sdkValue(v.optitrackSession, b));
  out.emplace_back("qualisysSession", sdkValue(v.qualisysSession, b));
  out.emplace_back("viconSession", sdkValue(v.viconSession, b));
  out.emplace_back("nokovSession", sdkValue(v.nokovSession, b));
  out.emplace_back("icidoSession", sdkValue(v.icidoSession, b));
  out.emplace_back("siemensSession", sdkValue(v.siemensSession, b));
  out.emplace_back("vredSession", sdkValue(v.vredSession, b));
  out.emplace_back("integrated", sdkValue(v.integrated, b));
  out.emplace_back("cortexSession", sdkValue(v.cortexSession, b));
  out.emplace_back("fzMotionSession", sdkValue(v.fzMotionSession, b));
  out.emplace_back("worldVizSession", sdkValue(v.worldVizSession, b));
  out.emplace_back("noraxonSession", sdkValue(v.noraxonSession, b));
  out.emplace_back("noitomSession", sdkValue(v.noitomSession, b));
  out.emplace_back("abletonSession", sdkValue(v.abletonSession, b));
  out.emplace_back("linuxTarget", sdkValue(v.linuxTarget, b));
  out.emplace_back("netSeats", sdkValue(v.netSeats, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SettingsLandscape &v, Budget &b) {
  b.charge(1, 428);
  Value::Object out;
  out.reserve(9);
  out.emplace_back("manusCoreVersion", sdkValue(v.manusCoreVersion, b));
  out.emplace_back("license", sdkValue(v.license, b));
  out.emplace_back("playbackMode", sdkValue(v.playbackMode, b));
  out.emplace_back("ignoreSessionTimeOuts",
                   sdkValue(v.ignoreSessionTimeOuts, b));
  out.emplace_back("firmwareOne", sdkValue(v.firmwareOne, b));
  out.emplace_back("firmwareTwo", sdkValue(v.firmwareTwo, b));
  out.emplace_back("recordingMode", sdkValue(v.recordingMode, b));
  out.emplace_back("isNetDevice", sdkValue(v.isNetDevice, b));
  out.emplace_back("isConnectedAsNetDevice",
                   sdkValue(v.isConnectedAsNetDevice, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TimecodeInterface &v, Budget &b) {
  b.charge(1, 124);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("name", sdkValue(v.name, b));
  out.emplace_back("api", sdkValue(v.api, b));
  out.emplace_back("index", sdkValue(v.index, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TimeLandscape &v, Budget &b) {
  b.charge(1, 452);
  Value::Object out;
  out.reserve(10);
  out.emplace_back("interfaces", sdkArray(v.interfaces, v.interfaceCount, b));
  out.emplace_back("interfaceCount", sdkValue(v.interfaceCount, b));
  out.emplace_back("currentInterface", sdkValue(v.currentInterface, b));
  out.emplace_back("fps", sdkValue(v.fps, b));
  out.emplace_back("fakeTimecode", sdkValue(v.fakeTimecode, b));
  out.emplace_back("useSyncPulse", sdkValue(v.useSyncPulse, b));
  out.emplace_back("deviceKeepAlive", sdkValue(v.deviceKeepAlive, b));
  out.emplace_back("syncStatus", sdkValue(v.syncStatus, b));
  out.emplace_back("timecodeStatus", sdkValue(v.timecodeStatus, b));
  out.emplace_back("ltcChannel", sdkValue(v.ltcChannel, b));
  return Value(std::move(out));
}
inline Value sdkValue(const GestureLandscapeData &v, Budget &b) {
  b.charge(1, 86);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("name", sdkValue(v.name, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NetDeviceLandscapeData &v, Budget &b) {
  b.charge(1, 266);
  Value::Object out;
  out.reserve(6);
  out.emplace_back("netDeviceID", sdkValue(v.netDeviceID, b));
  out.emplace_back("hostname", sdkValue(v.hostname, b));
  out.emplace_back("ip", sdkValue(v.ip, b));
  out.emplace_back("netSeatState", sdkValue(v.netSeatState, b));
  out.emplace_back("netSeatsTotal", sdkValue(v.netSeatsTotal, b));
  out.emplace_back("netSeatsUsed", sdkValue(v.netSeatsUsed, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NetDevicesLandscape &v, Budget &b) {
  b.charge(1, 108);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("numberOfNetDevices", sdkValue(v.numberOfNetDevices, b));
  out.emplace_back("netDevices",
                   sdkArray(v.netDevices, v.numberOfNetDevices, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Landscape &v, Budget &b) {
  b.charge(1, 340);
  Value::Object out;
  out.reserve(8);
  out.emplace_back("gloveDevices", sdkValue(v.gloveDevices, b));
  out.emplace_back("users", sdkValue(v.users, b));
  out.emplace_back("skeletons", sdkValue(v.skeletons, b));
  out.emplace_back("trackers", sdkValue(v.trackers, b));
  out.emplace_back("settings", sdkValue(v.settings, b));
  out.emplace_back("netDevices", sdkValue(v.netDevices, b));
  out.emplace_back("time", sdkValue(v.time, b));
  out.emplace_back("gestureCount", sdkValue(v.gestureCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NodeSettingsIK &v, Budget &b) {
  b.charge(1, 53);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("ikAim", sdkValue(v.ikAim, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NodeSettingsFoot &v, Budget &b) {
  b.charge(1, 64);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("heightFromGround", sdkValue(v.heightFromGround, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NodeSettingsRotationOffset &v, Budget &b) {
  b.charge(1, 53);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("value", sdkValue(v.value, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NodeSettingsLeaf &v, Budget &b) {
  b.charge(1, 95);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("direction", sdkValue(v.direction, b));
  out.emplace_back("length", sdkValue(v.length, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NodeSettings &v, Budget &b) {
  b.charge(1, 212);
  Value::Object out;
  out.reserve(5);
  out.emplace_back("usedSettings", sdkValue(v.usedSettings, b));
  out.emplace_back("ik", sdkValue(v.ik, b));
  out.emplace_back("foot", sdkValue(v.foot, b));
  out.emplace_back("rotationOffset", sdkValue(v.rotationOffset, b));
  out.emplace_back("leaf", sdkValue(v.leaf, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NodeSetup &v, Budget &b) {
  b.charge(1, 243);
  Value::Object out;
  out.reserve(6);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("name", sdkValue(v.name, b));
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("transform", sdkValue(v.transform, b));
  out.emplace_back("parentID", sdkValue(v.parentID, b));
  out.emplace_back("settings", sdkValue(v.settings, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsPelvis &v, Budget &b) {
  b.charge(1, 153);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("hipHeight", sdkValue(v.hipHeight, b));
  out.emplace_back("hipBendOffset", sdkValue(v.hipBendOffset, b));
  out.emplace_back("thicknessMultiplier", sdkValue(v.thicknessMultiplier, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsLeg &v, Budget &b) {
  b.charge(1, 213);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("reverseKneeDirection", sdkValue(v.reverseKneeDirection, b));
  out.emplace_back("kneeRotationOffset", sdkValue(v.kneeRotationOffset, b));
  out.emplace_back("footForwardOffset", sdkValue(v.footForwardOffset, b));
  out.emplace_back("footSideOffset", sdkValue(v.footSideOffset, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsSpine &v, Budget &b) {
  b.charge(1, 63);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("spineBendOffset", sdkValue(v.spineBendOffset, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsNeck &v, Budget &b) {
  b.charge(1, 62);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("neckBendOffset", sdkValue(v.neckBendOffset, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsHead &v, Budget &b) {
  b.charge(1, 198);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("headPitchOffset", sdkValue(v.headPitchOffset, b));
  out.emplace_back("headYawOffset", sdkValue(v.headYawOffset, b));
  out.emplace_back("headTiltOffset", sdkValue(v.headTiltOffset, b));
  out.emplace_back("useLeafAtEnd", sdkValue(v.useLeafAtEnd, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsArm &v, Budget &b) {
  b.charge(1, 263);
  Value::Object out;
  out.reserve(5);
  out.emplace_back("armLengthMultiplier", sdkValue(v.armLengthMultiplier, b));
  out.emplace_back("elbowRotationOffset", sdkValue(v.elbowRotationOffset, b));
  out.emplace_back("armRotationOffset", sdkValue(v.armRotationOffset, b));
  out.emplace_back("positionMultiplier", sdkValue(v.positionMultiplier, b));
  out.emplace_back("positionOffset", sdkValue(v.positionOffset, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsShoulder &v, Budget &b) {
  b.charge(1, 200);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("forwardOffset", sdkValue(v.forwardOffset, b));
  out.emplace_back("shrugOffset", sdkValue(v.shrugOffset, b));
  out.emplace_back("forwardMultiplier", sdkValue(v.forwardMultiplier, b));
  out.emplace_back("shrugMultiplier", sdkValue(v.shrugMultiplier, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsFinger &v, Budget &b) {
  b.charge(1, 194);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("useLeafAtEnd", sdkValue(v.useLeafAtEnd, b));
  out.emplace_back("metacarpalBoneId", sdkValue(v.metacarpalBoneId, b));
  out.emplace_back("handChainId", sdkValue(v.handChainId, b));
  out.emplace_back("fingerWidth", sdkValue(v.fingerWidth, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsHand &v, Budget &b) {
  b.charge(1, 154);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("fingerChainIds",
                   sdkArray(v.fingerChainIds, v.fingerChainIdsUsed, b));
  out.emplace_back("fingerChainIdsUsed", sdkValue(v.fingerChainIdsUsed, b));
  out.emplace_back("handMotion", sdkValue(v.handMotion, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsFoot &v, Budget &b) {
  b.charge(1, 106);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("toeChainIds",
                   sdkArray(v.toeChainIds, v.toeChainIdsUsed, b));
  out.emplace_back("toeChainIdsUsed", sdkValue(v.toeChainIdsUsed, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettingsToe &v, Budget &b) {
  b.charge(1, 103);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("footChainId", sdkValue(v.footChainId, b));
  out.emplace_back("useLeafAtEnd", sdkValue(v.useLeafAtEnd, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSettings &v, Budget &b) {
  b.charge(1, 462);
  Value::Object out;
  out.reserve(12);
  out.emplace_back("usedSettings", sdkValue(v.usedSettings, b));
  out.emplace_back("pelvis", sdkValue(v.pelvis, b));
  out.emplace_back("leg", sdkValue(v.leg, b));
  out.emplace_back("spine", sdkValue(v.spine, b));
  out.emplace_back("neck", sdkValue(v.neck, b));
  out.emplace_back("head", sdkValue(v.head, b));
  out.emplace_back("arm", sdkValue(v.arm, b));
  out.emplace_back("shoulder", sdkValue(v.shoulder, b));
  out.emplace_back("finger", sdkValue(v.finger, b));
  out.emplace_back("hand", sdkValue(v.hand, b));
  out.emplace_back("foot", sdkValue(v.foot, b));
  out.emplace_back("toe", sdkValue(v.toe, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ChainSetup &v, Budget &b) {
  b.charge(1, 325);
  Value::Object out;
  out.reserve(8);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("dataType", sdkValue(v.dataType, b));
  out.emplace_back("dataIndex", sdkValue(v.dataIndex, b));
  out.emplace_back("nodeIdCount", sdkValue(v.nodeIdCount, b));
  out.emplace_back("nodeIds", sdkArray(v.nodeIds, v.nodeIdCount, b));
  out.emplace_back("settings", sdkValue(v.settings, b));
  out.emplace_back("side", sdkValue(v.side, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SphereColliderSetup &v, Budget &b) {
  b.charge(1, 54);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("radius", sdkValue(v.radius, b));
  return Value(std::move(out));
}
inline Value sdkValue(const CapsuleColliderSetup &v, Budget &b) {
  b.charge(1, 92);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("radius", sdkValue(v.radius, b));
  out.emplace_back("length", sdkValue(v.length, b));
  return Value(std::move(out));
}
inline Value sdkValue(const BoxColliderSetup &v, Budget &b) {
  b.charge(1, 52);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("size", sdkValue(v.size, b));
  return Value(std::move(out));
}
inline Value sdkValue(const ColliderSetup &v, Budget &b) {
  b.charge(1, 292);
  Value::Object out;
  out.reserve(7);
  out.emplace_back("nodeID", sdkValue(v.nodeID, b));
  out.emplace_back("localPosition", sdkValue(v.localPosition, b));
  out.emplace_back("localRotation", sdkValue(v.localRotation, b));
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("sphere", sdkValue(v.sphere, b));
  out.emplace_back("capsule", sdkValue(v.capsule, b));
  out.emplace_back("box", sdkValue(v.box, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Weight &v, Budget &b) {
  b.charge(1, 97);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("nodeID", sdkValue(v.nodeID, b));
  out.emplace_back("weightValue", sdkValue(v.weightValue, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Vertex &v, Budget &b) {
  b.charge(1, 139);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("position", sdkValue(v.position, b));
  out.emplace_back("weightsCount", sdkValue(v.weightsCount, b));
  out.emplace_back("weights", sdkArray(v.weights, v.weightsCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const Triangle &v, Budget &b) {
  b.charge(1, 148);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("vertexIndex1", sdkValue(v.vertexIndex1, b));
  out.emplace_back("vertexIndex2", sdkValue(v.vertexIndex2, b));
  out.emplace_back("vertexIndex3", sdkValue(v.vertexIndex3, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonTargetUserData &v, Budget &b) {
  b.charge(1, 54);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("userID", sdkValue(v.userID, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonTargetUserIndexData &v, Budget &b) {
  b.charge(1, 57);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("userIndex", sdkValue(v.userIndex, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonTargetAnimationData &v, Budget &b) {
  b.charge(1, 50);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("id", sdkValue(v.id, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonTargetGloveData &v, Budget &b) {
  b.charge(1, 55);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("gloveID", sdkValue(v.gloveID, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonSettings &v, Budget &b) {
  b.charge(1, 426);
  Value::Object out;
  out.reserve(8);
  out.emplace_back("scaleToTarget", sdkValue(v.scaleToTarget, b));
  out.emplace_back("useEndPointApproximations",
                   sdkValue(v.useEndPointApproximations, b));
  out.emplace_back("collisionType", sdkValue(v.collisionType, b));
  out.emplace_back("targetType", sdkValue(v.targetType, b));
  out.emplace_back("skeletonTargetUserData",
                   sdkValue(v.skeletonTargetUserData, b));
  out.emplace_back("skeletonTargetUserIndexData",
                   sdkValue(v.skeletonTargetUserIndexData, b));
  out.emplace_back("skeletonTargetAnimationData",
                   sdkValue(v.skeletonTargetAnimationData, b));
  out.emplace_back("skeletonGloveData", sdkValue(v.skeletonGloveData, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonSetupInfo &v, Budget &b) {
  b.charge(1, 162);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("id", sdkValue(v.id, b));
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("settings", sdkValue(v.settings, b));
  out.emplace_back("name", sdkValue(v.name, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SkeletonSetupArraySizes &v, Budget &b) {
  b.charge(1, 188);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("nodesCount", sdkValue(v.nodesCount, b));
  out.emplace_back("chainsCount", sdkValue(v.chainsCount, b));
  out.emplace_back("collidersCount", sdkValue(v.collidersCount, b));
  out.emplace_back("meshCount", sdkValue(v.meshCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TemporarySkeletonInfo &v, Budget &b) {
  b.charge(1, 89);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("name", sdkValue(v.name, b));
  out.emplace_back("index", sdkValue(v.index, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TemporarySkeletonsInfoForSession &v, Budget &b) {
  b.charge(1, 189);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("sessionId", sdkValue(v.sessionId, b));
  out.emplace_back("sessionName", sdkValue(v.sessionName, b));
  out.emplace_back("skeletonCount", sdkValue(v.skeletonCount, b));
  out.emplace_back("skeletonInfo",
                   sdkArray(v.skeletonInfo, v.skeletonCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TemporarySkeletonCountForSession &v, Budget &b) {
  b.charge(1, 145);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("sessionId", sdkValue(v.sessionId, b));
  out.emplace_back("sessionName", sdkValue(v.sessionName, b));
  out.emplace_back("skeletonCount", sdkValue(v.skeletonCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TemporarySkeletonCountForAllSessions &v,
                      Budget &b) {
  b.charge(1, 126);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("sessionsCount", sdkValue(v.sessionsCount, b));
  out.emplace_back(
      "temporarySkeletonCountForSessions",
      sdkArray(v.temporarySkeletonCountForSessions, v.sessionsCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TemporarySkeletonSessionsData &v, Budget &b) {
  b.charge(1, 119);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("sessionsCount", sdkValue(v.sessionsCount, b));
  out.emplace_back("temporarySkeletonsSessions",
                   sdkArray(v.temporarySkeletonsSessions, v.sessionsCount, b));
  return Value(std::move(out));
}
inline Value sdkValue(const SystemMessage &v, Budget &b) {
  b.charge(1, 134);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("infoString", sdkValue(v.infoString, b));
  out.emplace_back("infoUInt", sdkValue(v.infoUInt, b));
  return Value(std::move(out));
}
inline Value sdkValue(const NodeInfo &v, Budget &b) {
  b.charge(1, 218);
  Value::Object out;
  out.reserve(5);
  out.emplace_back("nodeId", sdkValue(v.nodeId, b));
  out.emplace_back("parentId", sdkValue(v.parentId, b));
  out.emplace_back("chainType", sdkValue(v.chainType, b));
  out.emplace_back("side", sdkValue(v.side, b));
  out.emplace_back("fingerJointType", sdkValue(v.fingerJointType, b));
  return Value(std::move(out));
}
inline Value sdkValue(const GloveCalibrationArgs &v, Budget &b) {
  b.charge(1, 55);
  Value::Object out;
  out.reserve(1);
  out.emplace_back("gloveId", sdkValue(v.gloveId, b));
  return Value(std::move(out));
}
inline Value sdkValue(const GloveCalibrationStepArgs &v, Budget &b) {
  b.charge(1, 96);
  Value::Object out;
  out.reserve(2);
  out.emplace_back("gloveId", sdkValue(v.gloveId, b));
  out.emplace_back("stepIndex", sdkValue(v.stepIndex, b));
  return Value(std::move(out));
}
inline Value sdkValue(const GloveCalibrationStepData &v, Budget &b) {
  b.charge(1, 169);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("index", sdkValue(v.index, b));
  out.emplace_back("title", sdkValue(v.title, b));
  out.emplace_back("description", sdkValue(v.description, b));
  out.emplace_back("time", sdkValue(v.time, b));
  return Value(std::move(out));
}
inline Value sdkValue(const CoordinateSystemVUH &v, Budget &b) {
  b.charge(1, 169);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("view", sdkValue(v.view, b));
  out.emplace_back("up", sdkValue(v.up, b));
  out.emplace_back("handedness", sdkValue(v.handedness, b));
  out.emplace_back("unitScale", sdkValue(v.unitScale, b));
  return Value(std::move(out));
}
inline Value sdkValue(const CoordinateSystemDirection &v, Budget &b) {
  b.charge(1, 156);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("x", sdkValue(v.x, b));
  out.emplace_back("y", sdkValue(v.y, b));
  out.emplace_back("z", sdkValue(v.z, b));
  out.emplace_back("unitScale", sdkValue(v.unitScale, b));
  return Value(std::move(out));
}
inline Value sdkValue(const TrackerDirection &v, Budget &b) {
  b.charge(1, 161);
  Value::Object out;
  out.reserve(4);
  out.emplace_back("type", sdkValue(v.type, b));
  out.emplace_back("side", sdkValue(v.side, b));
  out.emplace_back("up", sdkValue(v.up, b));
  out.emplace_back("forward", sdkValue(v.forward, b));
  return Value(std::move(out));
}
inline Value sdkValue(const CalibrationProfile &v, Budget &b) {
  b.charge(1, 155);
  Value::Object out;
  out.reserve(3);
  out.emplace_back("trackerOffsets", sdkArray(v.trackerOffsets, 16, b));
  out.emplace_back("trackerDirections", sdkArray(v.trackerDirections, 16, b));
  out.emplace_back("measurements", sdkArray(v.measurements, 20, b));
  return Value(std::move(out));
}
} // namespace health_codec_manus
