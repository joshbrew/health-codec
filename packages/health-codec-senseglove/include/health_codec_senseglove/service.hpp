#pragma once
#include <array>
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <deque>
#include <functional>
#include <future>
#include <map>
#include <memory>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <thread>
#include <type_traits>
#include <variant>
#include <vector>

// Original transport-neutral DTOs. Field spelling matches the health-codec
// typed request tree.
namespace health_codec_senseglove {
struct Vec3 {
  double x = 0, y = 0, z = 0;
};
struct Quat {
  double x = 0, y = 0, z = 0, w = 1;
};
template <class T> struct Value {
  bool ok = false;
  std::optional<T> value;
};
struct Pose {
  bool isRight = false;
  std::vector<std::vector<Vec3>> jointPositions, handAngles;
  std::vector<std::vector<Quat>> jointRotations;
  std::vector<double> normalizedFlexion;
  std::string serialized;
};
struct SensorBase {

  int parsedValues = 0;
  bool imuParsed = false;
  Quat imuRotation;
  std::string text;
};
struct Dk1Pose {
  bool isRight = false;
  std::vector<std::vector<Vec3>> jointPositions, gloveAngles;
  std::vector<std::vector<Quat>> jointRotations;
  std::vector<Vec3> thimblePositions, totalGloveAngles;
  std::vector<Quat> thimbleRotations;
  std::string serialized;
};
struct Dk1Sensors : SensorBase {
  std::string model = "dk1";
  std::vector<std::vector<double>> sensorAngles;
  std::vector<double> angleSequence;
  std::string serialized;
};
struct NovaSensors : SensorBase {
  std::string model = "nova";
  int sensorState = 0;
  std::vector<Vec3> sensorValues;
  double batteryLevel = -1;
  bool charging = false;
  std::string serialized;
};
struct Nova2Sensors : SensorBase {
  std::string model = "nova2";
  int sensorState = 0;
  std::vector<std::vector<Vec3>> sensorValues;
  double batteryLevel = -1;
  bool charging = false;
};
using Sensors = std::variant<Dk1Sensors, NovaSensors, Nova2Sensors>;
struct Support {
  int location = 0;
  bool supported = false;
};
struct Profile {
  std::string model, deviceId, hardwareVersion, firmwareString, address,
      sdkVersion, backendVersion, sgConnectVersion;
  std::nullptr_t ipcAddress = nullptr;
  bool isRight = false, wireless = false, hasBattery = false;
  int deviceType = 0, firmwareVersion = 0, subFirmwareVersion = 0,
      deviceIndex = 0, connectionType = 0;
  std::uint32_t backendType = 0;
  std::vector<Support> waveformSupport;
  std::string gloveInfoSerialized, handGeometrySerialized;
};
struct Stop;
struct Frame {
  std::string model, deviceId;
  bool connected = false;
  double hostTimeMs = 0;
  int packetsReceivedPerSecond = 0, packetsSentPerSecond = 0,
      calibrationState = 0;
  bool charging = false;
  std::string calibrationInstruction;
  Value<Pose> pose;
  Value<Quat> imu;
  Value<Sensors> sensors;
  Value<Dk1Pose> glovePose;
  Value<std::vector<double>> normalizedInput;
  Value<std::vector<std::uint8_t>> rawSensor;
  Value<double> battery;
  std::shared_ptr<Stop> lastStop;
  std::optional<std::string> lastStopReason;
};
struct Waveform {
  double amplitude = 0, attack = 0, sustain = .1, decay = 0,
         frequencyStart = 170, frequencyEnd = 170, frequencySwitchTime = 0,
         frequencySwitchFactor = 1;
  int waveType = 1, repeatAmount = 1;
};
struct AtWaveform {
  int location = 0;
  Waveform waveform;
};
struct Output {
  int holdMs = 0;
  std::optional<std::vector<double>> forceLevels, vibrationLevels;
  std::optional<double> squeezeLevel;
  std::vector<AtWaveform> waveforms;
};
struct EffectiveWaveform : Waveform {
  bool infinite = false;
  double effectTime = 0, totalEffectTime = 0;
  bool frequencyJumps = false;
};
struct WaveformResult {
  int location = 0;
  bool sent = false;
  EffectiveWaveform effective;
};
struct Stop {
  bool stopCalled = false, sendResult = false, connectedBefore = false,
       connectedAfter = false;
  std::string outcome = "unconfirmed";
  bool confirmed() const {
    return stopCalled && sendResult && connectedBefore && connectedAfter;
  }
};
struct Receipt {
  bool accepted = false;
  Stop replaced;
  std::optional<bool> forceQueued, vibrationQueued, squeezeQueued, sendResult;
  std::vector<WaveformResult> waveforms;
  std::optional<Stop> rollback;
  std::string physicalOutput = "unknown";
};
struct Selection {
  std::string deviceId, hand, model;
};
struct OpenRequest : Selection {
  int maxHoldMs = 5000, idleTimeoutMs = 15000;
  double expiresAtMs = 0;
};
struct Opened {
  std::string session;
  Profile profile;
  int maxHoldMs = 0, idleTimeoutMs = 0;
  bool nativeWatchdog = true;
};
struct Closed {
  bool released = false, possibleOutput = false;
  std::optional<Stop> stop;
};
using Guard = std::function<void()>;
class Device {
public:
  virtual ~Device() = default;
  virtual Profile profile() = 0;
  virtual Frame read() = 0;
  virtual bool connected() = 0;
  virtual Stop stop() = 0;
  // Must check guard before every SDK operation that queues or sends positive
  // output.
  virtual Receipt output(const Output &, const Guard &) = 0;
  virtual void calibration(const std::string &) = 0;
  virtual bool sensorMode(const std::string &) = 0;
};
class Provider {
public:
  virtual ~Provider() = default;
  virtual const void *ownerKey() const { return this; }
  virtual std::vector<Profile> devices() = 0;
  virtual std::shared_ptr<Device> acquire(const Selection &) = 0;
};
void validate_output(const Output &, const Profile &, int maxHoldMs);
/** One native owner worker for all selected gloves. No poll while idle. SDK
 * calls occur only there. Native transport authenticates callers, scopes
 * tokens, preserves DTO types, and calls revoke() on receiver/app loss. Supply
 * a fresh cryptographically random 32..128 character nonce per service.
 * Destructor joins the worker: a hung vendor SDK cannot be forcibly interrupted
 * safely.
 */
class Service {
  using Clock = std::chrono::steady_clock;
  struct Session {
    std::string token, id;
    std::shared_ptr<Device> device;
    Profile profile;
    int maxHoldMs = 0, idleTimeoutMs = 0;
    std::atomic<bool> revoked{false};
    bool dirty = false;
    Clock::time_point idleUntil, outputUntil = Clock::time_point::max();
    std::promise<Closed> promise;
    std::shared_future<Closed> closed = promise.get_future().share();
    std::shared_ptr<Stop> lastStop;
    std::optional<std::string> lastStopReason;
  };
  struct Job {
    std::function<void()> work;
  };
  std::shared_ptr<Provider> provider_;
  std::string nonce_;
  std::uint64_t serial_ = 0;
  std::mutex mutex_;
  std::condition_variable wake_;
  std::deque<Job> jobs_;
  std::map<std::string, std::shared_ptr<Session>> sessions_;
  std::map<std::string, Closed> closed_;
  std::thread worker_;
  std::atomic<bool> quitting_{false};
  void loop();
  void sweep();
  Closed cleanup(const std::shared_ptr<Session> &);
  std::shared_ptr<Session> session(const std::string &);
  void guard(const std::shared_ptr<Session> &, double expiresAtMs);
  template <class F> auto enqueue(F fn) -> std::future<decltype(fn())> {
    using R = decltype(fn());
    auto promise = std::make_shared<std::promise<R>>();
    auto future = promise->get_future();
    std::lock_guard<std::mutex> lock(mutex_);
    if (std::this_thread::get_id() == worker_.get_id() || quitting_ ||
        jobs_.size() >= 64) {
      promise->set_exception(std::make_exception_ptr(
          std::runtime_error("SenseGlove: busy/reentry")));
      return future;
    }
    jobs_.push_back({[promise, fn = std::move(fn)]() mutable {
      try {
        if constexpr (std::is_void_v<R>) {
          fn();
          promise->set_value();
        } else
          promise->set_value(fn());
      } catch (...) {
        promise->set_exception(std::current_exception());
      }
    }});
    wake_.notify_one();
    return future;
  }

public:
  Service(std::shared_ptr<Provider>, std::string nonce);
  Service(const Service &) = delete;
  Service &operator=(const Service &) = delete;
  ~Service();
  std::future<std::vector<Profile>> devices();
  std::future<Opened> open(OpenRequest);
  std::future<Frame> read(std::string token);
  std::future<Receipt> output(std::string token, Output, double expiresAtMs);
  std::future<Stop> stop(std::string token);
  // Reserved cleanup, independent of ordinary queue credits. Revocation is
  // immediate and thread-safe.
  std::shared_future<Closed> close(std::string token);
  void revoke(const std::string &token);
  void revokeAll();
  std::future<void> calibration(std::string token, std::string action,
                                double expiresAtMs);
  std::future<bool> sensorMode(std::string token, std::string mode,
                               double expiresAtMs);
  /** Trusted app extension on the same SDK worker. Bind a fixed callback to an
   * authorized RPC method, never deserialize executable callbacks or expose an
   * arbitrary mayOutput flag to remote callers. A positive native extension
   * must declare a finite hold and check guard before each SDK send.
   */
  template <class F>
  auto withNative(std::string token, bool mayOutput, int holdMs, double expires,
                  F fn) -> std::future<decltype(fn(std::declval<Device &>(),
                                                   std::declval<Guard>()))> {
    return enqueue([this, token = std::move(token), mayOutput, holdMs, expires,
                    fn = std::move(fn)]() mutable {
      const auto s = session(token);
      guard(s, expires);
      if (mayOutput) {
        if (holdMs < 1 || holdMs > s->maxHoldMs)
          throw std::runtime_error("SenseGlove: input");
        s->dirty = true;
        s->outputUntil = Clock::now() + std::chrono::milliseconds(holdMs);
      }
      s->idleUntil = Clock::now() + std::chrono::milliseconds(s->idleTimeoutMs);
      try {
        return fn(*s->device, [this, s, expires] { guard(s, expires); });
      } catch (...) {
        if (mayOutput) {
          s->revoked = true;
          cleanup(s);
        }
        throw;
      }
    });
  }
};
} // namespace health_codec_senseglove
