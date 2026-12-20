#pragma once
#include "sdk_api.hpp"
#include "service.hpp"
#include <array>
namespace health_codec_manus {
enum class Mode { remote, integrated };
struct Vuh {
  std::int32_t view = 0, up = 0, handedness = 0;
  float unitScale = 0;
};
struct Directions {
  std::int32_t x = 0, y = 0, z = 0;
  float unitScale = 0;
};
struct SdkOptions {
  // The SDK and all raw records in its endpoint are host-owned. No per-glove
  // privacy or physical ownership is inferred from these explicit attestations.
  bool exclusiveSdk = false, endpointRawAccess = false;
  Mode mode = Mode::remote;
  std::variant<Vuh, Directions> coordinates;
  bool useWorldCoordinates = false;
  // Exact SDK-reported string from the app's installed SDK build. No prefix
  // match.
  std::string expectedSdkVersion;
  // Remote connections must match one complete hostName/IP pair;discovery
  // grants no connection authority. Integrated connects to its explicit empty
  // SDK host.
  std::vector<std::pair<std::string, std::string>> allowedHosts;
  bool allowNetworkDiscovery = false;
  std::uint32_t maxDiscoverySeconds = 5;
  std::vector<Stream> streams;
  // Required in Integrated mode,not changed implicitly in Remote mode.
  std::optional<bool> autoUserAssignment;
  std::optional<std::string> settingsLocation, logLocation;
  bool includeGestureNames = false, includeRawNodeInfo = false;
  std::size_t maxNodesPerSkeleton = 512, maxGesturesPerSet = 4096,
              maxGestureSets = 48, maxLogBytes = 16384;
  std::chrono::milliseconds callbackDrainTimeout{1000};
  std::optional<HapticsPolicy> haptics;
};
struct SdkStats {
  std::uint64_t callbacks = 0, preReadySkipped = 0, lateCallbacks = 0;
  std::size_t callbacksInFlight = 0;
  bool ready = false, revoked = false;
};
class SdkBackend final : public Backend {
  struct State;
  std::shared_ptr<State> state_;
  void owner() const;

public:
  SdkBackend(SdkApi, SdkOptions, std::shared_ptr<RecordQueue>);
  ~SdkBackend() override;
  void initialize(const Guard &) override;
  std::vector<Host> discover(std::uint32_t, bool, const Guard &) override;
  ConnectionInfo connect(std::optional<Host>, Clock::time_point,
                         const Guard &) override;
  void revoke() noexcept override;
  Closed close() noexcept override;
  SdkStats stats() const;
  bool outputActive() const noexcept override;
  bool outputEnabled() const noexcept override;
  bool outputPermitted(std::uint32_t) const noexcept override;
  std::optional<Clock::time_point> outputExpiry() const noexcept override;
  void maintainOutput() override;
  VibrationReceipt vibrate(VibrationRequest, Clock::time_point,
                           const Guard &) override;
  StopReceipt stop(std::uint32_t, const char *) override;
  HapticsStatus outputStatus() const override;
  // All135 exact native functions remain available to trusted onOwner
  // extensions. Null optional pointers stay null;no fallback or implicit
  // positive writes.
  const SdkApi &api() const;
};
} // namespace health_codec_manus
