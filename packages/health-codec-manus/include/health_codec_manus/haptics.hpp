#pragma once
#include <array>
#include <chrono>
#include <cstdint>
#include <optional>
#include <string>
#include <vector>
namespace health_codec_manus {
struct GloveAuthorization {
  std::uint32_t id = 0, dongleID = 0, netDeviceID = 0;
  std::int32_t familyType = 0, side = 0;
};
// Host-owned policy,never enabled by model discovery or a data subscription.
struct HapticsPolicy {
  bool exclusiveActuators = false;
  std::vector<GloveAuthorization> gloves;
  std::uint32_t maxHoldMs = 1000;
  float maxPower = 1;
};
struct VibrationRequest {
  std::uint32_t gloveId = 0, holdMs = 0;
  std::array<float, 5> powers{}; // thumb,index,middle,ring,pinky
};
struct StopReceipt {
  std::uint32_t gloveId = 0;
  std::uint64_t cueId = 0;
  std::string reason, outcome = "idle";
  bool attempted = false, identityVerified = false;
  std::optional<std::int32_t> lookupCode, sdkCode;
  std::string physicalConfirmation = "not-reported";
};
struct VibrationReceipt {
  std::uint32_t gloveId = 0;
  std::uint64_t cueId = 0, expiresMonotonicNs = 0;
  std::int32_t sdkCode = 0;
  bool accepted = false;
  std::array<float, 5> powers{};
  std::optional<StopReceipt> replaced;
  std::string physicalConfirmation = "not-reported";
};
struct ActiveVibration {
  std::uint32_t gloveId = 0;
  std::uint64_t cueId = 0, expiresMonotonicNs = 0;
  bool uncertain = false;
};
struct HapticsStatus {
  bool enabled = false, quarantined = false;
  std::vector<ActiveVibration> active;
  // At most one last stop per policy glove;no unbounded history.
  std::vector<StopReceipt> lastStops;
};
} // namespace health_codec_manus
