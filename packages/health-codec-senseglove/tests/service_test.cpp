#include "health_codec_senseglove/service.hpp"
#include <cmath>
#include <iostream>
using namespace health_codec_senseglove;
namespace {
int checks = 0;
void check(bool c) {
  ++checks;
  if (!c)
    throw std::runtime_error("owner check failed " + std::to_string(checks));
}
template <class F> void rejects(F f) {
  bool failed = false;
  try {
    f();
  } catch (...) {
    failed = true;
  }
  check(failed);
}
double utc() {
  return std::chrono::duration<double, std::milli>(
             std::chrono::system_clock::now().time_since_epoch())
      .count();
}
struct Fake : Device {
  Profile p;
  std::atomic<bool> online{true}, stopWorks{true};
  std::atomic<int> stops{0}, sends{0};
  std::thread::id owner;
  std::mutex lock;
  std::condition_variable event;
  bool blockRead = false, entered = false, unblock = false;
  explicit Fake(std::string id, std::string model = "nova2") {
    p.model = model;
    p.deviceId = id;
    p.isRight = true;
    p.deviceType = model == "dk1" ? 0 : model == "nova" ? 2 : 3;
    for (int i = 1; i <= 8; i++)
      p.waveformSupport.push_back({i, true});
  }
  void thread() {
    if (owner == std::thread::id{})
      owner = std::this_thread::get_id();
    if (owner != std::this_thread::get_id())
      throw std::runtime_error("wrong thread");
  }
  Profile profile() override {
    thread();
    return p;
  }
  Frame read() override {
    thread();
    if (blockRead) {
      std::unique_lock<std::mutex> l(lock);
      entered = true;
      event.notify_all();
      event.wait(l, [this] { return unblock; });
    }
    Frame f;
    f.model = p.model;
    f.deviceId = p.deviceId;
    return f;
  }
  bool connected() override {
    thread();
    return online;
  }
  Stop stop() override {
    thread();
    {
      std::lock_guard<std::mutex> l(lock);
      stops++;
    }
    event.notify_all();
    Stop s;
    s.stopCalled = true;
    s.sendResult = stopWorks;
    s.connectedBefore = online;
    s.connectedAfter = online;
    if (s.confirmed())
      s.outcome = "sdk-stop-dispatched";
    return s;
  }
  Receipt output(const Output &, const Guard &g) override {
    thread();
    g();
    Receipt r;
    r.replaced = stop();
    if (r.replaced.confirmed()) {
      g();
      sends++;
      r.accepted = true;
      r.forceQueued = true;
      r.sendResult = true;
    }
    return r;
  }
  void calibration(const std::string &) override { thread(); }
  bool sensorMode(const std::string &) override {
    thread();
    return true;
  }
};
struct Host : Provider {
  std::vector<std::shared_ptr<Fake>> gloves;
  explicit Host(std::shared_ptr<Fake> f) : gloves{f} {}
  std::vector<Profile> devices() override {
    std::vector<Profile> p;
    for (auto &f : gloves)
      p.push_back(f->profile());
    return p;
  }
  std::shared_ptr<Device> acquire(const Selection &s) override {
    for (auto &f : gloves)
      if (f->p.deviceId == s.deviceId)
        return f;
    return {};
  }
};
OpenRequest request(const std::string &id, int idle = 10000) {
  OpenRequest r;
  r.deviceId = id;
  r.model = "nova2";
  r.hand = "right";
  r.expiresAtMs = utc() + 5000;
  r.maxHoldMs = 1000;
  r.idleTimeoutMs = idle;
  return r;
}
Output force(int hold = 200) {
  Output o;
  o.holdMs = hold;
  o.forceLevels = std::vector<double>{0, .25, .5, .75, 1};
  return o;
}
} // namespace
int main() {
  const std::string nonce = "test_only_unique_nonce_not_a_secret_";
  {
    auto f = std::make_shared<Fake>("ordinary");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "a");
    check(s.devices().get().size() == 1);
    const auto a = s.open(request("ordinary")).get();
    check(a.nativeWatchdog);
    check(a.profile.deviceType == 3);
    rejects([&] { s.open(request("ordinary")).get(); });
    check(s.output(a.session, force(), utc() + 5000).get().accepted);
    check(f->sends == 1);
    check(s.read(a.session).get().hostTimeMs > 0);
    check(s.stop(a.session).get().confirmed());
    check(s.close(a.session).get().released);
    check(s.close(a.session).get().released);
    rejects([&] { s.read(a.session).get(); });
    auto b = s.open(request("ordinary")).get();
    check(a.session != b.session);
    check(s.close(b.session).get().released);
    rejects([&] { Service duplicate(h, nonce + "b"); });
  }
  {
    auto f = std::make_shared<Fake>("watchdog");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "c");
    auto a = s.open(request("watchdog")).get();
    s.output(a.session, force(25), utc() + 5000).get();
    {
      std::unique_lock<std::mutex> l(f->lock);
      check(f->event.wait_for(l, std::chrono::seconds(2),
                              [&] { return f->stops >= 2; }));
    }
    check(s.read(a.session).get().deviceId == "watchdog");
    check(s.close(a.session).get().released);
  }
  {
    auto f = std::make_shared<Fake>("idle");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "d");
    auto a = s.open(request("idle", 10)).get();
    std::this_thread::sleep_for(std::chrono::milliseconds(25));
    rejects([&] { s.read(a.session).get(); });
    check(s.close(a.session).get().released);
  }
  {
    auto f = std::make_shared<Fake>("revoke");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "e");
    auto a = s.open(request("revoke")).get();
    f->blockRead = true;
    auto pending = s.read(a.session);
    {
      std::unique_lock<std::mutex> l(f->lock);
      f->event.wait(l, [&] { return f->entered; });
    }
    auto queued = s.output(a.session, force(), utc() + 5000);
    auto closing = s.close(a.session);
    check(closing.wait_for(std::chrono::milliseconds(1)) !=
          std::future_status::ready);
    {
      std::lock_guard<std::mutex> l(f->lock);
      f->unblock = true;
    }
    f->event.notify_all();
    pending.get();
    check(closing.get().released);
    rejects([&] { queued.get(); });
    check(f->sends == 0);
  }
  {
    auto f = std::make_shared<Fake>("failed");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "f");
    auto a = s.open(request("failed")).get();
    s.output(a.session, force(), utc() + 5000).get();
    f->stopWorks = false;
    const auto c = s.close(a.session).get();
    check(!c.released && c.possibleOutput);
    rejects([&] { s.open(request("failed")).get(); });
  }
  {
    auto f = std::make_shared<Fake>("expired");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "g");
    auto r = request("expired");
    r.expiresAtMs = utc() - 1;
    rejects([&] { s.open(r).get(); });
    auto a = s.open(request("expired")).get();
    rejects([&] { s.output(a.session, force(), utc() - 1).get(); });
    check(f->sends == 0);
    auto bad = force();
    bad.forceLevels->at(0) = std::nan("");
    rejects([&] { s.output(a.session, bad, utc() + 5000).get(); });
    bad = force();
    bad.forceLevels->resize(4);
    rejects([&] { s.output(a.session, bad, utc() + 5000).get(); });
    bad = force();
    bad.holdMs = 0;
    rejects([&] { s.output(a.session, bad, utc() + 5000).get(); });
    check(s.close(a.session).get().released);
  }
  {
    auto f = std::make_shared<Fake>("identity");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "h");
    auto r = request("identity");
    r.hand = "left";
    rejects([&] { s.open(r).get(); });
    r = request("identity");
    r.model = "nova";
    rejects([&] { s.open(r).get(); });
  }
  {
    auto f = std::make_shared<Fake>("extension");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "i");
    auto a = s.open(request("extension")).get();
    auto v = s.withNative(a.session, false, 0, utc() + 5000,
                          [](Device &d, const Guard &g) {
                            g();
                            return d.profile().deviceId;
                          })
                 .get();
    check(v == "extension");
    check(s.sensorMode(a.session, "raw", utc() + 5000).get());
    s.calibration(a.session, "reset", utc() + 5000).get();
    check(s.close(a.session).get().released);
  }
  {
    auto f = std::make_shared<Fake>("saturated");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "j");
    auto a = s.open(request("saturated")).get();
    f->blockRead = true;
    auto pending = s.read(a.session);
    {
      std::unique_lock<std::mutex> l(f->lock);
      f->event.wait(l, [&] { return f->entered; });
    }
    std::vector<std::future<Frame>> queue;
    for (int i = 0; i < 64; i++)
      queue.push_back(s.read(a.session));
    rejects([&] { s.read(a.session).get(); });
    auto closed = s.close(a.session);
    {
      std::lock_guard<std::mutex> l(f->lock);
      f->unblock = true;
    }
    f->event.notify_all();
    pending.get();
    check(closed.get().released);
    for (auto &v : queue)
      rejects([&] { v.get(); });
    check(f->sends == 0);
  }
  {
    auto f = std::make_shared<Fake>("multi-right");
    auto h = std::make_shared<Host>(f);
    auto left = std::make_shared<Fake>("multi-left");
    left->p.isRight = false;
    h->gloves.push_back(left);
    Service s(h, nonce + "k");
    auto a = s.open(request("multi-right")).get();
    auto r = request("multi-left");
    r.hand = "left";
    auto b = s.open(r).get();
    check(f->owner == left->owner);
    check(a.session != b.session);
    rejects([&] {
      s.withNative(a.session, false, 0, utc() + 5000,
                   [&](Device &, const Guard &) { return s.devices().get(); })
          .get();
    });
    check(s.close(a.session).get().released);
    check(s.close(b.session).get().released);
  }
  {
    auto f = std::make_shared<Fake>("failed");
    auto h = std::make_shared<Host>(f);
    Service s(h, nonce + "l");
    rejects([&] { s.open(request("failed")).get(); });
  }
  {
    auto f = std::make_shared<Fake>("wave-check");
    auto p = f->p;
    Output o;
    o.holdMs = 500;
    o.waveforms.push_back({1, Waveform{}});
    validate_output(o, p, 1000);
    check(true);
    o.waveforms.front().waveform.repeatAmount = 0;
    rejects([&] { validate_output(o, p, 1000); });
    o.waveforms.front().waveform.repeatAmount = 1;
    o.waveforms.front().waveform.frequencyStart = 501;
    rejects([&] { validate_output(o, p, 1000); });
  }
  std::cout << "{\"nativeOwnerChecks\":" << checks
            << ",\"actualNativeThreads\":true,\"sdkRuntimeExecuted\":false,"
               "\"physicalOutput\":false}";
}
