#include "health_codec_manus/sdk_gateway.hpp"
namespace health_codec_manus {
GatewayContext manusGatewayContext(SdkApi api, const Value &value) {
  using namespace input;
  keys(value,
       {"mode", "exclusiveSdk", "endpointRawAccess", "expectedSdkVersion",
        "coordinates", "host", "autoUserAssignment", "settingsLocation",
        "logLocation", "streams", "includeGestureNames", "includeRawNodeInfo",
        "maxNodesPerSkeleton", "maxGesturesPerSet", "maxGestureSets",
        "maxLogBytes", "callbackDrainTimeoutMs", "queue", "haptics"});
  SdkOptions options;
  options.exclusiveSdk = boolean(field(value, "exclusiveSdk"));
  options.endpointRawAccess = boolean(field(value, "endpointRawAccess"));
  options.expectedSdkVersion = text(field(value, "expectedSdkVersion"), 256);
  const auto mode = text(field(value, "mode"), 16);
  GatewayContext context;
  if (mode == "remote") {
    options.mode = Mode::remote;
    const auto &host = field(value, "host");
    keys(host, {"hostName", "ipAddress"});
    auto name = text(field(host, "hostName"), 255),
         ip = text(field(host, "ipAddress"), 39);
    options.allowedHosts = {{name, ip}};
    context.host = Host{name, ip, {}};
    if (optional(value, "autoUserAssignment") ||
        optional(value, "settingsLocation") || optional(value, "logLocation"))
      throw Error("input");
  } else if (mode == "integrated") {
    options.mode = Mode::integrated;
    if (optional(value, "host"))
      throw Error("input");
    options.autoUserAssignment = boolean(field(value, "autoUserAssignment"));
    if (auto p = optional(value, "settingsLocation"))
      options.settingsLocation = text(*p, 4096);
    if (auto p = optional(value, "logLocation"))
      options.logLocation = text(*p, 4096);
  } else
    throw Error("input");
  const auto &coords = field(value, "coordinates");
  const auto kind = text(field(coords, "kind"), 16);
  const auto scale = static_cast<float>(number(field(coords, "unitScale")));
  options.useWorldCoordinates = boolean(field(coords, "useWorldCoordinates"));
  if (kind == "vuh") {
    keys(coords, {"kind", "view", "up", "handedness", "unitScale",
                  "useWorldCoordinates"});
    options.coordinates = Vuh{
        static_cast<std::int32_t>(integer(field(coords, "view"), 1, 6)),
        static_cast<std::int32_t>(integer(field(coords, "up"), 1, 6)),
        static_cast<std::int32_t>(integer(field(coords, "handedness"), 1, 2)),
        scale};
  } else if (kind == "direction") {
    keys(coords, {"kind", "x", "y", "z", "unitScale", "useWorldCoordinates"});
    options.coordinates = Directions{
        static_cast<std::int32_t>(integer(field(coords, "x"), 1, 6)),
        static_cast<std::int32_t>(integer(field(coords, "y"), 1, 6)),
        static_cast<std::int32_t>(integer(field(coords, "z"), 1, 6)), scale};
  } else
    throw Error("input");
  const auto &streams = array(field(value, "streams"));
  if (streams.size() > 11)
    throw Error("input");
  for (const auto &name : streams) {
    const auto s = text(name, 32);
    bool found = false;
    for (int i = 0; i < 11; i++)
      if (s == streamName(static_cast<Stream>(i))) {
        options.streams.push_back(static_cast<Stream>(i));
        found = true;
        break;
      }
    if (!found)
      throw Error("input");
  }
  if (auto p = optional(value, "includeGestureNames"))
    options.includeGestureNames = boolean(*p);
  if (auto p = optional(value, "includeRawNodeInfo"))
    options.includeRawNodeInfo = boolean(*p);
  auto size = [&](const char *key, std::size_t &target, std::int64_t max) {
    if (auto p = optional(value, key))
      target = static_cast<std::size_t>(integer(*p, 1, max));
  };
  size("maxNodesPerSkeleton", options.maxNodesPerSkeleton, 4096);
  size("maxGesturesPerSet", options.maxGesturesPerSet, 65536);
  size("maxGestureSets", options.maxGestureSets, 1024);
  size("maxLogBytes", options.maxLogBytes, 1048576);
  if (auto p = optional(value, "callbackDrainTimeoutMs"))
    options.callbackDrainTimeout =
        std::chrono::milliseconds(integer(*p, 1, 30000));
  QueueLimits queue;
  if (auto p = optional(value, "queue")) {
    keys(*p, {"records", "bytes", "frameBytes", "frameValues"});
    auto set = [&](const char *k, std::size_t &target) {
      if (auto v = optional(*p, k))
        target = static_cast<std::size_t>(integer(*v, 1, 134217728));
    };
    set("records", queue.records);
    set("bytes", queue.bytes);
    set("frameBytes", queue.frameBytes);
    set("frameValues", queue.frameValues);
  }
  if (auto p = optional(value, "haptics")) {
    keys(*p, {"exclusiveActuators", "maxHoldMs", "maxPower", "gloves"});
    HapticsPolicy policy;
    policy.exclusiveActuators = boolean(field(*p, "exclusiveActuators"));
    policy.maxHoldMs =
        static_cast<std::uint32_t>(integer(field(*p, "maxHoldMs"), 1, 10000));
    policy.maxPower = static_cast<float>(number(field(*p, "maxPower")));
    const auto &gloves = array(field(*p, "gloves"));
    if (gloves.size() > 32)
      throw Error("input");
    for (const auto &g : gloves) {
      keys(g, {"id", "dongleID", "netDeviceID", "familyType", "side"});
      policy.gloves.push_back(
          {static_cast<std::uint32_t>(integer(field(g, "id"), 1, 4294967295LL)),
           static_cast<std::uint32_t>(
               integer(field(g, "dongleID"), 0, 4294967295LL)),
           static_cast<std::uint32_t>(
               integer(field(g, "netDeviceID"), 0, 4294967295LL)),
           static_cast<std::int32_t>(
               integer(field(g, "familyType"), INT32_MIN, INT32_MAX)),
           static_cast<std::int32_t>(integer(field(g, "side"), 1, 2))});
    }
    options.haptics = std::move(policy);
  }
  context.records = std::make_shared<RecordQueue>(queue);
  context.streams = options.streams;
  context.haptics = options.haptics;
  context.backend =
      std::make_shared<SdkBackend>(api, std::move(options), context.records);
  return context;
}
int runManusSdkGateway(SdkApi api, std::function<void()> opened) {
  return runGateway(
      [api](const Value &config) { return manusGatewayContext(api, config); },
      std::move(opened));
}
} // namespace health_codec_manus
