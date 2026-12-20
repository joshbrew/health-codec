#pragma once
#include "service.hpp"
#include "value.hpp"
namespace health_codec_manus {
struct WireLimits {
  std::size_t maxBytes = 8388608, maxNodes = 100000, maxDepth = 64;
};
// Writer for the existing health-codec/rpc/wire version1 envelope. No second
// native wire format or SDK packet framing. Host chooses/authenticates
// transport.
std::string encodeHealthWire(const Value &, WireLimits = {});
// Bounded tree/uint64 subset of canonical wire v1 for gateway requests.
// Object/array nodes and scalar atoms only;SDK pointers/buffers/executable values never enter requests.
Value decodeHealthWireRequest(const std::string &, WireLimits = {1048576,4096,32});
Value recordValue(Record);
Value connectionValue(ConnectionInfo);
Value closedValue(Closed);
Value vibrationValue(VibrationReceipt);
Value stopValue(StopReceipt);
Value hapticsValue(HapticsStatus);
} // namespace health_codec_manus
