#include "health_codec_manus/wire.hpp"
#include <charconv>
#include <cmath>
#include <limits>
#include <set>
#include <string_view>
namespace health_codec_manus {
namespace {
class Writer {
  WireLimits limit;
  std::vector<std::string> nodes;
  std::size_t atoms = 0, totalNodeBytes = 0;
  void append(std::string &target, std::string_view text) {
    if (target.size() > limit.maxBytes ||
        text.size() > limit.maxBytes - target.size())
      throw Error("capacity");
    target.append(text);
  }
  std::string quote(const std::string &value) {
    if (value.size() > limit.maxBytes)
      throw Error("capacity");
    if (!validUtf8(value.data(), value.size()))
      throw Error("format");
    std::string out = "\"";
    static const char hex[] = "0123456789abcdef";
    for (unsigned char c : value) {
      if (c == '"')
        append(out, "\\\"");
      else if (c == '\\')
        append(out, "\\\\");
      else if (c < 32) {
        char esc[] = {'\\', 'u', '0', '0', hex[c >> 4], hex[c & 15]};
        append(out, std::string_view(esc, 6));
      } else {
        char byte = static_cast<char>(c);
        append(out, std::string_view(&byte, 1));
      }
    }
    append(out, "\"");
    return out;
  }
  std::string tagged(const char *kind, const std::string &value) {
    return std::string("{\"s\":\"") + kind + "\",\"v\":" + quote(value) + "}";
  }
  std::string binary(const Value::Bytes &bytes) {
    static const char alphabet[] =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    if (bytes.size() > limit.maxBytes / 4 * 3)
      throw Error("capacity");
    std::string out;
    out.reserve((bytes.size() + 2) / 3 * 4);
    for (std::size_t i = 0; i < bytes.size(); i += 3) {
      auto a = bytes[i];
      const bool second = i + 1 < bytes.size(), third = i + 2 < bytes.size();
      auto b = second ? bytes[i + 1] : 0, c = third ? bytes[i + 2] : 0;
      out.push_back(alphabet[a >> 2]);
      out.push_back(alphabet[((a & 3) << 4) | (b >> 4)]);
      out.push_back(second ? alphabet[((b & 15) << 2) | (c >> 6)] : '=');
      out.push_back(third ? alphabet[c & 63] : '=');
    }
    return out;
  }
  std::string atom(const Value &value, std::size_t depth) {
    if (depth > limit.maxDepth || ++atoms > limit.maxNodes * 8)
      throw Error("capacity");
    return std::visit(
        [&](const auto &v) -> std::string {
          using T = std::decay_t<decltype(v)>;
          if constexpr (std::is_same_v<T, std::nullptr_t>)
            return "null";
          else if constexpr (std::is_same_v<T, bool>)
            return v ? "true" : "false";
          else if constexpr (std::is_same_v<T, std::uint64_t>)
            return tagged("bigint", std::to_string(v));
          else if constexpr (std::is_same_v<T, std::int64_t>) {
            if (v > 9007199254740991LL || v < -9007199254740991LL)
              return tagged("bigint", std::to_string(v));
            return std::to_string(v);
          } else if constexpr (std::is_same_v<T, double>) {
            if (std::isnan(v))
              return tagged("number", "NaN");
            if (std::isinf(v))
              return tagged("number", v < 0 ? "-Infinity" : "Infinity");
            if (v == 0 && std::signbit(v))
              return tagged("number", "-0");
            char buffer[64];
            auto result = std::to_chars(
                buffer, buffer + sizeof(buffer), v, std::chars_format::general,
                std::numeric_limits<double>::max_digits10);
            if (result.ec != std::errc{})
              throw Error("format");
            return std::string(buffer, result.ptr);
          } else if constexpr (std::is_same_v<T, std::string>)
            return quote(v);
          else {
            if (nodes.size() >= limit.maxNodes)
              throw Error("capacity");
            auto index = nodes.size();
            nodes.emplace_back();
            std::string node;
            if constexpr (std::is_same_v<T, Value::Bytes>) {
              node = "{\"t\":\"typed\",\"f\":\"u8\",\"v\":";
              append(node, quote(binary(v)));
              append(node, "}");
            } else if constexpr (std::is_same_v<T, Value::Array>) {
              node = "{\"t\":\"array\",\"v\":[";
              for (std::size_t i = 0; i < v.size(); i++) {
                if (i)
                  append(node, ",");
                append(node, atom(v[i], depth + 1));
              }
              append(node, "]}");
            } else {
              node = "{\"t\":\"object\",\"p\":0,\"v\":[";
              std::set<std::string_view> keys;
              for (std::size_t i = 0; i < v.size(); i++) {
                if (!keys.insert(v[i].first).second)
                  throw Error("format");
                if (i)
                  append(node, ",");
                append(node, "[");
                append(node, quote(v[i].first));
                append(node, ",");
                append(node, atom(v[i].second, depth + 1));
                append(node, "]");
              }
              append(node, "]}");
            }
            if (node.size() > limit.maxBytes - totalNodeBytes)
              throw Error("capacity");
            totalNodeBytes += node.size();
            nodes[index] = std::move(node);
            return "{\"r\":" + std::to_string(index) + "}";
          }
        },
        value.data);
  }

public:
  explicit Writer(WireLimits l) : limit(l) {
    if (!l.maxBytes || l.maxBytes > 67108864 || !l.maxNodes ||
        l.maxNodes > 1000000 || !l.maxDepth || l.maxDepth > 128)
      throw Error("input");
  }
  std::string encode(const Value &value) {
    auto root = atom(value, 0);
    std::string out = "{\"version\":1,\"root\":";
    append(out, root);
    append(out, ",\"nodes\":[");
    for (std::size_t i = 0; i < nodes.size(); i++) {
      if (i)
        append(out, ",");
      append(out, nodes[i]);
    }
    append(out, "]}");
    return out;
  }
};
} // namespace
std::string encodeHealthWire(const Value &value, WireLimits limits) {
  return Writer(limits).encode(value);
}
Value recordValue(Record record) {
  Value::Object out;
  out.reserve(4);
  out.emplace_back("stream", Value(std::string(streamName(record.stream))));
  out.emplace_back("sequence",
                   Value(static_cast<std::int64_t>(record.sequence)));
  out.emplace_back("receivedMonotonicNs", Value(record.receivedMonotonicNs));
  out.emplace_back("payload", std::move(record.payload));
  return Value(std::move(out));
}
Value connectionValue(ConnectionInfo info) {
  Value::Object out;
  out.reserve(5);
  out.emplace_back("sdkVersion", Value(std::move(info.sdkVersion)));
  out.emplace_back("coreVersion", Value(std::move(info.coreVersion)));
  out.emplace_back("sessionId",
                   Value(static_cast<std::int64_t>(info.sessionId)));
  out.emplace_back("compatible", Value(info.compatible));
  out.emplace_back("host", std::move(info.host.native));
  return Value(std::move(out));
}
Value closedValue(Closed receipt) {
  Value::Object out{
      {"forced", Value(receipt.forced)},
      {"initialized", Value(receipt.initialized)},
      {"callbacksDrained", Value(receipt.callbacksDrained)},
      {"disconnectAttempted", Value(receipt.disconnectAttempted)},
      {"shutdownAttempted", Value(receipt.shutdownAttempted)},
      {"physicalConfirmation", Value(std::move(receipt.physicalConfirmation))}};
  if (receipt.initializeCode)
    out.emplace_back("initializeCode",
                     Value(static_cast<std::int64_t>(*receipt.initializeCode)));
  if (receipt.disconnectCode)
    out.emplace_back("disconnectCode",
                     Value(static_cast<std::int64_t>(*receipt.disconnectCode)));
  if (receipt.shutdownCode)
    out.emplace_back("shutdownCode",
                     Value(static_cast<std::int64_t>(*receipt.shutdownCode)));
  if (receipt.lastDisconnect)
    out.emplace_back("lastDisconnect", std::move(*receipt.lastDisconnect));
  if (receipt.haptics)
    out.emplace_back("haptics", hapticsValue(std::move(*receipt.haptics)));
  return Value(std::move(out));
}
Value stopValue(StopReceipt receipt) {
  Value::Object out{
      {"gloveId", Value(static_cast<std::int64_t>(receipt.gloveId))},
      {"cueId", Value(receipt.cueId)},
      {"reason", Value(std::move(receipt.reason))},
      {"outcome", Value(std::move(receipt.outcome))},
      {"attempted", Value(receipt.attempted)},
      {"identityVerified", Value(receipt.identityVerified)},
      {"physicalConfirmation", Value(std::move(receipt.physicalConfirmation))}};
  if (receipt.lookupCode)
    out.emplace_back("lookupCode",
                     Value(static_cast<std::int64_t>(*receipt.lookupCode)));
  if (receipt.sdkCode)
    out.emplace_back("sdkCode",
                     Value(static_cast<std::int64_t>(*receipt.sdkCode)));
  return Value(std::move(out));
}
Value vibrationValue(VibrationReceipt receipt) {
  Value::Array powers;
  for (auto p : receipt.powers)
    powers.emplace_back(static_cast<double>(p));
  Value::Object out{
      {"gloveId", Value(static_cast<std::int64_t>(receipt.gloveId))},
      {"cueId", Value(receipt.cueId)},
      {"expiresMonotonicNs", Value(receipt.expiresMonotonicNs)},
      {"sdkCode", Value(static_cast<std::int64_t>(receipt.sdkCode))},
      {"accepted", Value(receipt.accepted)},
      {"physicalConfirmation", Value(std::move(receipt.physicalConfirmation))}};
  if (receipt.replaced)
    out.emplace_back("replaced", stopValue(std::move(*receipt.replaced)));
  out.emplace_back("powers", Value(std::move(powers)));
  return Value(std::move(out));
}
Value hapticsValue(HapticsStatus status) {
  Value::Array active, stops;
  active.reserve(status.active.size());
  stops.reserve(status.lastStops.size());
  for (const auto &a : status.active)
    active.emplace_back(
        Value::Object{{"gloveId", Value(static_cast<std::int64_t>(a.gloveId))},
                      {"cueId", Value(a.cueId)},
                      {"expiresMonotonicNs", Value(a.expiresMonotonicNs)},
                      {"uncertain", Value(a.uncertain)}});
  for (auto &s : status.lastStops)
    stops.push_back(stopValue(std::move(s)));
  Value::Object out{{"enabled", Value(status.enabled)},
                    {"quarantined", Value(status.quarantined)}};
  out.emplace_back("active", Value(std::move(active)));
  out.emplace_back("lastStops", Value(std::move(stops)));
  return Value(std::move(out));
}
} // namespace health_codec_manus
