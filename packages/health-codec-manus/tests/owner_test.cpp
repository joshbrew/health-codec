#include "health_codec_manus/sdk_backend.hpp"
#include "health_codec_manus/sdk_gateway.hpp"
#include "health_codec_manus/sdk_values.hpp"
#include "health_codec_manus/wire.hpp"
#include <algorithm>
#include <cmath>
#include <condition_variable>
#include <cstring>
#include <iostream>
#include <limits>
#include <set>
using namespace health_codec_manus;
namespace {
int checks = 0;
void expect(bool v) {
  ++checks;
  if (!v)
    throw std::runtime_error("native check " + std::to_string(checks));
}
template <std::size_t N> void put(char (&target)[N], const char *source) {
  const auto n = std::strlen(source);
  if (n >= N)
    throw std::runtime_error("fixture string");
  std::memcpy(target, source, n + 1);
}
template <class F> void rejects(F f, const std::string &code) {
  bool seen = false;
  try {
    f();
  } catch (const Error &e) {
    seen = e.code == code;
  }
  expect(seen);
}
const Value &field(const Value &v, const std::string &key) {
  for (const auto &p : std::get<Value::Object>(v.data))
    if (p.first == key)
      return p.second;
  throw std::runtime_error("Missing field: " + key);
}
const Value &at(const Value &v, std::size_t i) {
  return std::get<Value::Array>(v.data).at(i);
}
std::int64_t integer(const Value &v) { return std::get<std::int64_t>(v.data); }
double floating(const Value &v) { return std::get<double>(v.data); }
thread_local int callback = 0;
struct Fake {
  std::thread::id owner;
  std::mutex mutex;
  std::vector<std::string> operations;
  ConnectedToCoreCallback_t connected = nullptr;
  DisconnectedFromCoreCallback_t disconnected = nullptr;
  LoggingCallback_t log = nullptr;
  LandscapeStreamCallback_t landscape = nullptr;
  ErgonomicsStreamCallback_t ergonomics = nullptr;
  SystemStreamCallback_t system = nullptr;
  TrackerStreamCallback_t trackers = nullptr;
  SkeletonStreamCallback_t skeletons = nullptr;
  RawSkeletonStreamCallback_t rawSkeletons = nullptr;
  RawDeviceDataStreamCallback_t rawDevices = nullptr;
  GestureStreamCallback_t gestures = nullptr;
  SDKReturnCode init = SDKReturnCode_Success, shutdown = SDKReturnCode_Success,
                disconnect = SDKReturnCode_Success;
  bool integrated = false, automatic = false, compatible = true,
       connectCallback = true, wrongHost = false, wrongVersion = false,
       failRegister = false;
  bool wrongCount = false, wrongGesture = false, zeroGesture = false,
       getterFailure = false;
  std::atomic<bool> blockGetter{false}, getterEntered{false};
  std::atomic<int> forbiddenCalls{0}, getterCalls{0}, shutdownCalls{0},
      disconnectCalls{0}, initCalls{0};
  ManusHost host{};
  struct OutputCall {
    std::uint32_t id;
    std::array<float, 5> powers;
    Clock::time_point time;
  };
  std::vector<OutputCall> outputCalls;
  std::condition_variable outputChanged;
  GloveLandscapeData outputGlove{};
  bool hapticsAllowed = false;
  std::atomic<int> lookupCode{0}, positiveCode{0}, zeroCode{0},
      positiveDelayMs{0}, lookupDelayMs{0};
  std::atomic<bool> lookupEntered{false};
  Fake() {
    put(host.hostName, "fixture");
    put(host.ipAddress, "127.0.0.1");
    host.manusCoreVersion.major = 3;
    host.manusCoreVersion.minor = 2;
    host.manusCoreVersion.patch = 1;
    outputGlove.id = 42;
    outputGlove.familyType = DeviceFamilyType_MetagloveProHaptics;
    outputGlove.side = Side_Left;
    outputGlove.isHaptics = true;
    outputGlove.dongleID = 7;
    outputGlove.netDeviceID = 5;
  }
  SDKReturnCode control(const char *name) {
    if (owner != std::this_thread::get_id())
      throw std::runtime_error("SDK thread");
    std::lock_guard<std::mutex> l(mutex);
    operations.emplace_back(name);
    return SDKReturnCode_Success;
  }
  SDKReturnCode getter(const char *name, int expected) {
    if (callback != expected)
      throw std::runtime_error("callback getter escaped");
    ++getterCalls;
    std::lock_guard<std::mutex> l(mutex);
    operations.emplace_back(name);
    return getterFailure ? SDKReturnCode_DataNotAvailable
                         : SDKReturnCode_Success;
  }
  std::vector<OutputCall> calls() {
    std::lock_guard<std::mutex> lock(mutex);
    return outputCalls;
  }
  void waitOutputs(std::size_t count) {
    std::unique_lock<std::mutex> lock(mutex);
    if (!outputChanged.wait_for(lock, std::chrono::seconds(2),
                                [&] { return outputCalls.size() >= count; }))
      throw std::runtime_error("missing native output/stop");
  }
} fake;
template <class F> void emit(int kind, F f) {
  std::thread t([=] {
    callback = kind;
    f();
    callback = 0;
  });
  t.join();
}
SdkApi api() {
  SdkApi a;
  a.CoreSdk_InitializeCore = +[]() {
    fake.owner = std::this_thread::get_id();
    fake.initCalls++;
    fake.integrated = false;
    fake.control("init-remote");
    return fake.init;
  };
  a.CoreSdk_InitializeIntegrated = +[]() {
    fake.owner = std::this_thread::get_id();
    fake.initCalls++;
    fake.integrated = true;
    fake.control("init-integrated");
    return fake.init;
  };
  a.CoreSdk_ShutDown = +[]() {
    fake.control("shutdown");
    fake.shutdownCalls++;
    return fake.shutdown;
  };
  a.CoreSdk_Disconnect = +[]() {
    fake.control("disconnect");
    fake.disconnectCalls++;
    return fake.disconnect;
  };
  a.CoreSdk_SetSessionType = +[](SessionType t) {
    if (t != SessionType_CoreSDK)
      throw std::runtime_error("identity");
    return fake.control("session-type");
  };
  a.CoreSdk_SetSettingsLocation =
      +[](const char *) { return fake.control("settings"); };
  a.CoreSdk_SetLogLocation =
      +[](const char *) { return fake.control("logs-location"); };
  a.CoreSdk_SetAutoUserAssignment = +[](bool v) {
    fake.automatic = v;
    return fake.control("auto-set");
  };
  a.CoreSdk_GetAutoUserAssignment = +[](bool *v) {
    *v = fake.automatic;
    return fake.control("auto-get");
  };
  a.CoreSdk_InitializeCoordinateSystemWithVUH =
      +[](CoordinateSystemVUH c, bool world) {
        if (c.view != AxisView_XFromViewer || c.up != AxisPolarity_PositiveZ ||
            c.handedness != Side_Right || c.unitScale != 1 || !world)
          throw std::runtime_error("coordinates");
        return fake.control("coordinates-vuh");
      };
  a.CoreSdk_InitializeCoordinateSystemWithDirection =
      +[](CoordinateSystemDirection, bool) {
        return fake.control("coordinates-direction");
      };
  a.CoreSdk_RegisterCallbackForOnConnect = +[](ConnectedToCoreCallback_t cb) {
    fake.connected = cb;
    return fake.control("register-connect");
  };
  a.CoreSdk_RegisterCallbackForOnDisconnect =
      +[](DisconnectedFromCoreCallback_t cb) {
        fake.disconnected = cb;
        return fake.control("register-disconnect");
      };
  a.CoreSdk_RegisterCallbackForOnLog = +[](LoggingCallback_t cb) {
    fake.log = cb;
    return fake.control("register-log");
  };
  a.CoreSdk_RegisterCallbackForLandscapeStream =
      +[](LandscapeStreamCallback_t cb) {
        fake.landscape = cb;
        return fake.control("register-landscape");
      };
  a.CoreSdk_RegisterCallbackForErgonomicsStream =
      +[](ErgonomicsStreamCallback_t cb) {
        fake.ergonomics = cb;
        return fake.failRegister ? SDKReturnCode_Error
                                 : fake.control("register-ergonomics");
      };
  a.CoreSdk_RegisterCallbackForSystemStream = +[](SystemStreamCallback_t cb) {
    fake.system = cb;
    return fake.control("register-system");
  };
  a.CoreSdk_RegisterCallbackForTrackerStream = +[](TrackerStreamCallback_t cb) {
    fake.trackers = cb;
    return fake.control("register-trackers");
  };
  a.CoreSdk_RegisterCallbackForSkeletonStream =
      +[](SkeletonStreamCallback_t cb) {
        fake.skeletons = cb;
        return fake.control("register-skeletons");
      };
  a.CoreSdk_RegisterCallbackForRawSkeletonStream =
      +[](RawSkeletonStreamCallback_t cb) {
        fake.rawSkeletons = cb;
        return fake.control("register-raw-skeletons");
      };
  a.CoreSdk_RegisterCallbackForRawDeviceDataStream =
      +[](RawDeviceDataStreamCallback_t cb) {
        fake.rawDevices = cb;
        return fake.control("register-raw-devices");
      };
  a.CoreSdk_RegisterCallbackForGestureStream = +[](GestureStreamCallback_t cb) {
    fake.gestures = cb;
    return fake.control("register-gestures");
  };
  a.CoreSdk_LookForHosts = +[](std::uint32_t seconds, bool local) {
    if (seconds != 1 || !local)
      throw std::runtime_error("discovery");
    return fake.control("discover");
  };
  a.CoreSdk_GetNumberOfAvailableHostsFound = +[](std::uint32_t *count) {
    *count = fake.wrongCount ? 101 : 1;
    return fake.control("host-count");
  };
  a.CoreSdk_GetAvailableHostsFound =
      +[](ManusHost *hosts, std::uint32_t count) {
        if (count != 1)
          throw std::runtime_error("count");
        hosts[0] = fake.host;
        return fake.control("hosts");
      };
  a.CoreSdk_ConnectToHost = +[](ManusHost host) {
    fake.control("connect");
    if (fake.integrated && (host.hostName[0] || host.ipAddress[0]))
      throw std::runtime_error("integrated host");
    if (fake.connectCallback) {
      auto h = fake.integrated ? host : fake.host;
      if (fake.wrongHost)
        put(h.hostName, "foreign");
      fake.connected(&h);
    }
    return SDKReturnCode_Success;
  };
  a.CoreSdk_GetVersionsAndCheckCompatibility =
      +[](ManusVersion *sdk, ManusVersion *core, bool *ok) {
        put(sdk->versionInfo, fake.wrongVersion ? "9.9.9" : "3.2.1");
        put(core->versionInfo, "3.2.1");
        *ok = fake.compatible;
        return fake.control("versions");
      };
  a.CoreSdk_GetSessionId = +[](std::uint32_t *id) {
    *id = 123;
    return fake.control("session-id");
  };
  a.CoreSdk_GetTrackerData = +[](std::uint32_t index, TrackerData *v) {
    auto code = fake.getter("tracker-data", 4);
    v->userId = 7;
    v->position.x = -0.0f;
    v->rotation.w = 1;
    v->lastUpdateTime.time = UINT64_MAX;
    put(v->trackerId.id, "tracker");
    if (index)
      throw std::runtime_error("index");
    return code;
  };
  a.CoreSdk_GetSkeletonInfo = +[](std::uint32_t, SkeletonInfo *v) {
    v->id = 90;
    v->nodesCount = 2;
    v->publishTime.time = UINT64_MAX;
    return fake.getter("skeleton-info", 5);
  };
  a.CoreSdk_GetSkeletonData =
      +[](std::uint32_t, SkeletonNode *nodes, std::uint32_t count) {
        for (std::uint32_t i = 0; i < count; i++) {
          nodes[i].id = i + 10;
          nodes[i].transform.rotation.w = 1;
          nodes[i].transform.position.x = -0.0f;
        }
        return fake.getter("skeleton-data", 5);
      };
  a.CoreSdk_GetRawSkeletonInfo = +[](std::uint32_t, RawSkeletonInfo *v) {
    v->gloveId = 42;
    v->nodesCount = 2;
    v->publishTime.time = UINT64_MAX;
    return fake.getter("raw-skeleton-info", 6);
  };
  a.CoreSdk_GetRawSkeletonData =
      +[](std::uint32_t, SkeletonNode *nodes, std::uint32_t count) {
        for (std::uint32_t i = 0; i < count; i++) {
          nodes[i].id = i + 20;
          nodes[i].transform.rotation.w = 1;
        }
        return fake.getter("raw-skeleton-data", 6);
      };
  a.CoreSdk_GetRawSkeletonNodeCount =
      +[](std::uint32_t glove, std::uint32_t *count) {
        if (glove != 42)
          throw std::runtime_error("glove");
        *count = 2;
        return fake.getter("raw-node-count", 6);
      };
  a.CoreSdk_GetRawSkeletonNodeInfoArray =
      +[](std::uint32_t, NodeInfo *nodes, std::uint32_t count) {
        for (std::uint32_t i = 0; i < count; i++) {
          nodes[i].nodeId = i + 20;
          nodes[i].parentId = i ? 20 : 0;
          nodes[i].side = Side_Left;
        }
        return fake.getter("raw-node-info", 6);
      };
  a.CoreSdk_GetRawDeviceData = +[](std::uint32_t, RawDeviceData *v) {
    fake.getterEntered = true;
    while (fake.blockGetter)
      std::this_thread::sleep_for(std::chrono::milliseconds(1));
    v->id = 42;
    v->sensorCount = fake.wrongCount ? 6 : 2;
    v->rotation.w = .5f;
    v->sensorData[0].position.x = -0.0f;
    v->sensorData[0].position.y = std::numeric_limits<float>::quiet_NaN();
    v->sensorData[1].position.z = std::numeric_limits<float>::infinity();
    return fake.getter("raw-device-data", 7);
  };
  a.CoreSdk_GetGestureStreamData =
      +[](std::uint32_t, std::uint32_t start, GestureProbabilities *v) {
        v->id = fake.wrongGesture && start ? 43 : 42;
        v->isUserID = true;
        v->totalGestureCount = 130;
        v->gestureCount =
            fake.zeroGesture ? 0 : std::min(std::uint32_t(64), 130 - start);
        for (std::uint32_t i = 0; i < v->gestureCount; i++) {
          v->gestureData[i].id = start + i;
          v->gestureData[i].percent = .25f;
        }
        return fake.getter("gesture-data", 8);
      };
  a.CoreSdk_GetGestureLandscapeData =
      +[](GestureLandscapeData *names, std::uint32_t size) {
        for (std::uint32_t i = 0; i < size; i++) {
          names[i].id = i;
          put(names[i].name, "gesture");
        }
        return fake.getter("gesture-names", 1);
      };
  a.CoreSdk_GetDataForGlove_UsingGloveId =
      +[](std::uint32_t id, GloveLandscapeData *g) {
        fake.control("glove-profile");
        fake.lookupEntered = true;
        if (auto delay = fake.lookupDelayMs.load())
          std::this_thread::sleep_for(std::chrono::milliseconds(delay));
        std::lock_guard<std::mutex> lock(fake.mutex);
        *g = fake.outputGlove;
        if (id == 43) {
          g->id = 43;
          g->side = Side_Right;
        }
        return static_cast<SDKReturnCode>(fake.lookupCode.load());
      };
  a.CoreSdk_VibrateFingersForGlove =
      +[](std::uint32_t id, const float *powers) {
        if (!fake.hapticsAllowed) {
          fake.forbiddenCalls++;
          return SDKReturnCode_Success;
        }
        fake.control("vibrate");
        Fake::OutputCall call{id, {}, Clock::now()};
        bool positive = false;
        for (std::size_t i = 0; i < 5; i++) {
          call.powers[i] = powers[i];
          positive = positive || powers[i] > 0;
        }
        {
          std::lock_guard<std::mutex> lock(fake.mutex);
          fake.outputCalls.push_back(call);
        }
        fake.outputChanged.notify_all();
        if (positive && fake.positiveDelayMs)
          std::this_thread::sleep_for(
              std::chrono::milliseconds(fake.positiveDelayMs.load()));
        return static_cast<SDKReturnCode>(positive ? fake.positiveCode.load()
                                                   : fake.zeroCode.load());
      };
  return a;
}
SdkOptions options() {
  SdkOptions o;
  o.exclusiveSdk = true;
  o.endpointRawAccess = true;
  o.expectedSdkVersion = "3.2.1";
  o.coordinates = Vuh{3, 6, 2, 1};
  o.useWorldCoordinates = true;
  o.allowedHosts = {{"fixture", "127.0.0.1"}};
  o.streams = {Stream::landscape,  Stream::ergonomics, Stream::system,
               Stream::trackers,   Stream::skeletons,  Stream::rawSkeletons,
               Stream::rawDevices, Stream::gestures,   Stream::log};
  o.includeGestureNames = true;
  o.includeRawNodeInfo = true;
  return o;
}
Host host() { return {"fixture", "127.0.0.1", Value{}}; }
Record read(const std::shared_ptr<RecordQueue> &q) {
  auto r = q->read(Clock::now() + std::chrono::seconds(1));
  expect(bool(r));
  return std::move(*r);
}
void callbackRecords(const std::shared_ptr<RecordQueue> &q, bool output) {
  std::vector<Record> records;
  Landscape l{};
  l.gloveDevices.gloveCount = 1;
  l.gloveDevices.gloves[0].id = 42;
  l.gloveDevices.gloves[0].isHaptics = true;
  l.gloveDevices.gloves[0].familyType = DeviceFamilyType_MetagloveProHaptics;
  l.settings.license.sdk = true;
  l.settings.license.raw = true;
  l.settings.license.netSeats = 2;
  l.gestureCount = 2;
  emit(1, [&] { fake.landscape(&l); });
  l.gloveDevices.gloves[0].id = 999;
  records.push_back(read(q));
  const auto &gloves =
      field(field(field(records.back().payload, "landscape"), "gloveDevices"),
            "gloves");
  expect(integer(field(at(gloves, 0), "id")) == 42);
  expect(
      std::get<Value::Array>(field(records.back().payload, "gestureNames").data)
          .size() == 2);
  ErgonomicsStream e{};
  e.dataCount = 1;
  e.publishTime.time = UINT64_MAX;
  e.data[0].id = 42;
  e.data[0].data[0] = -0.0f;
  e.data[0].data[39] = .75f;
  emit(2, [&] { fake.ergonomics(&e); });
  e.data[0].data[39] = 99;
  records.push_back(read(q));
  expect(
      floating(at(field(at(field(records.back().payload, "data"), 0), "data"),
                  39)) == .75);
  expect(
      std::get<std::uint64_t>(
          field(field(records.back().payload, "publishTime"), "time").data) ==
      UINT64_MAX);
  SystemMessage system{};
  system.type = static_cast<SystemMessageType>(0);
  system.infoUInt = 77;
  put(system.infoString, "synthetic");
  emit(3, [&] { fake.system(&system); });
  records.push_back(read(q));
  expect(integer(field(records.back().payload, "infoUInt")) == 77);
  TrackerStreamInfo ti{};
  ti.trackerCount = 1;
  ti.publishTime.time = UINT64_MAX;
  emit(4, [&] { fake.trackers(&ti); });
  records.push_back(read(q));
  expect(std::get<std::string>(
             field(field(at(field(records.back().payload, "trackers"), 0),
                         "trackerId"),
                   "id")
                 .data) == "tracker");
  SkeletonStreamInfo si{};
  si.skeletonsCount = 1;
  si.publishTime.time = UINT64_MAX;
  emit(5, [&] { fake.skeletons(&si); });
  records.push_back(read(q));
  expect(
      integer(field(
          at(field(at(field(records.back().payload, "skeletons"), 0), "nodes"),
             1),
          "id")) == 11);
  emit(6, [&] { fake.rawSkeletons(&si); });
  records.push_back(read(q));
  expect(
      integer(field(at(field(at(field(records.back().payload, "skeletons"), 0),
                             "nodeInfo"),
                       1),
                    "parentId")) == 20);
  RawDeviceDataInfo ri{};
  ri.rawDeviceDataCount = 1;
  ri.publishTime.time = UINT64_MAX;
  emit(7, [&] { fake.rawDevices(&ri); });
  records.push_back(read(q));
  const auto &p = field(
      at(field(at(field(records.back().payload, "devices"), 0), "sensorData"),
         0),
      "position");
  expect(std::signbit(floating(field(p, "x"))));
  expect(std::isnan(floating(field(p, "y"))));
  GestureStreamInfo gi{};
  gi.gestureProbabilitiesCount = 1;
  gi.publishTime.time = UINT64_MAX;
  emit(8, [&] { fake.gestures(&gi); });
  records.push_back(read(q));
  const auto &chunks =
      field(at(field(records.back().payload, "sets"), 0), "chunks");
  expect(std::get<Value::Array>(chunks.data).size() == 3);
  expect(integer(field(at(chunks, 2), "gestureCount")) == 2);
  expect(std::get<bool>(field(at(chunks, 0), "isUserID").data));
  char log[] = {0, 'x', static_cast<char>(0xff), '\n'};
  emit(9, [&] { fake.log(LogSeverity_Warn, log, 4); });
  log[1] = 'z';
  records.push_back(read(q));
  expect(std::get<Value::Bytes>(field(records.back().payload, "bytes").data)
             .at(1) == 'x');
  std::uint64_t previous = 0;
  for (auto &record : records) {
    expect(record.sequence > previous);
    previous = record.sequence;
    if (output)
      std::cout << encodeHealthWire(recordValue(std::move(record))) << '\n';
  }
}
void queueChecks() {
  auto q = std::make_shared<RecordQueue>(QueueLimits{});
  q->push({Stream::system, 0, 1, Value(std::string("a")), 32});
  q->push({Stream::system, 0, 2, Value(std::string("b")), 32});
  expect(read(q).sequence == 1);
  expect(read(q).sequence == 2);
  rejects([&] { q->read(Clock::now() + std::chrono::milliseconds(1)); },
          "deadline");
  q->close();
  expect(!q->read(Clock::now() + std::chrono::seconds(1)));
  expect(q->stats().delivered == 2);
  auto overflow =
      std::make_shared<RecordQueue>(QueueLimits{1, 1024, 1024, 100});
  expect(overflow->push({Stream::system, 0, 0, Value{}, 100}));
  expect(!overflow->push({Stream::system, 0, 0, Value{}, 100}));
  expect(overflow->stats().failed);
  rejects([&] { overflow->read(Clock::now() + std::chrono::seconds(1)); },
          "capacity");
  rejects([] { RecordQueue q(QueueLimits{0, 1024, 1024, 100}); }, "input");
  rejects(
      [] { encodeHealthWire(Value(std::string("abc")), WireLimits{2, 10, 2}); },
      "capacity");
  rejects(
      [] {
        encodeHealthWire(Value(Value::Object{{"x", Value{}}, {"x", Value{}}}));
      },
      "format");
  rejects([] { encodeHealthWire(Value(std::string("\xff"))); }, "format");
}
int hapticScenario(Service &service, const std::shared_ptr<RecordQueue> &q,
                   const std::string &mode) {
  VibrationRequest request{42, 500, {.1f, .2f, .3f, .4f, .5f}};
  if (mode == "haptic-intent-reorder") {
    expect(service.stop(42, 2).get().outcome == "idle");
    CallOptions old;
    old.commandIntent = 1;
    rejects([&] { service.vibrate(request, old).get(); }, "superseded");
    expect(fake.calls().empty());
    CallOptions fresh;
    fresh.commandIntent = 3;
    expect(service.vibrate(request, fresh).get().accepted);
    rejects([&] { service.stop(42, 2).get(); }, "superseded");
    auto stop = service.stop(42, 4);
    expect(stop.get().outcome == "sdk-zero-dispatched");
    expect(&stop.get() == &service.stop(42, 4).get());
    expect(fake.calls().size() == 2);
    expect(!service.close().get().forced);
    return checks;
  }
  if (mode == "haptic-intent-pending") {
    std::promise<void> entered, release;
    auto ready = release.get_future().share();
    auto block = service.onOwner([&](Backend &, const Guard &) {
      entered.set_value();
      ready.wait();
      return 0;
    });
    entered.get_future().wait();
    CallOptions call;
    call.commandIntent = 1;
    auto output = service.vibrate(request, call);
    auto first = service.stop(42, 2), second = service.stop(42, 2);
    release.set_value();
    block.get();
    rejects([&] { output.get(); }, "superseded");
    expect(first.get().outcome == "idle");
    expect(&first.get() == &second.get());
    expect(fake.calls().empty());
    expect(!service.close().get().forced);
    return checks;
  }
  if (mode == "haptic-disabled") {
    rejects([&] { service.vibrate(request).get(); }, "unsupported");
    rejects([&] { service.stop(42).get(); }, "unsupported");
    expect(!service.outputStatus().get().enabled);
    expect(fake.calls().empty());
    expect(!service.close().get().forced);
    return checks;
  }
  if (mode == "haptic-policy") {
    for (int i = 0; i < 5; i++) {
      auto o = options();
      HapticsPolicy p;
      p.exclusiveActuators = true;
      p.gloves = {{42, 7, 5, DeviceFamilyType_MetagloveProHaptics, Side_Left}};
      if (i == 0)
        p.exclusiveActuators = false;
      if (i == 1)
        p.maxPower = std::numeric_limits<float>::quiet_NaN();
      if (i == 2)
        p.maxHoldMs = 10001;
      if (i == 3)
        p.gloves.push_back(p.gloves[0]);
      if (i == 4)
        p.gloves[0].side = 3;
      o.haptics = p;
      rejects([&] { SdkBackend b(api(), o, q); }, "input");
    }
    for (int i = 0; i < 6; i++) {
      auto r = request;
      if (i == 0)
        r.holdMs = 0;
      if (i == 1)
        r.holdMs = 1001;
      if (i == 2)
        r.powers[0] = -.1f;
      if (i == 3)
        r.powers[0] = .9f;
      if (i == 4)
        r.powers[0] = std::numeric_limits<float>::infinity();
      if (i == 5)
        r.powers.fill(0);
      rejects([&] { service.vibrate(r).get(); }, "input");
    }
    request.gloveId = 44;
    rejects([&] { service.vibrate(request).get(); }, "permission");
    rejects([&] { service.stop(44).get(); }, "permission");
    expect(fake.calls().empty());
    expect(service.outputStatus().get().enabled);
    expect(!service.close().get().forced);
    return checks;
  }
  if (mode == "haptic-queue" || mode == "haptic-stale") {
    std::promise<void> entered, release;
    auto ready = release.get_future().share();
    auto blocker = service.onOwner([&](Backend &, const Guard &) {
      entered.set_value();
      ready.wait();
      if (mode == "haptic-queue")
        rejects([&] { service.stop(42).get(); }, "busy");
      return 0;
    });
    entered.get_future().wait();
    if (mode == "haptic-stale") {
      request.holdMs = 10;
      auto output = service.vibrate(request);
      std::this_thread::sleep_for(std::chrono::milliseconds(25));
      release.set_value();
      blocker.get();
      rejects([&] { output.get(); }, "deadline");
      expect(!service.close().get().haptics->active.size());
      expect(fake.calls().empty());
      return checks;
    }
    auto output = service.vibrate(request);
    std::vector<std::future<int>> queued;
    for (int i = 0; i < 63; i++)
      queued.push_back(
          service.onOwner([](Backend &, const Guard &) { return 1; }));
    rejects([&] { service.outputStatus().get(); }, "busy");
    auto a = service.stop(42), b = service.stop(42), other = service.stop(43);
    release.set_value();
    blocker.get();
    expect(a.get().outcome == "idle");
    expect(&a.get() == &b.get());
    expect(other.get().outcome == "idle");
    rejects([&] { output.get(); }, "superseded");
    for (auto &job : queued)
      expect(job.get() == 1);
    expect(fake.calls().empty());
    expect(!service.close().get().forced);
    return checks;
  }
  if (mode == "haptic-preflight-stop") {
    fake.lookupDelayMs = 60;
    auto pending = service.vibrate(request);
    while (!fake.lookupEntered)
      std::this_thread::yield();
    auto stop = service.stop(42);
    rejects([&] { pending.get(); }, "superseded");
    expect(stop.get().outcome == "idle");
    expect(fake.calls().empty());
    expect(!service.close().get().forced);
    return checks;
  }
  if (mode == "haptic-late-dispatch") {
    fake.positiveDelayMs = 40;
    request.holdMs = 10;
    rejects([&] { service.vibrate(request).get(); }, "deadline");
    auto done = service.close().get();
    expect(fake.calls().size() == 2);
    expect(done.haptics->lastStops[0].reason == "dispatch-expired");
    expect(!done.haptics->active.size());
    return checks;
  }
  if (mode == "haptic-lookup-failure") {
    fake.lookupCode = SDKReturnCode_DataNotAvailable;
    rejects([&] { service.vibrate(request).get(); }, "sdk");
    expect(fake.calls().empty());
    expect(!service.close().get().haptics->active.size());
    return checks;
  }
  if (mode == "haptic-positive-failure") {
    fake.positiveCode = SDKReturnCode_Error;
    rejects([&] { service.vibrate(request).get(); }, "sdk");
    auto done = service.close().get();
    expect(fake.calls().size() == 2);
    expect(done.forced && done.haptics->quarantined);
    expect(done.haptics->active.empty());
    expect(done.haptics->lastStops[0].outcome == "sdk-zero-dispatched");
    return checks;
  }
  if (mode == "haptic-expiry")
    request.holdMs = 30;
  auto cue = service.vibrate(request).get();
  expect(cue.accepted && cue.gloveId == 42 && cue.cueId == 1 &&
         cue.sdkCode == 0);
  expect(cue.physicalConfirmation == "not-reported");
  if (mode == "haptic-expiry") {
    fake.waitOutputs(2);
    auto status = service.outputStatus().get();
    expect(status.active.empty());
    expect(status.lastStops[0].reason == "hold-expired");
    expect(static_cast<std::uint64_t>(
               std::chrono::duration_cast<std::chrono::nanoseconds>(
                   fake.calls()[1].time.time_since_epoch())
                   .count()) >= cue.expiresMonotonicNs);
  } else if (mode == "haptic-replace") {
    request.holdMs = 30;
    auto next = service.vibrate(request).get();
    expect(next.cueId == 2 && next.replaced->outcome == "sdk-zero-dispatched");
    fake.waitOutputs(4);
    auto calls = fake.calls();
    expect(calls[0].powers[0] > 0 && calls[1].powers[0] == 0 &&
           calls[2].powers[0] > 0 && calls[3].powers[0] == 0);
  } else if (mode == "haptic-multiple") {
    request.gloveId = 43;
    request.holdMs = 200;
    auto second = service.vibrate(request).get();
    expect(second.cueId == 2);
    expect(service.outputStatus().get().active.size() == 2);
    expect(service.stop(42).get().outcome == "sdk-zero-dispatched");
    fake.waitOutputs(4);
    expect(service.outputStatus().get().active.empty());
  } else if (mode == "haptic-stop" || mode == "haptic-wire") {
    rejects(
        [&] {
          service
              .onOwner([](Backend &, const Guard &) {
                throw std::runtime_error(
                    "ordinary SDK job entered during output");
                return 0;
              })
              .get();
        },
        "busy");
    rejects([&] { service.discover(1, true).get(); }, "busy");
    auto before = service.outputStatus().get();
    expect(before.active.size() == 1);
    auto stop = service.stop(42).get();
    expect(stop.attempted && stop.identityVerified && stop.sdkCode == 0 &&
           stop.lookupCode == 0);
    expect(stop.outcome == "sdk-zero-dispatched");
    expect(service.stop(42).get().outcome == "idle");
    expect(fake.calls().size() == 2);
    if (mode == "haptic-wire") {
      std::cout << encodeHealthWire(vibrationValue(cue)) << '\n'
                << encodeHealthWire(hapticsValue(before)) << '\n'
                << encodeHealthWire(stopValue(stop)) << '\n'
                << encodeHealthWire(closedValue(service.close().get())) << '\n';
      return checks;
    }
  } else if (mode == "haptic-identity" || mode == "haptic-zero-failure" ||
             mode == "haptic-disconnect" || mode == "haptic-drain" ||
             mode == "haptic-uncertain-wire") {
    std::thread collecting;
    if (mode == "haptic-identity") {
      std::lock_guard<std::mutex> lock(fake.mutex);
      fake.outputGlove.dongleID = 9;
    }
    if (mode == "haptic-zero-failure" || mode == "haptic-uncertain-wire")
      fake.zeroCode = SDKReturnCode_Error;
    if (mode == "haptic-disconnect")
      emit(0, [&] { fake.disconnected(&fake.host); });
    if (mode == "haptic-drain") {
      fake.blockGetter = true;
      collecting = std::thread([] {
        callback = 7;
        RawDeviceDataInfo info{};
        info.rawDeviceDataCount = 1;
        fake.rawDevices(&info);
      });
      while (!fake.getterEntered)
        std::this_thread::yield();
    }
    std::optional<StopReceipt> stopped;
    if (mode == "haptic-identity" || mode == "haptic-zero-failure" ||
        mode == "haptic-uncertain-wire") {
      const auto stop = service.stop(42).get();
      stopped = stop;
      expect(stop.outcome == "unconfirmed");
      expect(stop.attempted == (mode != "haptic-identity"));
    }
    auto done = service.close().get();
    if (mode == "haptic-drain") {
      fake.blockGetter = false;
      collecting.join();
      expect(done.forced && !done.callbacksDrained && fake.shutdownCalls == 0);
      expect(!done.haptics->quarantined && done.haptics->active.empty());
      expect(fake.calls().size() == 2 &&
             done.haptics->lastStops[0].outcome == "sdk-zero-dispatched");
    } else {
      expect(done.forced && done.haptics->quarantined);
      expect(done.haptics->active.size() == 1 &&
             done.haptics->active[0].uncertain);
      expect(fake.calls().size() ==
             ((mode == "haptic-zero-failure" || mode == "haptic-uncertain-wire")
                  ? 2
                  : 1));
    }
    rejects([&] { service.vibrate(request).get(); }, "closed");
    if (mode == "haptic-uncertain-wire")
      std::cout << encodeHealthWire(stopValue(*stopped)) << '\n'
                << encodeHealthWire(closedValue(done)) << '\n';
    return checks;
  } else if (mode != "haptic-close")
    throw std::runtime_error("unknown haptic mode");
  auto done = service.close().get();
  expect(!done.forced);
  expect(done.haptics && done.haptics->active.empty() &&
         !done.haptics->quarantined);
  expect(fake.forbiddenCalls == 0);
  return checks;
}
int scenario(const std::string &mode) {
  queueChecks();
  auto q = std::make_shared<RecordQueue>(QueueLimits{});
  auto o = options();
  auto invalid = o;
  invalid.exclusiveSdk = false;
  rejects([&] { SdkBackend b(api(), invalid, q); }, "input");
  invalid = o;
  invalid.coordinates = Vuh{3, 4, 2, 1};
  rejects([&] { SdkBackend b(api(), invalid, q); }, "input");
  auto missing = api();
  missing.CoreSdk_GetRawDeviceData = nullptr;
  rejects([&] { SdkBackend b(missing, o, q); }, "unsupported");
  if (mode.rfind("haptic-", 0) == 0 && mode != "haptic-disabled") {
    fake.hapticsAllowed = true;
    HapticsPolicy policy;
    policy.exclusiveActuators = true;
    policy.maxPower = .8f;
    policy.maxHoldMs = 1000;
    policy.gloves = {
        {42, 7, 5, DeviceFamilyType_MetagloveProHaptics, Side_Left},
        {43, 7, 5, DeviceFamilyType_MetagloveProHaptics, Side_Right}};
    o.haptics = policy;
    if (mode == "haptic-drain")
      o.callbackDrainTimeout = std::chrono::milliseconds(20);
  }
  if (mode == "integrated") {
    o.mode = Mode::integrated;
    o.allowedHosts.clear();
    o.autoUserAssignment = false;
    o.settingsLocation = "fixture/settings";
    o.logLocation = "fixture/logs";
  }
  if (mode == "minimal") {
    o.streams = {Stream::ergonomics};
    o.includeGestureNames = false;
    o.includeRawNodeInfo = false;
  }
  if (mode == "init-failure")
    fake.init = SDKReturnCode_Error;
  if (mode == "register-failure")
    fake.failRegister = true;
  if (mode == "version-failure")
    fake.wrongVersion = true;
  if (mode == "host-failure")
    fake.wrongHost = true;
  if (mode == "shutdown-failure")
    fake.shutdown = SDKReturnCode_Error;
  if (mode == "disconnect-failure")
    fake.disconnect = SDKReturnCode_Error;
  if (mode == "connect-timeout" || mode == "cancel-connect")
    fake.connectCallback = false;
  if (mode == "drain-timeout")
    o.callbackDrainTimeout = std::chrono::milliseconds(20);
  auto backend = std::make_shared<SdkBackend>(api(), o, q);
  Service service(backend, q, mode == "scheduling" ? 2 : 64);
  if (mode == "init-failure" || mode == "register-failure") {
    rejects([&] { service.initialize().get(); }, "sdk");
    auto closed = service.close().get();
    expect(closed.forced == (mode == "init-failure"));
    expect(fake.shutdownCalls == (mode == "register-failure" ? 1 : 0));
    return checks;
  }
  service.initialize().get();
  expect(fake.initCalls == 1);
  expect(fake.connected && fake.disconnected && fake.log);
  rejects([&] { backend->api(); }, "thread");
  expect(backend->close().forced);
  ErgonomicsStream early{};
  emit(2, [&] { fake.ergonomics(&early); });
  expect(backend->stats().preReadySkipped == 1);
  if (mode != "integrated") {
    rejects([&] { service.discover(1, false).get(); }, "permission");
    auto hosts = service.discover(1, true).get();
    expect(hosts.size() == 1);
    expect(hosts[0].ipAddress == "127.0.0.1");
    rejects([&] { service.connect(Host{"foreign", "127.0.0.1", {}}).get(); },
            "permission");
  }
  auto selected = mode == "integrated" ? std::optional<Host>{}
                                       : std::optional<Host>{host()};
  if (mode == "version-failure" || mode == "host-failure" ||
      mode == "connect-timeout") {
    CallOptions call;
    if (mode == "connect-timeout")
      call.expires = Clock::now() + std::chrono::milliseconds(30);
    rejects([&] { service.connect(selected, call).get(); },
            mode == "version-failure" ? "version"
            : mode == "host-failure"  ? "aborted"
                                      : "deadline");
    expect(!backend->stats().ready);
    service.close().get();
    expect(fake.forbiddenCalls == 0);
    return checks;
  }
  if (mode == "cancel-connect") {
    auto connecting = service.connect(selected);
    std::this_thread::sleep_for(std::chrono::milliseconds(10));
    auto closed = service.close();
    rejects([&] { connecting.get(); }, "aborted");
    expect(!closed.get().forced);
    return checks;
  }
  auto connection = service.connect(selected).get();
  expect(connection.sdkVersion == "3.2.1");
  expect(connection.compatible && connection.sessionId == 123);
  expect(read(q).stream == Stream::connected);
  if (mode.rfind("haptic-", 0) == 0)
    return hapticScenario(service, q, mode);
  if (mode == "scheduling") {
    rejects(
        [&] {
          service
              .onOwner(
                  [](Backend &, const Guard &) { return 1; },
                  CallOptions{Clock::now() - std::chrono::milliseconds(1), {}})
              .get();
        },
        "deadline");
    std::promise<void> entered, release;
    auto proceed = release.get_future().share();
    auto active = service.onOwner([&](Backend &, const Guard &) {
      entered.set_value();
      proceed.wait();
      return 1;
    });
    entered.get_future().wait();
    auto cancel = std::make_shared<std::atomic<bool>>(true);
    int ran = 0;
    auto cancelled = service.onOwner(
        [&](Backend &, const Guard &) {
          ran++;
          return 2;
        },
        CallOptions{Clock::now() + std::chrono::seconds(1), cancel});
    auto expired = service.onOwner(
        [&](Backend &, const Guard &) {
          ran++;
          return 2;
        },
        CallOptions{Clock::now() + std::chrono::milliseconds(10), {}});
    rejects(
        [&] {
          service.onOwner([](Backend &, const Guard &) { return 0; }).get();
        },
        "busy");
    std::this_thread::sleep_for(std::chrono::milliseconds(20));
    release.set_value();
    expect(active.get() == 1);
    rejects([&] { cancelled.get(); }, "aborted");
    rejects([&] { expired.get(); }, "deadline");
    expect(ran == 0);
    expect(service.onOwner([](Backend &, const Guard &) { return 3; }).get() ==
           3);
    service
        .onOwner([&](Backend &, const Guard &) {
          rejects(
              [&] {
                service.onOwner([](Backend &, const Guard &) { return 0; })
                    .get();
              },
              "busy");
          return 0;
        })
        .get();
    auto done = service.close();
    expect(!done.get().forced);
    return checks;
  } else if (mode == "queue-overflow") {
    auto limits = q->limits();
    ErgonomicsStream data{};
    for (std::size_t i = 0; i <= limits.records; i++)
      emit(2, [&] { fake.ergonomics(&data); });
    expect(q->stats().failed);
    expect(q->stats().bufferedRecords == 0);
    expect(q->stats().discardedOnClose == limits.records);
    expect(!service.close().get().forced);
    return checks;
  } else if (mode == "callback-overlap") {
    fake.blockGetter = true;
    RawDeviceDataInfo info{};
    info.rawDeviceDataCount = 1;
    std::thread first([&] {
      callback = 7;
      fake.rawDevices(&info);
    });
    while (!fake.getterEntered)
      std::this_thread::yield();
    emit(7, [&] { fake.rawDevices(&info); });
    expect(q->stats().failed);
    fake.blockGetter = false;
    first.join();
    expect(service.close().get().callbacksDrained);
    return checks;
  } else if (mode == "minimal") {
    expect(!fake.landscape && !fake.system && !fake.trackers &&
           !fake.rawDevices && !fake.gestures && !fake.skeletons &&
           !fake.rawSkeletons);
    emit(9, [&] { fake.log(LogSeverity_Debug, "private", 7); });
    expect(q->stats().bufferedRecords == 0);
  } else if (mode == "drain-timeout") {
    fake.blockGetter = true;
    RawDeviceDataInfo info{};
    info.rawDeviceDataCount = 1;
    std::thread callbackThread([&] {
      callback = 7;
      fake.rawDevices(&info);
    });
    while (!fake.getterEntered)
      std::this_thread::yield();
    auto receipt = service.close().get();
    expect(receipt.forced && !receipt.callbacksDrained);
    expect(fake.shutdownCalls == 0);
    fake.blockGetter = false;
    callbackThread.join();
    return checks;
  } else if (mode == "getter-failure" || mode == "gesture-drift" ||
             mode == "gesture-empty" || mode == "count-failure" ||
             mode == "source-disconnect") {
    if (mode == "source-disconnect")
      emit(0, [&] { fake.disconnected(&fake.host); });
    else if (mode == "getter-failure" || mode == "count-failure") {
      fake.getterFailure = mode == "getter-failure";
      fake.wrongCount = mode == "count-failure";
      RawDeviceDataInfo info{};
      info.rawDeviceDataCount = 1;
      emit(7, [&] { fake.rawDevices(&info); });
    } else {
      fake.wrongGesture = mode == "gesture-drift";
      fake.zeroGesture = mode == "gesture-empty";
      GestureStreamInfo info{};
      info.gestureProbabilitiesCount = 1;
      emit(8, [&] { fake.gestures(&info); });
    }
    expect(q->stats().failed);
    const auto closed = service.close().get();
    if (mode == "source-disconnect")
      expect(bool(closed.lastDisconnect));
    expect(fake.forbiddenCalls == 0);
    return checks;
  } else
    callbackRecords(q, mode == "wire");
  auto closed = service.close().get();
  expect(closed.initialized && closed.callbacksDrained);
  expect(closed.forced ==
         (mode == "shutdown-failure" || mode == "disconnect-failure"));
  expect(fake.shutdownCalls == 1 && fake.disconnectCalls == 1);
  expect(closed.physicalConfirmation == "not-reported");
  expect(fake.forbiddenCalls == 0);
  expect(std::get<bool>(field(closedValue(closed), "callbacksDrained").data));
  expect(integer(field(connectionValue(connection), "sessionId")) == 123);
  const auto count = backend->stats().lateCallbacks;
  fake.connected(&fake.host);
  expect(backend->stats().lateCallbacks == count + 1);
  auto nextQ = std::make_shared<RecordQueue>(QueueLimits{});
  auto next = std::make_shared<SdkBackend>(api(), options(), nextQ);
  Service second(next, nextQ);
  rejects([&] { second.initialize().get(); }, "sdk-context-used");
  expect(!second.close().get().initialized);
  return checks;
}
} // namespace
int main(int argc, char **argv) {
  try {
    std::string mode = argc > 1 ? argv[1] : "normal";
    if (mode == "--gateway" || mode == "--gateway-log" ||
        mode == "--gateway-zero-failure") {
      fake.hapticsAllowed = true;
      if (mode == "--gateway-zero-failure")
        fake.zeroCode = SDKReturnCode_Error;
      return runManusSdkGateway(api(), [mode] {
        if (mode == "--gateway-log")
          std::cout << "fixture diagnostic\n";
        Landscape landscape{};
        landscape.gloveDevices.gloveCount = 1;
        landscape.gloveDevices.gloves[0] = fake.outputGlove;
        if (fake.landscape)
          emit(1, [&] { fake.landscape(&landscape); });
        ErgonomicsStream data{};
        data.publishTime.time = UINT64_MAX;
        data.dataCount = 1;
        data.data[0].id = 42;
        data.data[0].data[0] = -0.0f;
        if (fake.ergonomics)
          emit(2, [&] { fake.ergonomics(&data); });
      });
    }
    auto passed = scenario(mode);
    if (mode != "wire" && mode != "haptic-wire" &&
        mode != "haptic-uncertain-wire")
      std::cout << "{\"nativeChecks\":" << passed << ",\"scenario\":\"" << mode
                << "\",\"sdkRuntimeExecuted\":false,\"physicalOutput\":false}";
    return 0;
  } catch (const std::exception &e) {
    std::cerr << e.what();
    return 1;
  }
}
