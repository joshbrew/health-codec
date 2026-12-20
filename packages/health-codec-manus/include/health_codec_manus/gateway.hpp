#pragma once
#include "wire.hpp"
namespace health_codec_manus {
namespace input {
const Value::Object &object(const Value &);
const Value::Array &array(const Value &);
const Value &field(const Value &, const char *);
const Value *optional(const Value &, const char *);
void keys(const Value &, std::initializer_list<const char *>);
std::int64_t integer(const Value &, std::int64_t min, std::int64_t max);
double number(const Value &);
bool boolean(const Value &);
std::string text(const Value &, std::size_t max = 4096);
std::uint64_t intent(const Value &);
} // namespace input
struct GatewayContext {
  std::shared_ptr<Backend> backend;
  std::shared_ptr<RecordQueue> records;
  std::optional<Host> host;
  std::vector<Stream> streams;
  std::optional<HapticsPolicy> haptics;
};
// One private inherited stdio pipe,4-byte LE length + canonical health-wire v1.
// Never opens a listener or loads an SDK on its own. Factory is trusted
// compiled code.
int runGateway(std::function<GatewayContext(const Value &)>,
               std::function<void()> afterOpen = {});
} // namespace health_codec_manus
