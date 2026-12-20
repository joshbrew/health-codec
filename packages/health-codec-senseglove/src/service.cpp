#include "health_codec_senseglove/service.hpp"
#include <algorithm>
#include <cmath>
#include <limits>
#include <set>
#include <sstream>
namespace health_codec_senseglove {
namespace {
std::mutex leasesMutex;
std::map<std::string, std::string> leases;
std::set<const void *> providers;
double utc() {
  return std::chrono::duration<double, std::milli>(
             std::chrono::system_clock::now().time_since_epoch())
      .count();
}
void fail(const char *code) {
  throw std::runtime_error(std::string("SenseGlove: ") + code);
}
bool finite(double v, double lo, double hi) {
  return std::isfinite(v) && v >= lo && v <= hi;
}
void until(double expires) {
  if (!finite(expires, 0, 9007199254740991.0) || utc() > expires)
    fail("expired");
}
bool clean(const Stop &s) {
  return s.confirmed() && s.outcome == "sdk-stop-dispatched";
}
bool reserve(const std::string &id, const std::string &token) {
  std::lock_guard<std::mutex> lock(leasesMutex);
  if (leases.count(id) || leases.size() >= 128)
    return false;
  leases.emplace(id, token);
  return true;
}
void release(const std::string &id, const std::string &token) {
  std::lock_guard<std::mutex> lock(leasesMutex);
  const auto p = leases.find(id);
  if (p != leases.end() && p->second == token)
    leases.erase(p);
}
void validProfile(const Profile &p, const Selection &s) {
  if (p.deviceId != s.deviceId || p.model != s.model ||
      p.isRight != (s.hand == "right") || p.waveformSupport.size() != 8)
    fail("identity");
  const int type = s.model == "dk1" ? 0 : s.model == "nova" ? 2 : 3;
  if (p.deviceType != type)
    fail("identity");
  std::set<int> seen;
  for (const auto &c : p.waveformSupport)
    if (c.location < 1 || c.location > 8 || !seen.insert(c.location).second)
      fail("capabilities");
}
} // namespace
void validate_output(const Output &o, const Profile &p, int maxHold) {
  if (o.holdMs < 1 || o.holdMs > maxHold ||
      (!o.forceLevels && !o.vibrationLevels && !o.squeezeLevel &&
       o.waveforms.empty()) ||
      o.waveforms.size() > 8)
    fail("input");
  for (const auto *levels : {&o.forceLevels, &o.vibrationLevels})
    if (*levels) {
      if ((*levels)->size() != 5)
        fail("input");
      for (double x : **levels)
        if (!finite(x, 0, 1))
          fail("input");
    }
  if (o.squeezeLevel && (p.model != "nova2" || !finite(*o.squeezeLevel, 0, 1)))
    fail("unsupported");
  std::set<int> locations;
  for (const auto &w : o.waveforms) {
    const auto &a = w.waveform;
    if (w.location < 1 || w.location > 8 ||
        !locations.insert(w.location).second)
      fail("input");
    const auto support = std::find_if(
        p.waveformSupport.begin(), p.waveformSupport.end(),
        [&](const Support &s) { return s.location == w.location; });
    if (support == p.waveformSupport.end() || !support->supported)
      fail("unsupported");
    const auto time = [](double t) { return t == 0 || finite(t, .01, 1); };
    if (!finite(a.amplitude, 0, 1) || a.waveType < 1 || a.waveType > 6 ||
        !time(a.attack) || !finite(a.sustain, .01, 1) || !time(a.decay) ||
        !finite(a.frequencyStart, 10, 500) ||
        !finite(a.frequencyEnd, 10, 500) ||
        !finite(a.frequencySwitchTime, 0, 1) ||
        !finite(a.frequencySwitchFactor, 1, 3) ||
        std::max(a.frequencyStart, a.frequencyEnd) * a.frequencySwitchFactor >
            500 ||
        a.repeatAmount < 1 || a.repeatAmount > 10000 ||
        (a.attack + a.sustain + a.decay) * a.repeatAmount * 1000 >
            o.holdMs + 1e-6)
      fail("input");
  }
}
Service::Service(std::shared_ptr<Provider> p, std::string nonce)
    : provider_(std::move(p)), nonce_(std::move(nonce)) {
  if (!provider_ || nonce_.size() < 32 || nonce_.size() > 128 ||
      nonce_.find_first_not_of(
          "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-") !=
          std::string::npos)
    fail("nonce");
  {
    std::lock_guard<std::mutex> lock(leasesMutex);
    if (!providers.insert(provider_->ownerKey()).second)
      fail("provider-owned");
  }
  try {
    worker_ = std::thread([this] { loop(); });
  } catch (...) {
    std::lock_guard<std::mutex> lock(leasesMutex);
    providers.erase(provider_->ownerKey());
    throw;
  }
}
Service::~Service() {
  quitting_ = true;
  revokeAll();
  wake_.notify_one();
  if (worker_.joinable())
    worker_.join();
  std::lock_guard<std::mutex> lock(leasesMutex);
  providers.erase(provider_->ownerKey());
}
std::shared_ptr<Service::Session> Service::session(const std::string &token) {
  std::lock_guard<std::mutex> lock(mutex_);
  const auto it = sessions_.find(token);
  if (it == sessions_.end())
    fail("closed");
  return it->second;
}
void Service::guard(const std::shared_ptr<Session> &s, double expires) {
  until(expires);
  const auto now = Clock::now();
  if (quitting_ || s->revoked || now >= s->idleUntil || now >= s->outputUntil)
    fail("closed");
  if (!s->device->connected()) {
    if (s->dirty)
      s->revoked = true;
    fail("disconnected");
  }
}
Closed Service::cleanup(const std::shared_ptr<Session> &s) {
  s->revoked = true;
  Closed r;
  if (s->dirty) {
    try {
      r.stop = s->device->stop();
      if (clean(*r.stop))
        s->dirty = false;
    } catch (...) {
    }
  }
  r.possibleOutput = s->dirty;
  r.released = !s->dirty;
  // An unconfirmed resource stays in the process lease registry, including
  // after service destruction.
  if (r.released)
    release(s->id, s->token);
  {
    std::lock_guard<std::mutex> lock(mutex_);
    sessions_.erase(s->token);
    if (closed_.size() >= 128)
      closed_.erase(closed_.begin());
    closed_[s->token] = r;
  }
  s->promise.set_value(r);
  return r;
}
void Service::sweep() {
  std::vector<std::shared_ptr<Session>> due;
  {
    std::lock_guard<std::mutex> lock(mutex_);
    const auto now = Clock::now();
    for (const auto &[k, s] : sessions_)
      if (quitting_ || s->revoked || now >= s->idleUntil ||
          now >= s->outputUntil)
        due.push_back(s);
  }
  for (const auto &s : due) {
    const auto now = Clock::now();
    if (!quitting_ && !s->revoked && now < s->idleUntil &&
        now >= s->outputUntil) {
      try {
        const auto stopped = s->device->stop();
        s->lastStop = std::make_shared<Stop>(stopped);
        s->lastStopReason = "hold-expired";
        if (clean(stopped)) {
          s->dirty = false;
          s->outputUntil = Clock::time_point::max();
          continue;
        }
      } catch (...) {
      }
    }
    cleanup(s);
  }
}
void Service::loop() {
  for (;;) {
    sweep();
    Job job;
    {
      std::unique_lock<std::mutex> lock(mutex_);
      if (quitting_ && jobs_.empty() && sessions_.empty())
        return;
      if (!jobs_.empty()) {
        job = std::move(jobs_.front());
        jobs_.pop_front();
      } else {
        auto next = Clock::time_point::max();
        for (const auto &[k, s] : sessions_) {
          if (s->revoked) {
            next = Clock::now();
            break;
          }
          next = std::min(next, std::min(s->idleUntil, s->outputUntil));
        }
        // No predicate: receiver revocation and earlier deadlines must
        // recompute the wait.
        if (next == Clock::time_point::max())
          wake_.wait(lock);
        else
          wake_.wait_until(lock, next);
        continue;
      }
    }
    job.work();
  }
}
std::future<std::vector<Profile>> Service::devices() {
  return enqueue([this] {
    if (quitting_)
      fail("closed");
    auto r = provider_->devices();
    if (r.size() > 128)
      fail("inventory-limit");
    return r;
  });
}
std::future<Opened> Service::open(OpenRequest request) {
  return enqueue([this, request = std::move(request)] {
    until(request.expiresAtMs);
    if (quitting_ || request.deviceId.empty() ||
        request.deviceId.size() > 256 ||
        (request.hand != "left" && request.hand != "right") ||
        (request.model != "dk1" && request.model != "nova" &&
         request.model != "nova2") ||
        request.maxHoldMs < 1 || request.maxHoldMs > 60000 ||
        request.idleTimeoutMs < 1 || request.idleTimeoutMs > 60000)
      fail("input");
    {
      std::lock_guard<std::mutex> lock(mutex_);
      if (sessions_.size() >= 16)
        fail("session-limit");
    }
    auto d = provider_->acquire(request);
    if (!d || !d->connected())
      fail("not-found");
    auto profile = d->profile();
    validProfile(profile, request);
    until(request.expiresAtMs);
    if (quitting_)
      fail("closed");
    if (serial_ == std::numeric_limits<std::uint64_t>::max())
      fail("token-limit");
    auto s = std::make_shared<Session>();
    s->token = nonce_ + "_" + std::to_string(++serial_);
    s->id = request.deviceId;
    s->device = std::move(d);
    s->profile = std::move(profile);
    s->maxHoldMs = request.maxHoldMs;
    s->idleTimeoutMs = request.idleTimeoutMs;
    s->idleUntil = Clock::now() + std::chrono::milliseconds(s->idleTimeoutMs);
    if (!reserve(s->id, s->token))
      fail("device-owned");
    {
      std::lock_guard<std::mutex> lock(mutex_);
      sessions_.emplace(s->token, s);
    }
    return Opened{s->token, s->profile, s->maxHoldMs, s->idleTimeoutMs, true};
  });
}
std::future<Frame> Service::read(std::string token) {
  return enqueue([this, token = std::move(token)] {
    const auto s = session(token);
    guard(s, utc() + 60000);
    s->idleUntil = Clock::now() + std::chrono::milliseconds(s->idleTimeoutMs);
    auto f = s->device->read();
    f.hostTimeMs = std::chrono::duration<double, std::milli>(
                       Clock::now().time_since_epoch())
                       .count();
    f.lastStop = s->lastStop;
    f.lastStopReason = s->lastStopReason;
    return f;
  });
}
std::future<Receipt> Service::output(std::string token, Output output,
                                     double expires) {
  return enqueue([this, token = std::move(token), output = std::move(output),
                  expires] {
    const auto s = session(token);
    validate_output(output, s->profile, s->maxHoldMs);
    guard(s, expires);
    s->idleUntil = Clock::now() + std::chrono::milliseconds(s->idleTimeoutMs);
    // Every command REPLACES this glove's owned output. No implicit keepalive
    // or extension by reads.
    s->outputUntil = Clock::now() + std::chrono::milliseconds(output.holdMs);
    s->dirty = true;
    try {
      const auto r =
          s->device->output(output, [this, s, expires] { guard(s, expires); });
      if (s->revoked || Clock::now() >= s->outputUntil || quitting_) {
        s->revoked = true;
        cleanup(s);
        fail("expired");
      }
      if (!r.accepted) {
        const auto stop = s->device->stop();
        if (clean(stop)) {
          s->dirty = false;
          s->outputUntil = Clock::time_point::max();
        } else {
          s->revoked = true;
          cleanup(s);
        }
      }
      return r;
    } catch (...) {
      s->revoked = true;
      {
        std::lock_guard<std::mutex> lock(mutex_);
        if (!sessions_.count(s->token))
          throw;
      }
      cleanup(s);
      throw;
    }
  });
}
std::future<Stop> Service::stop(std::string token) {
  return enqueue([this, token = std::move(token)] {
    const auto s = session(token);
    const auto r = s->device->stop();
    s->lastStop = std::make_shared<Stop>(r);
    s->lastStopReason = "explicit";
    if (clean(r)) {
      s->dirty = false;
      s->outputUntil = Clock::time_point::max();
      s->idleUntil = Clock::now() + std::chrono::milliseconds(s->idleTimeoutMs);
    } else {
      s->dirty = true;
      s->revoked = true;
    }
    return r;
  });
}
std::shared_future<Closed> Service::close(std::string token) {
  std::lock_guard<std::mutex> lock(mutex_);
  const auto it = sessions_.find(token);
  if (std::this_thread::get_id() == worker_.get_id()) {
    if (it != sessions_.end())
      it->second->revoked = true;
    std::promise<Closed> p;
    p.set_exception(
        std::make_exception_ptr(std::runtime_error("SenseGlove: reentry")));
    return p.get_future().share();
  }
  if (it != sessions_.end()) {
    it->second->revoked = true;
    wake_.notify_one();
    return it->second->closed;
  }
  std::promise<Closed> p;
  const auto old = closed_.find(token);
  if (old != closed_.end())
    p.set_value(old->second);
  else
    p.set_value(Closed{false, true, {}});
  return p.get_future().share();
}
void Service::revoke(const std::string &token) {
  std::lock_guard<std::mutex> lock(mutex_);
  const auto s = sessions_.find(token);
  if (s != sessions_.end())
    s->second->revoked = true;
  wake_.notify_one();
}
void Service::revokeAll() {
  std::lock_guard<std::mutex> lock(mutex_);
  for (const auto &[k, s] : sessions_)
    s->revoked = true;
  wake_.notify_one();
}
std::future<void> Service::calibration(std::string token, std::string action,
                                       double expires) {
  return enqueue([this, token = std::move(token), action = std::move(action),
                  expires] {
    const auto s = session(token);
    if (action != "reset" && action != "end" && action != "load-profile")
      fail("input");
    guard(s, expires);
    if (s->dirty) {
      const auto r = s->device->stop();
      if (!clean(r)) {
        s->revoked = true;
        fail("stop-unconfirmed");
      }
      s->dirty = false;
      s->outputUntil = Clock::time_point::max();
    }
    guard(s, expires);
    s->device->calibration(action);
    s->idleUntil = Clock::now() + std::chrono::milliseconds(s->idleTimeoutMs);
  });
}
std::future<bool> Service::sensorMode(std::string token, std::string mode,
                                      double expires) {
  return enqueue([this, token = std::move(token), mode = std::move(mode),
                  expires] {
    const auto s = session(token);
    if ((mode != "raw" && mode != "normalized") || s->profile.model != "nova2")
      fail("unsupported");
    guard(s, expires);
    const bool r = s->device->sensorMode(mode);
    s->idleUntil = Clock::now() + std::chrono::milliseconds(s->idleTimeoutMs);
    return r;
  });
}
} // namespace health_codec_senseglove
