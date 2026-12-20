#pragma once
#include "service.hpp"
#include <SenseGlove/Core/HapticGlove.hpp>
namespace health_codec_senseglove {
// Optional application-owned raw packet source. The published SGDevice IPC
// address is protected, so this adapter never guesses it or calls unbounded
// SGConnect char-buffer APIs.
using RawSensorReader = std::function<Value<std::vector<std::uint8_t>>(
    const SGCore::HapticGlove &)>;
class SgCoreDevice final : public Device {
  std::shared_ptr<SGCore::HapticGlove> glove_;
  std::string model_;
  RawSensorReader raw_;

public:
  SgCoreDevice(std::shared_ptr<SGCore::HapticGlove>, std::string model,
               RawSensorReader);
  Profile profile() override;
  Frame read() override;
  bool connected() override;
  Stop stop() override;
  Receipt output(const Output &, const Guard &) override;
  void calibration(const std::string &) override;
  bool sensorMode(const std::string &) override;
  // Original SDK object for trusted withNative callbacks on the owner worker
  // only.
  SGCore::HapticGlove &native() { return *glove_; }
};
std::shared_ptr<Provider> makeSgCoreProvider(RawSensorReader raw = {});
} // namespace health_codec_senseglove
