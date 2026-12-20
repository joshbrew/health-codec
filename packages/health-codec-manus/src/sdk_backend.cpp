#include "health_codec_manus/sdk_backend.hpp"
#include "health_codec_manus/sdk_values.hpp"
#include <algorithm>
#include <cmath>
#include <cstring>
#include <set>
namespace health_codec_manus {
namespace {
bool text(const std::string &s, std::size_t max, bool empty = false) {
  return (empty || !s.empty()) && s.size() < max &&
         s.find('\0') == std::string::npos && validUtf8(s.data(), s.size());
}
void success(SDKReturnCode code, const char *operation) {
  if (code != SDKReturnCode_Success)
    throw Error("sdk", true, operation, static_cast<std::int32_t>(code));
}
template <std::size_t N> std::string stringOf(const char (&s)[N]) {
  auto end = static_cast<const char *>(std::memchr(s, 0, N));
  if (!end || !validUtf8(s, static_cast<std::size_t>(end - s)))
    throw Error("format", true);
  return std::string(s, end);
}
std::pair<std::string, Value> entry(const char *name, Value value) {
  return {name, std::move(value)};
}
template <class... P> Value object(Budget &b, P... fields) {
  b.charge(1, 64 + sizeof...(P) * 32);
  Value::Object out;
  out.reserve(sizeof...(P));
  (out.emplace_back(std::move(fields)), ...);
  return Value(std::move(out));
}
std::uint64_t monotonic() {
  return static_cast<std::uint64_t>(
      std::chrono::duration_cast<std::chrono::nanoseconds>(
          Clock::now().time_since_epoch())
          .count());
}
} // namespace
struct SdkBackend::State : std::enable_shared_from_this<State> {
  SdkApi api;
  SdkOptions options;
  std::shared_ptr<RecordQueue> queue;
  std::array<bool, 11> enabled{};
  std::array<std::mutex, 11> streamLocks;
  std::atomic<bool> accepting{false}, revoked{false}, ready{false},
      connected{false};
  std::atomic<std::uint64_t> callbacks{0}, preReadySkipped{0}, lateCallbacks{0};
  std::mutex callbackMutex, connectionMutex;
  std::condition_variable drained, connectionChanged;
  std::size_t inFlight = 0;
  std::thread::id owner;
  bool attempted = false, initialized = false, connectAttempted = false,
       closed = false;
  std::optional<Host> expected, connectedHost;
  Closed receipt;
  struct OutputSlot {
    GloveAuthorization authorization;
    std::optional<GloveLandscapeData> binding;
    bool active = false, uncertain = false, stopFinal = false;
    std::uint64_t cueId = 0;
    Clock::time_point expires;
    std::optional<StopReceipt> lastStop;
  };
  std::vector<OutputSlot> outputs;
  bool outputQuarantined = false;
  std::uint64_t nextCue = 0;
  struct Router {
    std::mutex mutex;
    bool used = false;
    std::shared_ptr<State> target;
  };
  // One process-lifetime router,including during C++ static teardown. Untagged
  // late callbacks never target another session or touch destroyed SDK state.
  static Router &router() {
    static auto *r = new Router;
    return *r;
  }
  State(SdkApi a, SdkOptions o, std::shared_ptr<RecordQueue> q)
      : api(a), options(std::move(o)), queue(std::move(q)) {
    if (options.haptics) {
      outputs.reserve(options.haptics->gloves.size());
      for (const auto &g : options.haptics->gloves) {
        OutputSlot slot;
        slot.authorization = g;
        outputs.push_back(std::move(slot));
      }
    }
  }
  OutputSlot &output(std::uint32_t id) {
    if (!options.haptics)
      throw Error("unsupported");
    for (auto &slot : outputs)
      if (slot.authorization.id == id)
        return slot;
    throw Error("permission");
  }
  static std::uint64_t nanos(Clock::time_point t) {
    return static_cast<std::uint64_t>(
        std::chrono::duration_cast<std::chrono::nanoseconds>(
            t.time_since_epoch())
            .count());
  }
  static bool version(const Version &a, const Version &b) {
    return a.major == b.major && a.minor == b.minor && a.patch == b.patch &&
           stringOf(a.label) == stringOf(b.label) &&
           stringOf(a.sha) == stringOf(b.sha) &&
           stringOf(a.tag) == stringOf(b.tag);
  }
  bool identity(const OutputSlot &slot, const GloveLandscapeData &g) {
    const auto &a = slot.authorization;
    // Validate all named fields/strings before retaining native identity. No
    // ABI/padding comparison.
    Budget budget{262144, 10000};
    (void)sdkValue(g, budget);
    if (g.id != a.id || g.familyType != a.familyType || g.side != a.side ||
        g.dongleID != a.dongleID || g.netDeviceID != a.netDeviceID ||
        !g.isHaptics || g.excluded)
      return false;
    if (!slot.binding)
      return true;
    const auto &b = *slot.binding;
    return b.classType == g.classType && b.pairedState == g.pairedState &&
           b.firmwareTimestamp.time == g.firmwareTimestamp.time &&
           version(b.hardwareVersion, g.hardwareVersion) &&
           version(b.firmwareVersion, g.firmwareVersion);
  }
  HapticsStatus outputStatus() const {
    HapticsStatus status;
    status.enabled = bool(options.haptics);
    status.quarantined = outputQuarantined;
    for (const auto &slot : outputs) {
      if (slot.active)
        status.active.push_back({slot.authorization.id, slot.cueId,
                                 nanos(slot.expires), slot.uncertain});
      if (slot.lastStop)
        status.lastStops.push_back(*slot.lastStop);
    }
    return status;
  }
  StopReceipt stop(OutputSlot &slot, const char *reason) {
    if (slot.active && slot.stopFinal)
      return *slot.lastStop;
    StopReceipt result;
    result.gloveId = slot.authorization.id;
    result.reason = reason;
    if (!slot.active)
      return result; // Never zero an actuator this context has not driven.
    result.cueId = slot.cueId;
    result.outcome = "unconfirmed";
    try {
      if (initialized && connected) {
        GloveLandscapeData current{};
        auto code =
            api.CoreSdk_GetDataForGlove_UsingGloveId(result.gloveId, &current);
        result.lookupCode = static_cast<std::int32_t>(code);
        if (code == SDKReturnCode_Success && identity(slot, current) &&
            connected) {
          result.identityVerified = true;
          result.attempted = true;
          const std::array<float, 5> zero{};
          code =
              api.CoreSdk_VibrateFingersForGlove(result.gloveId, zero.data());
          result.sdkCode = static_cast<std::int32_t>(code);
          if (code == SDKReturnCode_Success) {
            result.outcome = "sdk-zero-dispatched";
            slot.active = false;
            slot.uncertain = false;
          }
        }
      }
    } catch (...) { /* Preserve an explicitly unconfirmed stop,never retry
                       implicitly. */
    }
    if (result.outcome == "unconfirmed") {
      slot.uncertain = true;
      outputQuarantined = true;
    }
    slot.stopFinal = true;
    slot.lastStop = result;
    return result;
  }
  void check() const {
    if (revoked)
      throw Error("aborted", true);
  }
  template <class F> void native(const char *op, F fn) {
    check();
    success(fn(), op);
  }
  Host host(const ManusHost &h, Budget &b) {
    return {stringOf(h.hostName), stringOf(h.ipAddress), sdkValue(h, b)};
  }
  template <Stream S, class F> static void dispatch(F fn) noexcept {
    std::shared_ptr<State> s;
    {
      auto &r = router();
      std::lock_guard<std::mutex> l(r.mutex);
      s = r.target;
    }
    if (!s)
      return;
    {
      std::lock_guard<std::mutex> l(s->callbackMutex);
      if (!s->accepting) {
        s->lateCallbacks++;
        return;
      }
      s->inFlight++;
    }
    s->callbacks++;
    try {
      const auto index = static_cast<std::size_t>(S);
      if constexpr (S == Stream::log) {
        if (!s->enabled[index]) {
          s->finish();
          return;
        }
      }
      if constexpr (S != Stream::connected && S != Stream::disconnected &&
                    S != Stream::log) {
        if (!s->ready) {
          s->preReadySkipped++;
          s->finish();
          return;
        }
      }
      std::unique_lock<std::mutex> stream(s->streamLocks[index],
                                          std::try_to_lock);
      if (!stream.owns_lock())
        throw Error("callback-overlap", true);
      auto limits = s->queue->limits();
      Budget b{limits.frameBytes, limits.frameValues};
      const auto time = monotonic();
      auto payload = fn(*s, b);
      if (!s->revoked)
        s->queue->push({S, 0, time, std::move(payload), b.bytes});
    } catch (const Error &e) {
      s->queue->fail(e);
    } catch (...) {
      s->queue->fail(Error("source", true));
    }
    s->finish();
  }
  void finish() noexcept {
    std::lock_guard<std::mutex> l(callbackMutex);
    --inFlight;
    drained.notify_all();
  }
  static void onConnect(const ManusHost *const p) noexcept {
    dispatch<Stream::connected>([p](State &s, Budget &b) {
      if (!p)
        throw Error("format", true);
      auto h = s.host(*p, b);
      {
        std::lock_guard<std::mutex> l(s.connectionMutex);
        if (!s.connectAttempted)
          throw Error("identity", true);
        if (s.options.mode == Mode::remote &&
            (!s.expected ||
             (!s.expected->hostName.empty() &&
              h.hostName != s.expected->hostName) ||
             (!s.expected->ipAddress.empty() &&
              h.ipAddress != s.expected->ipAddress)))
          throw Error("identity", true);
        if (s.connected)
          throw Error("identity", true);
        s.connectedHost = h;
        s.connected = true;
      }
      s.connectionChanged.notify_all();
      return std::move(h.native);
    });
  }
  static void onDisconnect(const ManusHost *const p) noexcept {
    dispatch<Stream::disconnected>([p](State &s, Budget &b) {
      if (!p)
        throw Error("format", true);
      auto v = sdkValue(*p, b);
      s.connected = false;
      s.ready = false;
      {
        std::lock_guard<std::mutex> l(s.connectionMutex);
        s.receipt.lastDisconnect = v;
      }
      // Disconnection is terminal;there is no implicit reconnect or stale
      // buffer reuse.
      s.queue->fail(Error("transport", true));
      s.connectionChanged.notify_all();
      return v;
    });
  }
  static void onLog(LogSeverity severity, const char *const p,
                    std::uint32_t length) noexcept {
    dispatch<Stream::log>([=](State &s, Budget &b) {
      if (length > s.options.maxLogBytes || (!p && length))
        throw Error("capacity", true);
      b.charge(length, length);
      Value::Bytes data;
      if (length)
        data.assign(reinterpret_cast<const std::uint8_t *>(p),
                    reinterpret_cast<const std::uint8_t *>(p) + length);
      return object(b, entry("severity", sdkValue(severity, b)),
                    entry("length", sdkValue(length, b)),
                    entry("bytes", Value(std::move(data))));
    });
  }
  static void onLandscape(const Landscape *const p) noexcept {
    dispatch<Stream::landscape>([p](State &s, Budget &b) {
      if (!p)
        throw Error("format", true);
      auto body = sdkValue(*p, b);
      Value::Object fields;
      fields.emplace_back("landscape", std::move(body));
      if (s.options.includeGestureNames) {
        if (p->gestureCount > s.options.maxGesturesPerSet)
          throw Error("capacity", true);
        b.charge(0, p->gestureCount * sizeof(GestureLandscapeData));
        std::vector<GestureLandscapeData> names(p->gestureCount);
        if (!names.empty())
          s.native("CoreSdk_GetGestureLandscapeData", [&] {
            return s.api.CoreSdk_GetGestureLandscapeData(
                names.data(), static_cast<std::uint32_t>(names.size()));
          });
        Value::Array values;
        values.reserve(names.size());
        for (const auto &n : names)
          values.push_back(sdkValue(n, b));
        fields.emplace_back("gestureNames", Value(std::move(values)));
      }
      b.charge(1, 64);
      return Value(std::move(fields));
    });
  }
  static void onErgonomics(const ErgonomicsStream *const p) noexcept {
    dispatch<Stream::ergonomics>([p](State &, Budget &b) {
      if (!p)
        throw Error("format", true);
      return sdkValue(*p, b);
    });
  }
  static void onSystem(const SystemMessage *const p) noexcept {
    dispatch<Stream::system>([p](State &, Budget &b) {
      if (!p)
        throw Error("format", true);
      return sdkValue(*p, b);
    });
  }
  static void onTrackers(const TrackerStreamInfo *const p) noexcept {
    dispatch<Stream::trackers>([p](State &s, Budget &b) {
      if (!p)
        throw Error("format", true);
      if (p->trackerCount > MAX_NUMBER_OF_TRACKERS)
        throw Error("capacity", true);
      auto info = sdkValue(*p, b);
      Value::Array rows;
      rows.reserve(p->trackerCount);
      for (std::uint32_t i = 0; i < p->trackerCount; i++) {
        TrackerData data{};
        s.native("CoreSdk_GetTrackerData",
                 [&] { return s.api.CoreSdk_GetTrackerData(i, &data); });
        rows.push_back(sdkValue(data, b));
      }
      return object(b, entry("info", std::move(info)),
                    entry("trackers", Value(std::move(rows))));
    });
  }
  template <bool Raw>
  static void skeleton(const SkeletonStreamInfo *const p) noexcept {
    constexpr auto stream = Raw ? Stream::rawSkeletons : Stream::skeletons;
    dispatch<stream>([p](State &s, Budget &b) {
      if (!p)
        throw Error("format", true);
      if (p->skeletonsCount > MAX_NUMBER_OF_SKELETONS)
        throw Error("capacity", true);
      auto info = sdkValue(*p, b);
      Value::Array skeletons;
      skeletons.reserve(p->skeletonsCount);
      for (std::uint32_t i = 0; i < p->skeletonsCount; i++) {
        std::conditional_t<Raw, RawSkeletonInfo, SkeletonInfo> data{};
        if constexpr (Raw)
          s.native("CoreSdk_GetRawSkeletonInfo",
                   [&] { return s.api.CoreSdk_GetRawSkeletonInfo(i, &data); });
        else
          s.native("CoreSdk_GetSkeletonInfo",
                   [&] { return s.api.CoreSdk_GetSkeletonInfo(i, &data); });
        if (data.nodesCount > s.options.maxNodesPerSkeleton)
          throw Error("capacity", true);
        b.charge(0, data.nodesCount * sizeof(SkeletonNode));
        std::vector<SkeletonNode> nodes(data.nodesCount);
        if (!nodes.empty()) {
          if constexpr (Raw)
            s.native("CoreSdk_GetRawSkeletonData", [&] {
              return s.api.CoreSdk_GetRawSkeletonData(i, nodes.data(),
                                                      data.nodesCount);
            });
          else
            s.native("CoreSdk_GetSkeletonData", [&] {
              return s.api.CoreSdk_GetSkeletonData(i, nodes.data(),
                                                   data.nodesCount);
            });
        }
        Value::Array values;
        values.reserve(nodes.size());
        for (const auto &n : nodes)
          values.push_back(sdkValue(n, b));
        Value::Object item;
        item.emplace_back("info", sdkValue(data, b));
        item.emplace_back("nodes", Value(std::move(values)));
        if constexpr (Raw) {
          if (s.options.includeRawNodeInfo) {
            std::uint32_t count = 0;
            s.native("CoreSdk_GetRawSkeletonNodeCount", [&] {
              return s.api.CoreSdk_GetRawSkeletonNodeCount(data.gloveId,
                                                           &count);
            });
            if (count > s.options.maxNodesPerSkeleton)
              throw Error("capacity", true);
            b.charge(0, count * sizeof(NodeInfo));
            std::vector<NodeInfo> metadata(count);
            if (count)
              s.native("CoreSdk_GetRawSkeletonNodeInfoArray", [&] {
                return s.api.CoreSdk_GetRawSkeletonNodeInfoArray(
                    data.gloveId, metadata.data(), count);
              });
            Value::Array nodeInfo;
            nodeInfo.reserve(count);
            for (const auto &n : metadata)
              nodeInfo.push_back(sdkValue(n, b));
            item.emplace_back("nodeInfo", Value(std::move(nodeInfo)));
          }
        }
        b.charge(1, 96);
        skeletons.emplace_back(std::move(item));
      }
      return object(b, entry("info", std::move(info)),
                    entry("skeletons", Value(std::move(skeletons))));
    });
  }
  static void onSkeletons(const SkeletonStreamInfo *const p) noexcept {
    skeleton<false>(p);
  }
  static void onRawSkeletons(const SkeletonStreamInfo *const p) noexcept {
    skeleton<true>(p);
  }
  static void onRawDevices(const RawDeviceDataInfo *const p) noexcept {
    dispatch<Stream::rawDevices>([p](State &s, Budget &b) {
      if (!p)
        throw Error("format", true);
      if (p->rawDeviceDataCount > MAX_NUMBER_OF_GLOVES)
        throw Error("capacity", true);
      auto info = sdkValue(*p, b);
      Value::Array devices;
      devices.reserve(p->rawDeviceDataCount);
      for (std::uint32_t i = 0; i < p->rawDeviceDataCount; i++) {
        RawDeviceData data{};
        s.native("CoreSdk_GetRawDeviceData",
                 [&] { return s.api.CoreSdk_GetRawDeviceData(i, &data); });
        devices.push_back(sdkValue(data, b));
      }
      return object(b, entry("info", std::move(info)),
                    entry("devices", Value(std::move(devices))));
    });
  }
  static void onGestures(const GestureStreamInfo *const p) noexcept {
    dispatch<Stream::gestures>([p](State &s, Budget &b) {
      if (!p)
        throw Error("format", true);
      if (p->gestureProbabilitiesCount > s.options.maxGestureSets)
        throw Error("capacity", true);
      auto info = sdkValue(*p, b);
      Value::Array sets;
      sets.reserve(p->gestureProbabilitiesCount);
      for (std::uint32_t i = 0; i < p->gestureProbabilitiesCount; i++) {
        Value::Array chunks;
        std::uint32_t read = 0, total = 0, id = 0;
        bool isUser = false;
        do {
          GestureProbabilities data{};
          s.native("CoreSdk_GetGestureStreamData", [&] {
            return s.api.CoreSdk_GetGestureStreamData(i, read, &data);
          });
          if (data.totalGestureCount > s.options.maxGesturesPerSet ||
              data.gestureCount > MAX_GESTURE_DATA_CHUNK_SIZE)
            throw Error("capacity", true);
          if (read == 0) {
            total = data.totalGestureCount;
            id = data.id;
            isUser = data.isUserID;
          }
          if (data.id != id || data.isUserID != isUser ||
              data.totalGestureCount != total ||
              data.gestureCount > total - read ||
              (!data.gestureCount && read < total))
            throw Error("format", true);
          chunks.push_back(sdkValue(data, b));
          read += data.gestureCount;
        } while (read < total);
        b.charge(1, 32);
        sets.push_back(object(b, entry("sourceIndex", sdkValue(i, b)),
                              entry("chunks", Value(std::move(chunks)))));
      }
      return object(b, entry("info", std::move(info)),
                    entry("sets", Value(std::move(sets))));
    });
  }
};

SdkBackend::SdkBackend(SdkApi api, SdkOptions o,
                       std::shared_ptr<RecordQueue> q) {
  if (!q || !o.exclusiveSdk || !o.endpointRawAccess ||
      !text(o.expectedSdkVersion, MAX_NUM_CHARS_IN_VERSION) ||
      o.maxDiscoverySeconds < 1 || o.maxDiscoverySeconds > 30 ||
      o.maxNodesPerSkeleton < 1 || o.maxNodesPerSkeleton > 16384 ||
      o.maxGesturesPerSet < 1 || o.maxGesturesPerSet > 65536 ||
      o.maxGestureSets < 1 || o.maxGestureSets > 64 || o.maxLogBytes < 1 ||
      o.maxLogBytes > 1048576 || o.callbackDrainTimeout.count() < 1 ||
      o.callbackDrainTimeout > std::chrono::seconds(30))
    throw Error("input");
  if (o.mode != Mode::remote && o.mode != Mode::integrated)
    throw Error("input");
  std::visit(
      [](const auto &c) {
        if (!std::isfinite(c.unitScale) || c.unitScale <= 0)
          throw Error("input");
        if constexpr (std::is_same_v<std::decay_t<decltype(c)>, Vuh>) {
          const int axes[] = {-1, 2, 1, 0, 0, 1, 2};
          if (c.view < 1 || c.view > 6 || c.up < 1 || c.up > 6 ||
              (c.handedness != 1 && c.handedness != 2) ||
              axes[c.view] == axes[c.up])
            throw Error("input");
        } else {
          const int axes[] = {-1, 2, 0, 1, 1, 0, 2};
          if (c.x < 1 || c.x > 6 || c.y < 1 || c.y > 6 || c.z < 1 || c.z > 6 ||
              axes[c.x] == axes[c.y] || axes[c.x] == axes[c.z] ||
              axes[c.y] == axes[c.z])
            throw Error("input");
        }
      },
      o.coordinates);
  if (o.allowedHosts.size() > 32 || o.streams.size() > 11)
    throw Error("input");
  if (o.haptics) {
    const auto &p = *o.haptics;
    if (!p.exclusiveActuators || p.gloves.empty() || p.gloves.size() > 32 ||
        !p.maxHoldMs || p.maxHoldMs > 10000 || !std::isfinite(p.maxPower) ||
        p.maxPower <= 0 || p.maxPower > 1)
      throw Error("input");
    std::set<std::uint32_t> ids;
    for (const auto &g : p.gloves)
      if (!g.id || (g.side != 1 && g.side != 2) || !ids.insert(g.id).second)
        throw Error("input");
  }
  if (o.mode == Mode::remote) {
    if (o.allowedHosts.empty() || o.autoUserAssignment || o.settingsLocation ||
        o.logLocation)
      throw Error("input");
  } else if (!o.allowedHosts.empty() || !o.autoUserAssignment ||
             o.allowNetworkDiscovery)
    throw Error("input");
  for (const auto &h : o.allowedHosts)
    if (!text(h.first, MAX_NUM_CHARS_IN_HOST_NAME, true) ||
        !text(h.second, MAX_NUM_CHARS_IN_IP_ADDRESS, true) ||
        (h.first.empty() && h.second.empty()))
      throw Error("input");
  for (const auto &path : {o.settingsLocation, o.logLocation})
    if (path && !text(*path, 4097))
      throw Error("input");
  auto s = std::make_shared<State>(api, std::move(o), std::move(q));
  for (auto stream : s->options.streams) {
    auto index = static_cast<unsigned>(stream);
    if (index >= 11 || s->enabled[index])
      throw Error("input");
    s->enabled[index] = true;
  }
  if (s->options.includeGestureNames &&
      !s->enabled[static_cast<unsigned>(Stream::landscape)])
    throw Error("input");
  if (s->options.includeRawNodeInfo &&
      !s->enabled[static_cast<unsigned>(Stream::rawSkeletons)])
    throw Error("input");
  const auto require = [](auto pointer) {
    if (!pointer)
      throw Error("unsupported");
  };
  require(api.CoreSdk_ShutDown);
  require(api.CoreSdk_SetSessionType);
  require(api.CoreSdk_ConnectToHost);
  require(api.CoreSdk_Disconnect);
  require(api.CoreSdk_GetVersionsAndCheckCompatibility);
  require(api.CoreSdk_GetSessionId);
  require(api.CoreSdk_RegisterCallbackForOnConnect);
  require(api.CoreSdk_RegisterCallbackForOnDisconnect);
  require(api.CoreSdk_RegisterCallbackForOnLog);
  if (s->options.haptics) {
    require(api.CoreSdk_GetDataForGlove_UsingGloveId);
    require(api.CoreSdk_VibrateFingersForGlove);
  }
  if (std::holds_alternative<Vuh>(s->options.coordinates))
    require(api.CoreSdk_InitializeCoordinateSystemWithVUH);
  else
    require(api.CoreSdk_InitializeCoordinateSystemWithDirection);
  if (s->options.mode == Mode::integrated) {
    require(api.CoreSdk_InitializeIntegrated);
    require(api.CoreSdk_SetAutoUserAssignment);
    require(api.CoreSdk_GetAutoUserAssignment);
    if (s->options.settingsLocation)
      require(api.CoreSdk_SetSettingsLocation);
    if (s->options.logLocation)
      require(api.CoreSdk_SetLogLocation);
  } else {
    require(api.CoreSdk_InitializeCore);
    require(api.CoreSdk_LookForHosts);
    require(api.CoreSdk_GetNumberOfAvailableHostsFound);
    require(api.CoreSdk_GetAvailableHostsFound);
  }
  for (auto stream : s->options.streams)
    switch (stream) {
    case Stream::landscape:
      require(api.CoreSdk_RegisterCallbackForLandscapeStream);
      if (s->options.includeGestureNames)
        require(api.CoreSdk_GetGestureLandscapeData);
      break;
    case Stream::ergonomics:
      require(api.CoreSdk_RegisterCallbackForErgonomicsStream);
      break;
    case Stream::system:
      require(api.CoreSdk_RegisterCallbackForSystemStream);
      break;
    case Stream::trackers:
      require(api.CoreSdk_RegisterCallbackForTrackerStream);
      require(api.CoreSdk_GetTrackerData);
      break;
    case Stream::skeletons:
      require(api.CoreSdk_RegisterCallbackForSkeletonStream);
      require(api.CoreSdk_GetSkeletonInfo);
      require(api.CoreSdk_GetSkeletonData);
      break;
    case Stream::rawSkeletons:
      require(api.CoreSdk_RegisterCallbackForRawSkeletonStream);
      require(api.CoreSdk_GetRawSkeletonInfo);
      require(api.CoreSdk_GetRawSkeletonData);
      if (s->options.includeRawNodeInfo) {
        require(api.CoreSdk_GetRawSkeletonNodeCount);
        require(api.CoreSdk_GetRawSkeletonNodeInfoArray);
      }
      break;
    case Stream::rawDevices:
      require(api.CoreSdk_RegisterCallbackForRawDeviceDataStream);
      require(api.CoreSdk_GetRawDeviceData);
      break;
    case Stream::gestures:
      require(api.CoreSdk_RegisterCallbackForGestureStream);
      require(api.CoreSdk_GetGestureStreamData);
      break;
    default:
      break;
    }
  state_ = std::move(s);
}
SdkBackend::~SdkBackend() = default;
void SdkBackend::owner() const {
  if (state_->owner != std::this_thread::get_id())
    throw Error("thread");
}
const SdkApi &SdkBackend::api() const {
  owner();
  if (!state_->initialized || state_->closed || state_->revoked)
    throw Error("state");
  return state_->api;
}
void SdkBackend::initialize(const Guard &guard) {
  auto &s = *state_;
  if (s.attempted || s.revoked || s.closed)
    throw Error("state");
  guard();
  {
    auto &r = State::router();
    std::lock_guard<std::mutex> l(r.mutex);
    if (r.used)
      throw Error("sdk-context-used");
    r.used = true;
    r.target = state_;
  }
  s.owner = std::this_thread::get_id();
  s.attempted = true;
  s.accepting = true;
  guard();
  auto code = s.options.mode == Mode::remote
                  ? s.api.CoreSdk_InitializeCore()
                  : s.api.CoreSdk_InitializeIntegrated();
  s.receipt.initializeCode = static_cast<std::int32_t>(code);
  s.initialized = code == SDKReturnCode_Success;
  success(code, s.options.mode == Mode::remote
                    ? "CoreSdk_InitializeCore"
                    : "CoreSdk_InitializeIntegrated");
  const auto invoke = [&](const char *name, auto fn) {
    guard();
    success(fn(), name);
  };
  // Capture/suppress SDK diagnostics before subsequent configuration calls.
  invoke("CoreSdk_RegisterCallbackForOnLog",
         [&] { return s.api.CoreSdk_RegisterCallbackForOnLog(&State::onLog); });
  invoke("CoreSdk_SetSessionType",
         [&] { return s.api.CoreSdk_SetSessionType(SessionType_CoreSDK); });
  if (s.options.mode == Mode::integrated) {
    if (s.options.settingsLocation)
      invoke("CoreSdk_SetSettingsLocation", [&] {
        return s.api.CoreSdk_SetSettingsLocation(
            s.options.settingsLocation->c_str());
      });
    if (s.options.logLocation)
      invoke("CoreSdk_SetLogLocation", [&] {
        return s.api.CoreSdk_SetLogLocation(s.options.logLocation->c_str());
      });
    invoke("CoreSdk_SetAutoUserAssignment", [&] {
      return s.api.CoreSdk_SetAutoUserAssignment(*s.options.autoUserAssignment);
    });
    bool readback = false;
    invoke("CoreSdk_GetAutoUserAssignment",
           [&] { return s.api.CoreSdk_GetAutoUserAssignment(&readback); });
    if (readback != *s.options.autoUserAssignment)
      throw Error("state", true);
  }
  invoke("CoreSdk_RegisterCallbackForOnConnect", [&] {
    return s.api.CoreSdk_RegisterCallbackForOnConnect(&State::onConnect);
  });
  invoke("CoreSdk_RegisterCallbackForOnDisconnect", [&] {
    return s.api.CoreSdk_RegisterCallbackForOnDisconnect(&State::onDisconnect);
  });
  for (auto stream : s.options.streams)
    switch (stream) {
    case Stream::landscape:
      invoke("CoreSdk_RegisterCallbackForLandscapeStream", [&] {
        return s.api.CoreSdk_RegisterCallbackForLandscapeStream(
            &State::onLandscape);
      });
      break;
    case Stream::ergonomics:
      invoke("CoreSdk_RegisterCallbackForErgonomicsStream", [&] {
        return s.api.CoreSdk_RegisterCallbackForErgonomicsStream(
            &State::onErgonomics);
      });
      break;
    case Stream::system:
      invoke("CoreSdk_RegisterCallbackForSystemStream", [&] {
        return s.api.CoreSdk_RegisterCallbackForSystemStream(&State::onSystem);
      });
      break;
    case Stream::trackers:
      invoke("CoreSdk_RegisterCallbackForTrackerStream", [&] {
        return s.api.CoreSdk_RegisterCallbackForTrackerStream(
            &State::onTrackers);
      });
      break;
    case Stream::skeletons:
      invoke("CoreSdk_RegisterCallbackForSkeletonStream", [&] {
        return s.api.CoreSdk_RegisterCallbackForSkeletonStream(
            &State::onSkeletons);
      });
      break;
    case Stream::rawSkeletons:
      invoke("CoreSdk_RegisterCallbackForRawSkeletonStream", [&] {
        return s.api.CoreSdk_RegisterCallbackForRawSkeletonStream(
            &State::onRawSkeletons);
      });
      break;
    case Stream::rawDevices:
      invoke("CoreSdk_RegisterCallbackForRawDeviceDataStream", [&] {
        return s.api.CoreSdk_RegisterCallbackForRawDeviceDataStream(
            &State::onRawDevices);
      });
      break;
    case Stream::gestures:
      invoke("CoreSdk_RegisterCallbackForGestureStream", [&] {
        return s.api.CoreSdk_RegisterCallbackForGestureStream(
            &State::onGestures);
      });
      break;
    default:
      break;
    }
  std::visit(
      [&](const auto &c) {
        if constexpr (std::is_same_v<std::decay_t<decltype(c)>, Vuh>) {
          CoordinateSystemVUH value{};
          value.view = static_cast<AxisView>(c.view);
          value.up = static_cast<AxisPolarity>(c.up);
          value.handedness = static_cast<Side>(c.handedness);
          value.unitScale = c.unitScale;
          invoke("CoreSdk_InitializeCoordinateSystemWithVUH", [&] {
            return s.api.CoreSdk_InitializeCoordinateSystemWithVUH(
                value, s.options.useWorldCoordinates);
          });
        } else {
          CoordinateSystemDirection value{};
          value.x = static_cast<AxisDirection>(c.x);
          value.y = static_cast<AxisDirection>(c.y);
          value.z = static_cast<AxisDirection>(c.z);
          value.unitScale = c.unitScale;
          invoke("CoreSdk_InitializeCoordinateSystemWithDirection", [&] {
            return s.api.CoreSdk_InitializeCoordinateSystemWithDirection(
                value, s.options.useWorldCoordinates);
          });
        }
      },
      s.options.coordinates);
  guard();
}
std::vector<Host> SdkBackend::discover(std::uint32_t seconds, bool loopback,
                                       const Guard &guard) {
  auto &s = *state_;
  owner();
  if (!s.initialized || s.connectAttempted || s.closed)
    throw Error("state");
  if (s.options.mode != Mode::remote ||
      (!loopback && !s.options.allowNetworkDiscovery))
    throw Error("permission");
  if (!seconds || seconds > s.options.maxDiscoverySeconds)
    throw Error("input");
  guard();
  s.native("CoreSdk_LookForHosts",
           [&] { return s.api.CoreSdk_LookForHosts(seconds, loopback); });
  guard();
  std::uint32_t count = 0;
  s.native("CoreSdk_GetNumberOfAvailableHostsFound", [&] {
    return s.api.CoreSdk_GetNumberOfAvailableHostsFound(&count);
  });
  guard();
  if (count > MAX_NUMBER_OF_HOSTS)
    throw Error("capacity", true);
  auto limits = s.queue->limits();
  Budget b{limits.frameBytes, limits.frameValues};
  b.charge(0, count * sizeof(ManusHost));
  std::vector<ManusHost> hosts(count);
  if (count)
    s.native("CoreSdk_GetAvailableHostsFound", [&] {
      return s.api.CoreSdk_GetAvailableHostsFound(hosts.data(), count);
    });
  guard();
  std::vector<Host> results;
  results.reserve(count);
  for (const auto &h : hosts)
    results.push_back(s.host(h, b));
  return results;
}
ConnectionInfo SdkBackend::connect(std::optional<Host> input,
                                   Clock::time_point expires,
                                   const Guard &guard) {
  auto &s = *state_;
  owner();
  if (!s.initialized || s.connectAttempted || s.closed)
    throw Error("state");
  ManusHost native{};
  if (s.options.mode == Mode::integrated) {
    if (input)
      throw Error("input");
  } else {
    if (!input || !text(input->hostName, MAX_NUM_CHARS_IN_HOST_NAME, true) ||
        !text(input->ipAddress, MAX_NUM_CHARS_IN_IP_ADDRESS, true))
      throw Error("input");
    if (std::find(s.options.allowedHosts.begin(), s.options.allowedHosts.end(),
                  std::make_pair(input->hostName, input->ipAddress)) ==
        s.options.allowedHosts.end())
      throw Error("permission");
    std::copy(input->hostName.begin(), input->hostName.end(), native.hostName);
    std::copy(input->ipAddress.begin(), input->ipAddress.end(),
              native.ipAddress);
    // Only address fields drive the native connection;caller metadata never
    // overrides SDK version results.
  }
  guard();
  {
    std::lock_guard<std::mutex> l(s.connectionMutex);
    s.expected = input;
    s.connectAttempted = true;
  }
  s.native("CoreSdk_ConnectToHost",
           [&] { return s.api.CoreSdk_ConnectToHost(native); });
  guard();
  {
    std::unique_lock<std::mutex> l(s.connectionMutex);
    s.connectionChanged.wait_until(l, expires,
                                   [&] { return s.connected || s.revoked; });
    if (!s.connected) {
      guard();
      throw Error("deadline", true);
    }
  }
  guard();
  ManusVersion sdk{}, core{};
  bool compatible = false;
  s.native("CoreSdk_GetVersionsAndCheckCompatibility", [&] {
    return s.api.CoreSdk_GetVersionsAndCheckCompatibility(&sdk, &core,
                                                          &compatible);
  });
  guard();
  auto sdkVersion = stringOf(sdk.versionInfo),
       coreVersion = stringOf(core.versionInfo);
  if (!compatible || sdkVersion != s.options.expectedSdkVersion)
    throw Error("version", true);
  std::uint32_t id = 0;
  s.native("CoreSdk_GetSessionId",
           [&] { return s.api.CoreSdk_GetSessionId(&id); });
  guard();
  if (!id)
    throw Error("identity", true);
  std::lock_guard<std::mutex> l(s.connectionMutex);
  if (!s.connected || !s.connectedHost)
    throw Error("transport", true);
  s.check();
  s.ready = true;
  return {std::move(sdkVersion), std::move(coreVersion), id, compatible,
          *s.connectedHost};
}
void SdkBackend::revoke() noexcept {
  auto &s = *state_;
  s.revoked = true;
  s.accepting = false;
  s.ready = false;
  s.connectionChanged.notify_all();
}
Closed SdkBackend::close() noexcept {
  auto &s = *state_;
  if (s.attempted && s.owner != std::this_thread::get_id()) {
    Closed denied;
    denied.forced = true;
    return denied;
  }
  if (s.closed)
    return s.receipt;
  s.closed = true;
  revoke();
  s.receipt.initialized = s.initialized;
  if (!s.attempted)
    return s.receipt;
  // Managed zero is an ordinary owner-thread control call,as during streaming.
  // Attempt it before waiting for callback drain;disconnect/shutdown still
  // wait.
  if (s.options.haptics) {
    try {
      for (auto &slot : s.outputs)
        if (slot.active)
          s.stop(slot, "close");
      s.receipt.haptics = s.outputStatus();
      if (s.outputQuarantined)
        s.receipt.forced = true;
    } catch (...) {
      s.outputQuarantined = true;
      s.receipt.forced = true;
    }
  }
  {
    std::unique_lock<std::mutex> l(s.callbackMutex);
    s.receipt.callbacksDrained = s.drained.wait_for(
        l, s.options.callbackDrainTimeout, [&] { return s.inFlight == 0; });
  }
  if (!s.receipt.callbacksDrained || !s.initialized) {
    s.receipt.forced = true;
    return s.receipt;
  }
  try {
    if (s.connectAttempted) {
      s.receipt.disconnectAttempted = true;
      auto code = s.api.CoreSdk_Disconnect();
      s.receipt.disconnectCode = static_cast<std::int32_t>(code);
      if (code != SDKReturnCode_Success && code != SDKReturnCode_NotConnected)
        s.receipt.forced = true;
    }
    s.receipt.shutdownAttempted = true;
    auto code = s.api.CoreSdk_ShutDown();
    s.receipt.shutdownCode = static_cast<std::int32_t>(code);
    if (code != SDKReturnCode_Success)
      s.receipt.forced = true;
  } catch (...) {
    s.receipt.forced = true;
  }
  return s.receipt;
}
SdkStats SdkBackend::stats() const {
  auto &s = *state_;
  std::lock_guard<std::mutex> l(s.callbackMutex);
  return {s.callbacks.load(), s.preReadySkipped.load(), s.lateCallbacks.load(),
          s.inFlight,         s.ready.load(),           s.revoked.load()};
}
bool SdkBackend::outputActive() const noexcept {
  for (const auto &slot : state_->outputs)
    if (slot.active)
      return true;
  return false;
}
bool SdkBackend::outputEnabled() const noexcept {
  return bool(state_->options.haptics);
}
bool SdkBackend::outputPermitted(std::uint32_t id) const noexcept {
  if (!state_->options.haptics)
    return false;
  for (const auto &g : state_->options.haptics->gloves)
    if (g.id == id)
      return true;
  return false;
}
std::optional<Clock::time_point> SdkBackend::outputExpiry() const noexcept {
  std::optional<Clock::time_point> result;
  for (const auto &slot : state_->outputs)
    if (slot.active && !slot.stopFinal && (!result || slot.expires < *result))
      result = slot.expires;
  return result;
}
void SdkBackend::maintainOutput() {
  auto &s = *state_;
  if (!s.attempted)
    return;
  owner();
  if (s.outputQuarantined)
    throw Error("output-unconfirmed", true);
  for (auto &slot : s.outputs)
    if (slot.active && Clock::now() >= slot.expires)
      if (s.stop(slot, "hold-expired").outcome == "unconfirmed")
        throw Error("output-unconfirmed", true);
}
VibrationReceipt SdkBackend::vibrate(VibrationRequest request,
                                     Clock::time_point expires,
                                     const Guard &guard) {
  owner();
  auto &s = *state_;
  auto &slot = s.output(request.gloveId);
  const auto &policy = *s.options.haptics;
  if (!request.holdMs || request.holdMs > policy.maxHoldMs)
    throw Error("input");
  bool positive = false;
  for (auto power : request.powers) {
    if (!std::isfinite(power) || power < 0 || power > policy.maxPower)
      throw Error("input");
    positive = positive || power > 0;
  }
  if (!positive)
    throw Error("input"); // One canonical stop operation.
  guard();
  s.check();
  if (!s.ready || !s.connected || !s.initialized || s.closed)
    throw Error("closed");
  if (s.outputQuarantined)
    throw Error("output-unconfirmed", true);
  if (expires <= Clock::now() ||
      expires > Clock::now() + std::chrono::milliseconds(request.holdMs))
    throw Error("deadline");
  VibrationReceipt result;
  result.gloveId = request.gloveId;
  if (slot.active) {
    result.replaced = s.stop(slot, "replaced");
    if (result.replaced->outcome == "unconfirmed")
      throw Error("output-unconfirmed", true);
  }
  guard();
  s.check();
  GloveLandscapeData current{};
  s.native("CoreSdk_GetDataForGlove_UsingGloveId", [&] {
    return s.api.CoreSdk_GetDataForGlove_UsingGloveId(request.gloveId,
                                                      &current);
  });
  guard();
  s.check();
  if (!s.identity(slot, current))
    throw Error("identity", true);
  if (!s.ready || !s.connected)
    throw Error("transport", true);
  if (Clock::now() >= expires)
    throw Error("deadline");
  if (s.nextCue >= 9007199254740991ULL)
    throw Error("capacity", true);
  slot.binding = current;
  slot.expires = expires;
  slot.cueId = ++s.nextCue;
  slot.active = true;
  slot.uncertain = false;
  slot.stopFinal = false;
  // Retain ownership before entering a call that could throw/fail after an
  // effect.
  try {
    const auto code = s.api.CoreSdk_VibrateFingersForGlove(
        request.gloveId, request.powers.data());
    if (code != SDKReturnCode_Success) {
      s.outputQuarantined = true;
      slot.uncertain = true;
      success(code, "CoreSdk_VibrateFingersForGlove");
    }
    result.sdkCode = static_cast<std::int32_t>(code);
  } catch (...) {
    s.outputQuarantined = true;
    slot.uncertain = true;
    throw;
  }
  if (Clock::now() >= expires) {
    (void)s.stop(slot, "dispatch-expired");
    throw Error("deadline", true);
  }
  guard();
  s.check();
  result.accepted = true;
  result.powers = request.powers;
  result.cueId = slot.cueId;
  result.expiresMonotonicNs = State::nanos(expires);
  return result;
}
StopReceipt SdkBackend::stop(std::uint32_t id, const char *reason) {
  owner();
  auto &s = *state_;
  return s.stop(s.output(id), reason);
}
HapticsStatus SdkBackend::outputStatus() const {
  owner();
  return state_->outputStatus();
}
} // namespace health_codec_manus
