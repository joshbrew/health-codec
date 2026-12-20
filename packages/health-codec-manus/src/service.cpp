#include "health_codec_manus/service.hpp"
#include <algorithm>
#include <limits>
namespace health_codec_manus {
bool validUtf8(const char *s, std::size_t size) noexcept {
  for (std::size_t i = 0; i < size;) {
    auto a = static_cast<unsigned char>(s[i++]);
    if (a < 128)
      continue;
    int count = a >= 0xc2 && a <= 0xdf   ? 1
                : a >= 0xe0 && a <= 0xef ? 2
                : a >= 0xf0 && a <= 0xf4 ? 3
                                         : -1;
    if (count < 0 || size - i < static_cast<std::size_t>(count))
      return false;
    const auto first = static_cast<unsigned char>(s[i]);
    if ((a == 0xe0 && first < 0xa0) || (a == 0xed && first >= 0xa0) ||
        (a == 0xf0 && first < 0x90) || (a == 0xf4 && first >= 0x90))
      return false;
    while (count--)
      if ((static_cast<unsigned char>(s[i++]) & 0xc0) != 0x80)
        return false;
  }
  return true;
}
const char *streamName(Stream s) noexcept {
  static const char *names[] = {"connected",  "disconnected", "log",
                                "landscape",  "ergonomics",   "system",
                                "trackers",   "skeletons",    "rawSkeletons",
                                "rawDevices", "gestures"};
  const auto n = static_cast<unsigned>(s);
  return n < 11 ? names[n] : "unknown";
}
RecordQueue::RecordQueue(QueueLimits l) : limits_(l) {
  if (l.records < 1 || l.records > 16384 || l.frameBytes < 1024 ||
      l.frameBytes > 16777216 || l.bytes < l.frameBytes ||
      l.bytes > 134217728 || l.frameValues < 1 || l.frameValues > 1000000)
    throw Error("input");
}
void RecordQueue::onFailure(std::function<void()> f) {
  std::lock_guard<std::mutex> l(mutex_);
  wakeOwner_ = std::move(f);
}
bool RecordQueue::push(Record r) {
  bool overflow = false;
  {
    std::lock_guard<std::mutex> l(mutex_);
    if (stats_.closed)
      return false;
    overflow = sequence_ >= 9007199254740991ULL ||
               r.logicalBytes > limits_.frameBytes ||
               records_.size() >= limits_.records ||
               r.logicalBytes > limits_.bytes - stats_.bufferedBytes;
    if (!overflow) {
      r.sequence = ++sequence_;
      stats_.bufferedBytes += r.logicalBytes;
      records_.push_back(std::move(r));
      stats_.bufferedRecords = records_.size();
      ready_.notify_one();
      return true;
    }
  }
  fail(Error("capacity", true));
  return false;
}
void RecordQueue::fail(Error e) noexcept {
  std::function<void()> wake;
  {
    std::lock_guard<std::mutex> l(mutex_);
    if (stats_.closed)
      return;
    error_ = std::move(e);
    stats_.failed = true;
    stats_.closed = true;
    stats_.discardedOnClose += records_.size();
    records_.clear();
    stats_.bufferedBytes = 0;
    stats_.bufferedRecords = 0;
    wake = wakeOwner_;
  }
  ready_.notify_all();
  if (wake)
    wake();
}
void RecordQueue::close() noexcept {
  {
    std::lock_guard<std::mutex> l(mutex_);
    stats_.closed = true;
    stats_.discardedOnClose += records_.size();
    records_.clear();
    stats_.bufferedBytes = 0;
    stats_.bufferedRecords = 0;
  }
  ready_.notify_all();
}
QueueStats RecordQueue::stats() const {
  std::lock_guard<std::mutex> l(mutex_);
  return stats_;
}
std::optional<Record> RecordQueue::read(Clock::time_point expires) {
  if (expires <= Clock::now() ||
      expires > Clock::now() + std::chrono::minutes(5))
    throw Error("deadline");
  std::unique_lock<std::mutex> l(mutex_);
  if (reading_)
    throw Error("busy");
  reading_ = true;
  ready_.wait_until(l, expires,
                    [this] { return stats_.closed || !records_.empty(); });
  reading_ = false;
  if (error_)
    throw *error_;
  if (stats_.closed)
    return std::nullopt;
  if (records_.empty())
    throw Error("deadline");
  Record r = std::move(records_.front());
  records_.pop_front();
  stats_.bufferedBytes -= r.logicalBytes;
  stats_.bufferedRecords = records_.size();
  stats_.delivered++;
  return r;
}
Service::Service(std::shared_ptr<Backend> b, std::shared_ptr<RecordQueue> q,
                 std::size_t max)
    : backend_(std::move(b)), records_(std::move(q)), maxPending_(max) {
  if (!backend_ || !records_ || max < 1 || max > 256)
    throw Error("input");
  auto control = control_;
  std::weak_ptr<Backend> weak = backend_;
  records_->onFailure([control, weak] {
    control->quitting = true;
    if (auto b = weak.lock())
      b->revoke();
    control->wake.notify_all();
  });
  try {
    worker_ = std::thread([this] { loop(); });
  } catch (...) {
    records_->onFailure({});
    throw;
  }
}
void Service::loop() noexcept {
  {
    std::lock_guard<std::mutex> l(mutex_);
    ownerId_ = std::this_thread::get_id();
  }
  for (;;) {
    if (control_->quitting)
      break;
    try {
      backend_->maintainOutput();
    } catch (const Error &e) {
      records_->fail(e);
      control_->quitting = true;
      backend_->revoke();
    } catch (...) {
      records_->fail(Error("source", true));
      control_->quitting = true;
      backend_->revoke();
    }
    Job job;
    std::optional<std::pair<std::uint32_t, StopJob>> stop;
    {
      std::unique_lock<std::mutex> l(mutex_);
      const auto pending = [this] {
        return control_->quitting || !stops_.empty() || !jobs_.empty();
      };
      const auto expiry = backend_->outputExpiry();
      if (expiry)
        control_->wake.wait_until(l, *expiry, pending);
      else
        control_->wake.wait(l, pending);
      if (control_->quitting)
        break;
      // Revisit native deadlines before taking work after a timed wake.
      if (expiry && Clock::now() >= *expiry)
        continue;
      if (!stops_.empty()) {
        auto it = stops_.begin();
        stop = std::make_pair(it->first, std::move(it->second));
        stops_.erase(it);
      } else if (!jobs_.empty()) {
        job = std::move(jobs_.front());
        jobs_.pop_front();
      } else
        continue;
    }
    if (stop) {
      try {
        auto receipt = backend_->stop(stop->first, "explicit");
        const bool uncertain = receipt.outcome == "unconfirmed";
        stop->second.promise->set_value(std::move(receipt));
        if (uncertain) {
          records_->fail(Error("output-unconfirmed", true));
          control_->quitting = true;
          backend_->revoke();
        }
      } catch (const Error &e) {
        stop->second.promise->set_exception(std::current_exception());
        if (e.fatal) {
          records_->fail(e);
          control_->quitting = true;
          backend_->revoke();
        }
      } catch (...) {
        stop->second.promise->set_exception(
            std::make_exception_ptr(Error("source", true)));
        records_->fail(Error("source", true));
        control_->quitting = true;
        backend_->revoke();
      }
    } else
      job.work();
  }
  std::deque<Job> abandoned;
  {
    std::lock_guard<std::mutex> l(mutex_);
    abandoned.swap(jobs_);
    for (auto &s : stops_)
      s.second.promise->set_exception(std::make_exception_ptr(Error("closed")));
    stops_.clear();
  }
  for (auto &j : abandoned)
    j.cancel();
  records_->close();
  auto receipt = backend_->close();
  records_->onFailure({});
  closedPromise_.set_value(std::move(receipt));
}
Service::~Service() {
  close();
  if (worker_.joinable())
    worker_.join();
}
std::shared_future<Closed> Service::close() noexcept {
  control_->quitting = true;
  backend_->revoke();
  records_->close();
  control_->wake.notify_all();
  return closed_;
}
std::future<void> Service::initialize(CallOptions o) {
  return enqueue([this](const Guard &g) { backend_->initialize(g); }, o);
}
std::future<std::vector<Host>> Service::discover(std::uint32_t s, bool local,
                                                 CallOptions o) {
  return enqueue(
      [this, s, local](const Guard &g) {
        return backend_->discover(s, local, g);
      },
      o);
}
std::future<ConnectionInfo> Service::connect(std::optional<Host> h,
                                             CallOptions o) {
  return enqueue(
      [this, h = std::move(h), expires = o.expires](const Guard &g) {
        return backend_->connect(h, expires, g);
      },
      o);
}
std::future<VibrationReceipt> Service::vibrate(VibrationRequest request,
                                               CallOptions options) {
  std::uint64_t generation;
  {
    std::lock_guard<std::mutex> lock(mutex_);
    if (!backend_->outputPermitted(request.gloveId)) {
      std::promise<VibrationReceipt> p;
      auto result = p.get_future();
      p.set_exception(std::make_exception_ptr(
          Error(backend_->outputEnabled() ? "permission" : "unsupported")));
      return result;
    }
    if (!cueGenerations_.count(request.gloveId) &&
        cueGenerations_.size() >= 32) {
      std::promise<VibrationReceipt> p;
      auto result = p.get_future();
      p.set_exception(std::make_exception_ptr(Error("capacity")));
      return result;
    }
    auto &lastIntent = commandIntents_[request.gloveId];
    if (lastIntent == UINT64_MAX ||
        (options.commandIntent &&
         (!*options.commandIntent || *options.commandIntent <= lastIntent))) {
      std::promise<VibrationReceipt> p;
      auto result = p.get_future();
      p.set_exception(std::make_exception_ptr(
          Error(options.commandIntent ? "superseded" : "capacity")));
      return result;
    }
    lastIntent = options.commandIntent.value_or(lastIntent + 1);
    generation = cueGenerations_[request.gloveId];
  }
  const auto expires =
      std::min(Clock::now() + std::chrono::milliseconds(request.holdMs),
               options.expires);
  return enqueue(
      [this, request, expires, generation](const Guard &guard) {
        const Guard current = [this, request, generation, guard] {
          guard();
          std::lock_guard<std::mutex> lock(mutex_);
          if (cueGenerations_.at(request.gloveId) != generation)
            throw Error("superseded");
        };
        current();
        return backend_->vibrate(request, expires, current);
      },
      options, true);
}
std::shared_future<StopReceipt>
Service::stop(std::uint32_t id, std::optional<std::uint64_t> intent) {
  std::lock_guard<std::mutex> lock(mutex_);
  auto p = std::make_shared<std::promise<StopReceipt>>();
  auto future = p->get_future().share();
  if (!id || std::this_thread::get_id() == ownerId_ || control_->quitting) {
    p->set_exception(
        std::make_exception_ptr(Error(!id                  ? "input"
                                      : control_->quitting ? "closed"
                                                           : "busy")));
    return future;
  }
  if (!backend_->outputPermitted(id)) {
    p->set_exception(std::make_exception_ptr(
        Error(backend_->outputEnabled() ? "permission" : "unsupported")));
    return future;
  }
  if (!cueGenerations_.count(id) && cueGenerations_.size() >= 32) {
    p->set_exception(std::make_exception_ptr(Error("capacity")));
    return future;
  }
  auto &lastIntent = commandIntents_[id];
  if (intent && *intent == lastIntent) {
    auto previous = lastStopJobs_.find(id);
    if (previous != lastStopJobs_.end() && previous->second.intent == *intent)
      return previous->second.result;
  }
  if (lastIntent == UINT64_MAX ||
      (intent && (!*intent || *intent <= lastIntent))) {
    p->set_exception(
        std::make_exception_ptr(Error(intent ? "superseded" : "capacity")));
    return future;
  }
  lastIntent = intent.value_or(lastIntent + 1);
  auto &generation = cueGenerations_[id];
  if (generation == UINT64_MAX) {
    p->set_exception(std::make_exception_ptr(Error("capacity")));
    return future;
  }
  ++generation;
  if (auto it = stops_.find(id); it != stops_.end()) {
    lastStopJobs_[id] =
        StopJob{it->second.promise, it->second.result, lastIntent};
    return it->second.result;
  }
  if (stops_.size() >= 32) {
    p->set_exception(std::make_exception_ptr(Error("busy")));
    return future;
  }
  stops_.emplace(id, StopJob{p, future, lastIntent});
  lastStopJobs_[id] = StopJob{p, future, lastIntent};
  control_->wake.notify_one();
  return future;
}
std::future<HapticsStatus> Service::outputStatus(CallOptions options) {
  return enqueue([this](const Guard &) { return backend_->outputStatus(); },
                 options, true);
}
} // namespace health_codec_manus
