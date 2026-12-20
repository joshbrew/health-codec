#include "health_codec_senseglove/sgcore_backend.hpp"
#include <SenseGlove/Core/BasicHandModel.hpp>
#include <SenseGlove/Core/CustomWaveform.hpp>
#include <SenseGlove/Core/DeviceList.hpp>
#include <SenseGlove/Core/HandPose.hpp>
#include <SenseGlove/Core/Library.hpp>
#include <SenseGlove/Core/Nova2Glove.hpp>
#include <SenseGlove/Core/Nova2GloveSensorData.hpp>
#include <SenseGlove/Core/NovaGlove.hpp>
#include <SenseGlove/Core/NovaGloveInfo.hpp>
#include <SenseGlove/Core/NovaGloveSensorData.hpp>
#include <SenseGlove/Core/Quat.hpp>
#include <SenseGlove/Core/SenseGlove.hpp>
#include <SenseGlove/Core/SenseGloveInfo.hpp>
#include <SenseGlove/Core/SenseGlovePose.hpp>
#include <SenseGlove/Core/SenseGloveSensorData.hpp>
#include <SenseGlove/Core/Vect3D.hpp>
namespace health_codec_senseglove {
namespace {
Vec3 vec(const SGCore::Kinematics::Vect3D &v) {
  return {v.GetX(), v.GetY(), v.GetZ()};
}
Quat quat(const SGCore::Kinematics::Quat &q) {
  return {q.GetX(), q.GetY(), q.GetZ(), q.GetW()};
}
template <class T, class F> auto map(const std::vector<T> &v, F f) {
  using R = decltype(f(std::declval<T>()));
  std::vector<R> r;
  r.reserve(v.size());
  for (const auto &x : v)
    r.push_back(f(x));
  return r;
}
template <class T, class F>
auto grid(const std::vector<std::vector<T>> &v, F f) {
  return map(v, [&](const auto &row) { return map(row, f); });
}
double scalar(float f) { return f; }
std::string modelOf(SGCore::HapticGlove &g) {
  switch (g.GetDeviceType()) {
  case SGCore::EDeviceType::SenseGlove:
    if (dynamic_cast<SGCore::SG::SenseGlove *>(&g))
      return "dk1";
    break;
  case SGCore::EDeviceType::Nova:
    if (dynamic_cast<SGCore::Nova::NovaGlove *>(&g))
      return "nova";
    break;
  case SGCore::EDeviceType::Nova2:
    if (dynamic_cast<SGCore::Nova::Nova2Glove *>(&g))
      return "nova2";
    break;
  default:
    break;
  }
  return {};
}
EffectiveWaveform effective(const SGCore::CustomWaveform &w) {
  EffectiveWaveform e;
  e.amplitude = w.GetAmplitude();
  e.waveType = static_cast<int>(w.GetWaveType());
  e.attack = w.GetAttackTime();
  e.sustain = w.GetSustainTime();
  e.decay = w.GetDecayTime();
  e.frequencyStart = w.GetFrequencyStart();
  e.frequencyEnd = w.GetFrequencyEnd();
  e.frequencySwitchTime = w.GetFrequencySwitchTime();
  e.frequencySwitchFactor = w.GetFrequencySwitchFactor();
  e.repeatAmount = w.GetRepeatAmount();
  e.infinite = w.IsInfinite();
  e.effectTime = w.GetEffectTime();
  e.totalEffectTime = w.GetTotalEffectTime();
  e.frequencyJumps = w.FrequencyJumps();
  return e;
}
SGCore::CustomWaveform buildWave(const Waveform &w) {
  SGCore::CustomWaveform a(static_cast<float>(w.amplitude),
                           static_cast<float>(w.sustain),
                           static_cast<float>(w.frequencyStart));
  a.SetWaveType(static_cast<SGCore::EWaveformType>(w.waveType));
  a.SetAttackTime(static_cast<float>(w.attack));
  a.SetSustainTime(static_cast<float>(w.sustain));
  a.SetDecayTime(static_cast<float>(w.decay));
  a.SetFrequencyStart(static_cast<float>(w.frequencyStart));
  a.SetFrequencyEnd(static_cast<float>(w.frequencyEnd));
  a.SetFrequencySwitchTime(static_cast<float>(w.frequencySwitchTime));
  a.SetFrequencySwitchFactor(static_cast<float>(w.frequencySwitchFactor));
  a.SetRepeatAmount(w.repeatAmount);
  a.SetInfinite(false);
  return a;
}
std::vector<float> levels(const std::vector<double> &v) {
  return map(v, [](double x) { return static_cast<float>(x); });
}
class SgCoreProvider : public Provider {
  RawSensorReader raw_;

public:
  explicit SgCoreProvider(RawSensorReader raw) : raw_(std::move(raw)) {}
  const void *ownerKey() const override {
    static const int sdkIdentity = 0;
    return &sdkIdentity;
  }
  std::vector<Profile> devices() override {
    std::vector<Profile> r;
    for (const auto &g : SGCore::HapticGlove::GetHapticGloves(true)) {
      if (!g)
        continue;
      const auto m = modelOf(*g);
      if (!m.empty())
        r.push_back(SgCoreDevice(g, m, raw_).profile());
    }
    return r;
  }
  std::shared_ptr<Device> acquire(const Selection &s) override {
    std::shared_ptr<Device> found;
    for (const auto &g : SGCore::HapticGlove::GetHapticGloves(true))
      if (g && g->GetDeviceId() == s.deviceId) {
        if (found || modelOf(*g) != s.model ||
            g->IsRight() != (s.hand == "right") || !g->IsConnected())
          throw std::runtime_error("SenseGlove: identity");
        found = std::make_shared<SgCoreDevice>(g, s.model, raw_);
      }
    return found;
  }
};
} // namespace
SgCoreDevice::SgCoreDevice(std::shared_ptr<SGCore::HapticGlove> g,
                           std::string m, RawSensorReader raw)
    : glove_(std::move(g)), model_(std::move(m)), raw_(std::move(raw)) {}
bool SgCoreDevice::connected() { return glove_->IsConnected(); }
Profile SgCoreDevice::profile() {
  Profile p;
  p.model = model_;
  p.handGeometrySerialized = glove_->GetHandGeometry().Serialize();
  if (model_ == "dk1")
    p.gloveInfoSerialized = dynamic_cast<SGCore::SG::SenseGlove &>(*glove_)
                                .GetGloveInfo()
                                .Serialize();
  else if (model_ == "nova")
    p.gloveInfoSerialized = dynamic_cast<SGCore::Nova::NovaGlove &>(*glove_)
                                .GetGloveInfo()
                                .Serialize();
  else if (model_ == "nova2")
    p.gloveInfoSerialized = dynamic_cast<SGCore::Nova::Nova2Glove &>(*glove_)
                                .GetGloveInfo()
                                .Serialize();
  p.deviceId = glove_->GetDeviceId();
  p.isRight = glove_->IsRight();
  p.deviceType = static_cast<int>(glove_->GetDeviceType());
  p.hardwareVersion = glove_->GetHardwareVersion();
  p.firmwareVersion = glove_->GetFirmwareVersion();
  p.subFirmwareVersion = glove_->GetSubFirmwareVersion();
  p.firmwareString = glove_->GetFirmwareString();
  p.address = glove_->GetAddress();
  p.deviceIndex = glove_->GetDeviceIndex();
  p.connectionType = static_cast<int>(glove_->GetConnectionType());
  p.wireless = glove_->IsWireless();
  p.hasBattery = glove_->HasBattery();
  p.sdkVersion = SGCore::Library::Version();
  p.backendVersion = SGCore::Library::BackendVersion();
  p.sgConnectVersion = SGCore::Library::SGConnectVersion();
  p.backendType = static_cast<std::uint32_t>(SGCore::Library::GetBackendType());
  for (int i = 1; i <= 8; i++)
    p.waveformSupport.push_back(
        {i, glove_->SupportsCustomWaveform(
                static_cast<SGCore::EHapticLocation>(i))});
  return p;
}
Frame SgCoreDevice::read() {
  Frame f;
  f.model = model_;
  f.deviceId = glove_->GetDeviceId();
  f.connected = glove_->IsConnected();
  f.packetsReceivedPerSecond = glove_->PacketsPerSecondReceived();
  f.packetsSentPerSecond = glove_->PacketsPerSecondSent();
  f.charging = glove_->IsCharging();
  f.calibrationState = static_cast<int>(glove_->GetCalibrationState());
  f.calibrationInstruction = glove_->GetCalibrationInstruction();
  SGCore::HandPose p;
  f.pose.ok = glove_->GetHandPose(p);
  if (f.pose.ok) {
    Pose o;
    o.isRight = p.IsRight();
    o.jointPositions = grid(p.GetJointPositions(), vec);
    o.jointRotations = grid(p.GetJointRotations(), quat);
    o.handAngles = grid(p.GetHandAngles(), vec);
    o.normalizedFlexion = map(p.GetNormalizedFlexion(false), scalar);
    o.serialized = p.Serialize();
    f.pose.value = std::move(o);
  }
  SGCore::Kinematics::Quat q;
  f.imu.ok = glove_->GetImuRotation(q);
  if (f.imu.ok)
    f.imu.value = quat(q);
  float battery = -1;
  f.battery.ok = glove_->GetBatteryLevel(battery);
  if (f.battery.ok)
    f.battery.value = battery;
  if (model_ == "dk1") {
    SGCore::SG::SenseGloveSensorData s;
    f.sensors.ok =
        dynamic_cast<SGCore::SG::SenseGlove &>(*glove_).GetSensorData(s);
    if (f.sensors.ok) {
      Dk1Sensors o;
      o.parsedValues = s.GetParsedValues();
      o.imuParsed = s.IsImuParsed();
      o.imuRotation = quat(s.GetImuRotation());
      o.text = s.ToString();
      o.sensorAngles = grid(s.GetSensorAngles(), scalar);
      o.angleSequence = map(s.GetAngleSequence(), scalar);
      o.serialized = s.Serialize();
      f.sensors.value = std::move(o);
    }
  } else if (model_ == "nova") {
    SGCore::Nova::NovaGloveSensorData s;
    f.sensors.ok =
        dynamic_cast<SGCore::Nova::NovaGlove &>(*glove_).GetSensorData(s);
    if (f.sensors.ok) {
      NovaSensors o;
      o.parsedValues = s.GetParsedValues();
      o.imuParsed = s.IsImuParsed();
      o.imuRotation = quat(s.GetImuRotation());
      o.text = s.ToString();
      o.sensorState = static_cast<int>(s.GetSensorState());
      o.sensorValues = map(s.GetSensorValues(), vec);
      o.batteryLevel = s.GetBatteryLevel();
      o.charging = s.IsCharging();
      o.serialized = s.Serialize();
      f.sensors.value = std::move(o);
    }
  } else if (model_ == "nova2") {
    SGCore::Nova::Nova2GloveSensorData s;
    f.sensors.ok =
        dynamic_cast<SGCore::Nova::Nova2Glove &>(*glove_).GetSensorData(s);
    if (f.sensors.ok) {
      Nova2Sensors o;
      o.parsedValues = s.GetParsedValues();
      o.imuParsed = s.IsImuParsed();
      o.imuRotation = quat(s.GetImuRotation());
      o.text = s.ToString();
      o.sensorState = static_cast<int>(s.GetSensorState());
      o.sensorValues = grid(s.GetSensorValues(), vec);
      o.batteryLevel = s.GetBatteryLevel();
      o.charging = s.IsCharging();
      f.sensors.value = std::move(o);
    }
  }
  if (raw_) {
    f.rawSensor = raw_(*glove_);
    if ((!f.rawSensor.ok && f.rawSensor.value) ||
        (f.rawSensor.ok && !f.rawSensor.value) ||
        (f.rawSensor.value && f.rawSensor.value->size() > 1048576))
      throw std::runtime_error("SenseGlove: raw-reader-contract");
  }
  if (model_ == "dk1") {
    SGCore::SG::SenseGlovePose exoskeleton;
    f.glovePose.ok =
        dynamic_cast<SGCore::SG::SenseGlove &>(*glove_).GetGlovePose(
            exoskeleton);
    if (f.glovePose.ok) {
      Dk1Pose o;
      o.isRight = exoskeleton.IsRight();
      o.jointPositions = grid(exoskeleton.GetJointPositions(), vec);
      o.jointRotations = grid(exoskeleton.GetJointRotations(), quat);
      o.gloveAngles = grid(exoskeleton.GetGloveAngles(), vec);
      o.thimblePositions = map(exoskeleton.GetThimblePositions(), vec);
      o.thimbleRotations = map(exoskeleton.GetThimbleRotations(), quat);
      o.totalGloveAngles = map(exoskeleton.GetTotalGloveAngles(), vec);
      o.serialized = exoskeleton.Serialize();
      f.glovePose.value = std::move(o);
    }
  } else {
    std::vector<float> values;
    f.normalizedInput.ok =
        model_ == "nova" ? dynamic_cast<SGCore::Nova::NovaGlove &>(*glove_)
                               .GetNormalizedInput(values)
                         : dynamic_cast<SGCore::Nova::Nova2Glove &>(*glove_)
                               .GetNormalizedInput(values);
    if (f.normalizedInput.ok)
      f.normalizedInput.value = map(values, scalar);
  }
  return f;
}
Stop SgCoreDevice::stop() {
  Stop s;
  s.connectedBefore = glove_->IsConnected();
  glove_->StopHaptics();
  s.stopCalled = true;
  s.sendResult = glove_->SendHaptics();
  s.connectedAfter = glove_->IsConnected();
  if (s.confirmed())
    s.outcome = "sdk-stop-dispatched";
  return s;
}
Receipt SgCoreDevice::output(const Output &o, const Guard &guard) {
  Receipt r;
  r.replaced = stop();
  if (!r.replaced.confirmed())
    return r;
  guard();
  bool accepted = true;
  if (o.forceLevels) {
    guard();
    r.forceQueued = glove_->QueueForceFeedbackLevels(levels(*o.forceLevels));
    accepted = accepted && *r.forceQueued;
  }
  if (o.vibrationLevels) {
    guard();
    r.vibrationQueued = glove_->QueueVibroLevels(levels(*o.vibrationLevels));
    accepted = accepted && *r.vibrationQueued;
  }
  if (o.squeezeLevel) {
    guard();
    auto *g = dynamic_cast<SGCore::Nova::Nova2Glove *>(glove_.get());
    r.squeezeQueued =
        g && g->QueueSqueezeLevel(static_cast<float>(*o.squeezeLevel));
    accepted = accepted && *r.squeezeQueued;
  }
  if (accepted && (o.forceLevels || o.vibrationLevels || o.squeezeLevel)) {
    guard();
    r.sendResult = glove_->SendHaptics();
    accepted = *r.sendResult;
  }
  for (const auto &w : o.waveforms) {
    if (!accepted)
      break;
    guard();
    auto a = buildWave(w.waveform);
    guard();
    const bool sent = glove_->SendCustomWaveform(
        a, static_cast<SGCore::EHapticLocation>(w.location));
    r.waveforms.push_back({w.location, sent, effective(a)});
    accepted = accepted && sent;
  }
  r.accepted = accepted;
  if (!accepted)
    r.rollback = stop();
  return r;
}
void SgCoreDevice::calibration(const std::string &action) {
  if (action == "reset")
    glove_->ResetCalibration();
  else if (action == "end")
    glove_->EndCalibration();
  else if (action == "load-profile")
    glove_->TryLoadProfile();
  else
    throw std::runtime_error("SenseGlove: input");
}
bool SgCoreDevice::sensorMode(const std::string &mode) {
  auto *g = dynamic_cast<SGCore::Nova::Nova2Glove *>(glove_.get());
  if (!g)
    throw std::runtime_error("SenseGlove: unsupported");
  if (mode == "raw")
    return g->SendRawData();
  if (mode == "normalized")
    return g->SendNormalizedData();
  throw std::runtime_error("SenseGlove: input");
}
std::shared_ptr<Provider> makeSgCoreProvider(RawSensorReader raw) {
  return std::make_shared<SgCoreProvider>(std::move(raw));
}
} // namespace health_codec_senseglove
