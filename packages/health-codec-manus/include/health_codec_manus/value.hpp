#pragma once
#include <cstddef>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <utility>
#include <variant>
#include <vector>
namespace health_codec_manus {
// uint64 is distinct: transports must preserve it as JS bigint. Native <=32-bit
// integers use int64's storage but remain exactly representable as JS numbers.
struct Value {
  using Array = std::vector<Value>;
  using Object = std::vector<std::pair<std::string, Value>>;
  using Bytes = std::vector<std::uint8_t>;
  std::variant<std::nullptr_t, bool, std::int64_t, std::uint64_t, double,
               std::string, Array, Object, Bytes>
      data = nullptr;
  Value() = default;
  template <class T> explicit Value(T v) : data(std::move(v)) {}
};
struct Error : std::runtime_error {
  std::string code, operation;
  std::int32_t sdkCode = 0;
  bool fatal = false;
  explicit Error(std::string c, bool terminal = false, std::string op = {},
                 std::int32_t sdk = 0)
      : std::runtime_error("MANUS: " + c), code(std::move(c)),
        operation(std::move(op)), sdkCode(sdk), fatal(terminal) {}
};
struct Budget {
  std::size_t maxBytes = 2097152, maxValues = 100000, bytes = 0, values = 0;
  void charge(std::size_t n = 1, std::size_t b = 16) {
    if (n > maxValues - values || b > maxBytes - bytes)
      throw Error("capacity", true);
    values += n;
    bytes += b;
  }
};
bool validUtf8(const char *, std::size_t) noexcept;
} // namespace health_codec_manus
