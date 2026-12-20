#include "health_codec_manus/gateway.hpp"
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <set>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#else
#include <signal.h>
#include <unistd.h>
#endif
namespace health_codec_manus {
namespace input {
const Value::Object &object(const Value &v) {
  auto p = std::get_if<Value::Object>(&v.data);
  if (!p)
    throw Error("input");
  return *p;
}
const Value::Array &array(const Value &v) {
  auto p = std::get_if<Value::Array>(&v.data);
  if (!p)
    throw Error("input");
  return *p;
}
const Value *optional(const Value &v, const char *k) {
  for (const auto &p : object(v))
    if (p.first == k)
      return &p.second;
  return nullptr;
}
const Value &field(const Value &v, const char *k) {
  auto p = optional(v, k);
  if (!p)
    throw Error("input");
  return *p;
}
void keys(const Value &v, std::initializer_list<const char *> allowed) {
  for (const auto &p : object(v)) {
    bool found = false;
    for (auto k : allowed)
      found = found || p.first == k;
    if (!found)
      throw Error("input");
  }
}
std::int64_t integer(const Value &v, std::int64_t lo, std::int64_t hi) {
  auto p = std::get_if<std::int64_t>(&v.data);
  if (!p || *p < lo || *p > hi)
    throw Error("input");
  return *p;
}
double number(const Value &v) {
  if (auto p = std::get_if<double>(&v.data)) {
    if (!std::isfinite(*p))
      throw Error("input");
    return *p;
  }
  if (auto p = std::get_if<std::int64_t>(&v.data))
    return static_cast<double>(*p);
  throw Error("input");
}
bool boolean(const Value &v) {
  auto p = std::get_if<bool>(&v.data);
  if (!p)
    throw Error("input");
  return *p;
}
std::string text(const Value &v, std::size_t max) {
  auto p = std::get_if<std::string>(&v.data);
  if (!p || p->size() > max || p->find('\0') != std::string::npos ||
      !validUtf8(p->data(), p->size()))
    throw Error("input");
  return *p;
}
std::uint64_t intent(const Value &v) {
  auto p = std::get_if<std::uint64_t>(&v.data);
  if (!p || !*p)
    throw Error("input");
  return *p;
}
} // namespace input
namespace {
Value errorValue(const Error &e) {
  Value::Object out{{"code", Value(e.code)}};
  if (!e.operation.empty())
    out.emplace_back("operation", Value(e.operation));
  if (e.code == "sdk")
    out.emplace_back("sdkCode", Value(static_cast<std::int64_t>(e.sdkCode)));
  return Value(std::move(out));
}
class Writer {
  FILE *out;
  std::mutex mutex;
  std::condition_variable changed;
  std::deque<std::string> queue;
  std::size_t bytes = 0;
  bool ended = false;
  std::function<void()> failed;
  std::thread thread;
  std::atomic<std::size_t> maxFrame{8388608};
  void loop() {
    for (;;) {
      std::string text;
      {
        std::unique_lock<std::mutex> lock(mutex);
        changed.wait(lock, [&] { return ended || !queue.empty(); });
        if (queue.empty())
          break;
        text = std::move(queue.front());
        queue.pop_front();
        bytes -= text.size();
      }
      const auto n = static_cast<std::uint32_t>(text.size());
      const unsigned char header[] = {static_cast<unsigned char>(n),
                                      static_cast<unsigned char>(n >> 8),
                                      static_cast<unsigned char>(n >> 16),
                                      static_cast<unsigned char>(n >> 24)};
      if (std::fwrite(header, 1, 4, out) != 4 ||
          std::fwrite(text.data(), 1, text.size(), out) != text.size() ||
          std::fflush(out)) {
        failed();
        break;
      }
    }
  }

public:
  void configure(std::size_t bytes) { maxFrame = bytes; }
  Writer(FILE *file, std::function<void()> fail)
      : out(file), failed(std::move(fail)), thread([this] { loop(); }) {}
  void send(Value message, bool terminal = false, bool final = false) {
    auto text =
        encodeHealthWire(message, WireLimits{maxFrame.load(), 1000000, 64});
    {
      std::lock_guard<std::mutex> lock(mutex);
      if (ended)
        throw Error("closed");
      if (terminal) {
        queue.clear();
        bytes = 0;
      }
      const auto budget = std::max<std::size_t>(33554432, maxFrame.load() * 2) +
                          (final ? 131072 : 0);
      if (queue.size() >= (final ? 65 : 64) || bytes > budget ||
          text.size() > budget - bytes)
        throw Error("capacity", true);
      bytes += text.size();
      queue.push_back(std::move(text));
    }
    changed.notify_one();
  }
  void close() {
    {
      std::lock_guard<std::mutex> lock(mutex);
      ended = true;
    }
    changed.notify_all();
    if (thread.joinable())
      thread.join();
  }
  ~Writer() { close(); }
};
class Lane {
  std::mutex mutex;
  std::condition_variable changed;
  std::deque<std::function<void()>> jobs;
  bool ended = false;
  std::size_t limit;
  std::thread thread;
  void loop() {
    for (;;) {
      std::function<void()> job;
      {
        std::unique_lock<std::mutex> lock(mutex);
        changed.wait(lock, [&] { return ended || !jobs.empty(); });
        if (jobs.empty())
          return;
        job = std::move(jobs.front());
        jobs.pop_front();
      }
      job();
    }
  }

public:
  explicit Lane(std::size_t max) : limit(max), thread([this] { loop(); }) {}
  bool push(std::function<void()> job) {
    std::lock_guard<std::mutex> lock(mutex);
    if (ended || jobs.size() >= limit)
      return false;
    jobs.push_back(std::move(job));
    changed.notify_one();
    return true;
  }
  void close() {
    {
      std::lock_guard<std::mutex> lock(mutex);
      ended = true;
    }
    changed.notify_all();
    if (thread.joinable())
      thread.join();
  }
  ~Lane() { close(); }
};
struct Runtime {
  std::mutex mutex;
  std::unique_ptr<Service> owner;
  std::atomic<bool> closing{false}, failed{false};
  void revoke() {
    std::lock_guard<std::mutex> lock(mutex);
    if (owner)
      owner->close();
  }
};
struct RequestCount {
  std::atomic<unsigned> &count;
  std::mutex &mutex;
  std::condition_variable &changed;
  RequestCount(std::atomic<unsigned> &n, std::mutex &m,
               std::condition_variable &c)
      : count(n), mutex(m), changed(c) {
    ++count;
  }
  ~RequestCount() {
    {
      std::lock_guard<std::mutex> lock(mutex);
      --count;
    }
    changed.notify_all();
  }
};
Value openedValue(ConnectionInfo info, const GatewayContext &context) {
  auto id = info.sessionId;
  Value::Array streams;
  for (auto stream : context.streams)
    streams.emplace_back(std::string(streamName(stream)));
  Value::Object out;
  out.emplace_back("connection", connectionValue(std::move(info)));
  out.emplace_back("streams", Value(std::move(streams)));
  if (context.haptics) {
    const auto &p = *context.haptics;
    Value::Array gloves;
    for (const auto &g : p.gloves)
      gloves.emplace_back(Value::Object{
          {"id", Value(static_cast<std::int64_t>(g.id))},
          {"dongleID", Value(static_cast<std::int64_t>(g.dongleID))},
          {"netDeviceID", Value(static_cast<std::int64_t>(g.netDeviceID))},
          {"familyType", Value(static_cast<std::int64_t>(g.familyType))},
          {"side", Value(static_cast<std::int64_t>(g.side))}});
    out.emplace_back(
        "haptics",
        Value(Value::Object{
            {"sessionId", Value(static_cast<std::int64_t>(id))},
            {"maxHoldMs", Value(static_cast<std::int64_t>(p.maxHoldMs))},
            {"maxPower", Value(static_cast<double>(p.maxPower))},
            {"gloves", Value(std::move(gloves))}}));
  }
  return Value(std::move(out));
}
bool readFrame(std::string &body) {
  unsigned char header[4];
  auto n = std::fread(header, 1, 4, stdin);
  if (n == 0 && std::feof(stdin))
    return false;
  if (n != 4)
    throw Error("format");
  std::uint32_t size = header[0] | (std::uint32_t(header[1]) << 8) |
                       (std::uint32_t(header[2]) << 16) |
                       (std::uint32_t(header[3]) << 24);
  if (!size || size > 1048576)
    throw Error("capacity");
  body.resize(size);
  if (std::fread(&body[0], 1, size, stdin) != size)
    throw Error("format");
  return true;
}
} // namespace
int runGateway(std::function<GatewayContext(const Value &)> factory,
               std::function<void()> afterOpen) {
#ifdef _WIN32
  _setmode(_fileno(stdin), _O_BINARY);
  _setmode(_fileno(stdout), _O_BINARY);
  const int fd = _dup(_fileno(stdout));
  if (fd < 0)
    return 2;
  _dup2(_fileno(stderr), _fileno(stdout));
  FILE *pipe = _fdopen(fd, "wb");
#else
  ::signal(SIGPIPE, SIG_IGN);
  const int fd = dup(fileno(stdout));
  if (fd < 0)
    return 2;
  dup2(fileno(stderr), fileno(stdout));
  FILE *pipe = fdopen(fd, "wb");
#endif
  if (!pipe)
    return 2;
  Runtime runtime;
  Writer writer(pipe, [&] {
    runtime.failed = true;
    runtime.revoke();
  });
  Lane regular(32), stops(32), reader(1);
  std::atomic<std::uint32_t> session{0};
  std::atomic<bool> reading{false};
  std::atomic<unsigned> ordinaryPending{0}, stopPending{0};
  std::mutex completedMutex;
  std::condition_variable completed;
  GatewayContext context;
  std::thread monitor;
  std::int64_t previous = 0, closeId = 0;
  Error terminal("transport");
  auto reply = [&](std::int64_t id, Value value) {
    if (runtime.closing)
      return;
    writer.send(
        Value(Value::Object{{"id", Value(id)}, {"value", std::move(value)}}));
  };
  auto reject = [&](std::int64_t id, const Error &error) {
    if (runtime.closing)
      return;
    try {
      writer.send(Value(
          Value::Object{{"id", Value(id)}, {"error", errorValue(error)}}));
    } catch (...) {
      runtime.failed = true;
      runtime.revoke();
    }
  };
  auto execute = [&](std::int64_t id, std::function<Value()> work,
                     std::shared_ptr<RequestCount> counted) {
    return [&, id, work = std::move(work), counted] {
      try {
        reply(id, work());
      } catch (const Error &e) {
        reject(id, e);
      } catch (...) {
        reject(id, Error("source", true));
        runtime.failed = true;
        runtime.revoke();
      }
    };
  };
  try {
    std::string body;
    while (readFrame(body)) {
      auto received = Clock::now();
      auto request = decodeHealthWireRequest(body);
      input::keys(request, {"id", "method", "args"});
      auto id =
          input::integer(input::field(request, "id"), 1, 9007199254740991LL);
      if (id <= previous)
        throw Error("sequence");
      previous = id;
      const auto method = input::text(input::field(request, "method"), 32);
      const auto &args = input::field(request, "args");
      input::object(args);
      if (method == "close") {
        input::keys(args, {});
        closeId = id;
        runtime.closing = true;
        runtime.revoke();
        break;
      }
      if (runtime.failed)
        throw Error("source", true);
      if ((method == "stop" ? stopPending.load() : ordinaryPending.load()) >=
          32) {
        reject(id, Error("busy"));
        continue;
      }
      auto counted = std::make_shared<RequestCount>(
          method == "stop" ? stopPending : ordinaryPending, completedMutex,
          completed);
      try {
        if (method == "open") {
          input::keys(args, {"sdk", "timeoutMs", "wireMaxBytes"});
          if (runtime.owner)
            throw Error("state");
          if (auto n = input::optional(args, "wireMaxBytes"))
            writer.configure(
                static_cast<std::size_t>(input::integer(*n, 131072, 67108864)));
          auto ms = input::integer(input::field(args, "timeoutMs"), 1, 300000);
          context = factory(input::field(args, "sdk"));
          {
            std::lock_guard<std::mutex> lock(runtime.mutex);
            runtime.owner =
                std::make_unique<Service>(context.backend, context.records);
          }
          auto finished = runtime.owner->completion();
          monitor = std::thread([&, finished] {
            auto native = finished.get();
            if (!runtime.closing) {
              {
                std::unique_lock<std::mutex> lock(completedMutex);
                completed.wait(lock, [&] {
                  return runtime.closing || (!ordinaryPending && !stopPending);
                });
              }
              if (runtime.closing)
                return;
              runtime.failed = true;
              try {
                writer.send(Value(Value::Object{
                                {"type", Value(std::string("failed"))},
                                {"error", errorValue(Error("source", true))},
                                {"cleanup", closedValue(std::move(native))}}),
                            false, true);
              } catch (...) {
              }
            }
          });
          auto future = std::make_shared<std::future<ConnectionInfo>>(
              runtime.owner->onOwner(
                  [&, expires = received + std::chrono::milliseconds(ms)](
                      Backend &backend, const Guard &guard) {
                    backend.initialize(guard);
                    return backend.connect(context.host, expires, guard);
                  },
                  CallOptions{received + std::chrono::milliseconds(ms), {}}));
          if (!regular.push(execute(
                  id,
                  [&, future] {
                    auto info = future->get();
                    session = info.sessionId;
                    if (afterOpen)
                      afterOpen();
                    return openedValue(std::move(info), context);
                  },
                  counted)))
            throw Error("capacity", true);
          continue;
        }
        if (!runtime.owner || !session)
          throw Error("state");
        const auto scope =
            input::integer(input::field(args, "sessionId"), 1, 4294967295LL);
        if (scope != session)
          throw Error("session", true);
        if (method == "stop") {
          input::keys(args, {"sessionId", "intent", "gloveId"});
          auto glove =
              input::integer(input::field(args, "gloveId"), 1, 4294967295LL);
          auto future =
              runtime.owner->stop(static_cast<std::uint32_t>(glove),
                                  input::intent(input::field(args, "intent")));
          if (!stops.push(execute(
                  id, [future] { return stopValue(future.get()); }, counted)))
            throw Error("capacity", true);
          continue;
        }
        auto ms = input::integer(input::field(args, "timeoutMs"), 1, 300000);
        auto expires = received + std::chrono::milliseconds(ms);
        if (method == "read") {
          input::keys(args, {"sessionId", "timeoutMs"});
          if (reading.exchange(true))
            throw Error("busy");
          if (!reader.push(execute(
                  id,
                  [&, expires] {
                    try {
                      auto record = context.records->read(expires);
                      reading = false;
                      return record ? recordValue(std::move(*record)) : Value{};
                    } catch (...) {
                      reading = false;
                      throw;
                    }
                  },
                  counted)))
            throw Error("capacity", true);
          continue;
        }
        if (method == "output") {
          input::keys(args, {"sessionId", "timeoutMs", "intent", "request"});
          const auto &r = input::field(args, "request");
          input::keys(r, {"gloveId", "holdMs", "powers"});
          VibrationRequest output;
          output.gloveId = static_cast<std::uint32_t>(
              input::integer(input::field(r, "gloveId"), 1, 4294967295LL));
          output.holdMs = static_cast<std::uint32_t>(
              input::integer(input::field(r, "holdMs"), 1, 10000));
          const auto &powers = input::array(input::field(r, "powers"));
          if (powers.size() != 5)
            throw Error("input");
          for (std::size_t i = 0; i < 5; i++) {
            auto n = input::number(powers[i]);
            if (n < 0 || n > 1)
              throw Error("input");
            output.powers[i] = static_cast<float>(n);
          }
          CallOptions call{expires, {}};
          call.commandIntent = input::intent(input::field(args, "intent"));
          auto future = std::make_shared<std::future<VibrationReceipt>>(
              runtime.owner->vibrate(output, call));
          if (!regular.push(execute(
                  id, [future] { return vibrationValue(future->get()); },
                  counted)))
            throw Error("capacity", true);
          continue;
        }
        if (method == "status") {
          input::keys(args, {"sessionId", "timeoutMs"});
          auto future = std::make_shared<std::future<HapticsStatus>>(
              runtime.owner->outputStatus(CallOptions{expires, {}}));
          if (!regular.push(execute(
                  id, [future] { return hapticsValue(future->get()); },
                  counted)))
            throw Error("capacity", true);
          continue;
        }
        throw Error("unsupported");
      } catch (const Error &e) {
        reject(id, e);
        if (e.fatal)
          throw;
      }
    }
  } catch (const Error &e) {
    terminal = e;
    runtime.failed = true;
  } catch (...) {
    terminal = Error("source", true);
    runtime.failed = true;
  }
  runtime.closing = true;
  {
    std::lock_guard<std::mutex> lock(completedMutex);
    completed.notify_all();
  }
  runtime.revoke();
  Closed cleanup;
  if (runtime.owner)
    cleanup = runtime.owner->completion().get();
  regular.close();
  stops.close();
  reader.close();
  if (monitor.joinable())
    monitor.join();
  try {
    if (closeId)
      writer.send(
          Value(Value::Object{{"id", Value(closeId)},
                              {"value", closedValue(std::move(cleanup))}}),
          true);
    else
      writer.send(
          Value(Value::Object{{"type", Value(std::string("failed"))},
                              {"error", errorValue(terminal)},
                              {"cleanup", closedValue(std::move(cleanup))}}),
          true);
  } catch (...) {
    runtime.failed = true;
  }
  writer.close();
  std::fclose(pipe);
  return runtime.failed ? 1 : 0;
}
} // namespace health_codec_manus
