#pragma once
#include "haptics.hpp"
#include "value.hpp"
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <deque>
#include <functional>
#include <future>
#include <map>
#include <memory>
#include <mutex>
#include <optional>
#include <thread>
namespace health_codec_manus {
using Clock = std::chrono::steady_clock;
using Guard = std::function<void()>;
enum class Stream {
  connected,
  disconnected,
  log,
  landscape,
  ergonomics,
  system,
  trackers,
  skeletons,
  rawSkeletons,
  rawDevices,
  gestures
};
const char *streamName(Stream) noexcept;
struct Record {
  Stream stream;
  std::uint64_t sequence = 0, receivedMonotonicNs = 0;
  Value payload;
  std::size_t logicalBytes = 0;
};
struct QueueLimits {
  std::size_t records = 256, bytes = 16777216, frameBytes = 2097152,
              frameValues = 100000;
};
struct QueueStats {
  std::size_t bufferedRecords = 0, bufferedBytes = 0;
  std::uint64_t delivered = 0, discardedOnClose = 0;
  bool closed = false, failed = false;
};
// Callback producers never run app callbacks or block for consumer credit.
// Overflow is a visible terminal failure,not silent frame coalescing/dropping.
class RecordQueue {
  QueueLimits limits_;
  mutable std::mutex mutex_;
  std::condition_variable ready_;
  std::deque<Record> records_;
  QueueStats stats_;
  std::uint64_t sequence_ = 0;
  std::optional<Error> error_;
  bool reading_ = false;
  std::function<void()> wakeOwner_;

public:
  explicit RecordQueue(QueueLimits);
  QueueLimits limits() const { return limits_; }
  void onFailure(std::function<void()>);
  bool push(Record);
  void fail(Error) noexcept;
  void close() noexcept;
  QueueStats stats() const;
  // One consumer at a time;waits on the caller's thread,not the SDK owner.
  // nullopt is clean EOF;deadline/failure throws. No SDK getter is called here.
  std::optional<Record> read(Clock::time_point expires);
};
struct Host {
  std::string hostName, ipAddress;
  Value native; // complete named-field ManusHost,including native Core Version
};
struct ConnectionInfo {
  std::string sdkVersion, coreVersion;
  std::uint32_t sessionId = 0;
  bool compatible = false;
  Host host;
};
struct Closed {
  bool forced = false, initialized = false, callbacksDrained = true;
  bool disconnectAttempted = false, shutdownAttempted = false;
  std::optional<std::int32_t> initializeCode, disconnectCode, shutdownCode;
  std::optional<Value> lastDisconnect;
  std::optional<HapticsStatus> haptics;
  // SDK/local lifecycle progress only;not an actuator/acquisition observation.
  std::string physicalConfirmation = "not-reported";
};
class Backend {
public:
  virtual ~Backend() = default;
  virtual void initialize(const Guard &) = 0;
  virtual std::vector<Host> discover(std::uint32_t seconds, bool loopbackOnly,
                                     const Guard &) = 0;
  // nullopt selects the explicitly initialized Integrated context.
  virtual ConnectionInfo connect(std::optional<Host>, Clock::time_point,
                                 const Guard &) = 0;
  // Wake callback/connection waits only;may be called from any thread,no SDK
  // call.
  virtual void revoke() noexcept {}
  virtual Closed close() noexcept = 0;
  // Owner-thread finite output hooks. Generic data-only backends stay inert.
  virtual bool outputActive() const noexcept { return false; }
  // Immutable host policy,readable before enqueue without entering the SDK.
  virtual bool outputEnabled() const noexcept { return false; }
  virtual bool outputPermitted(std::uint32_t) const noexcept { return false; }
  virtual std::optional<Clock::time_point> outputExpiry() const noexcept {
    return {};
  }
  virtual void maintainOutput() {}
  virtual VibrationReceipt vibrate(VibrationRequest, Clock::time_point,
                                   const Guard &) {
    throw Error("unsupported");
  }
  virtual StopReceipt stop(std::uint32_t, const char *) {
    throw Error("unsupported");
  }
  virtual HapticsStatus outputStatus() const { return {}; }
};
struct CallOptions {
  Clock::time_point expires = Clock::now() + std::chrono::seconds(30);
  std::shared_ptr<std::atomic<bool>> cancelled;
  // Optional transport intent,strictly increasing per glove in this SDK
  // lifetime. It fences reordered output/stop ingress before native queue
  // submission.
  std::optional<std::uint64_t> commandIntent;
};
// One SDK-control worker. Callback-local indexed getters are the documented
// exception:the SDK binding copies their results on the native callback thread.
class Service {
  struct Job {
    std::function<void()> work;
    std::function<void()> cancel;
  };
  std::shared_ptr<Backend> backend_;
  std::shared_ptr<RecordQueue> records_;
  std::mutex mutex_;
  struct Control {
    std::atomic<bool> quitting{false};
    std::condition_variable wake;
  };
  std::shared_ptr<Control> control_ = std::make_shared<Control>();
  std::deque<Job> jobs_;
  struct StopJob {
    std::shared_ptr<std::promise<StopReceipt>> promise;
    std::shared_future<StopReceipt> result;
    std::uint64_t intent = 0;
  };
  std::map<std::uint32_t, StopJob> stops_;
  std::map<std::uint32_t, std::uint64_t> cueGenerations_;
  std::map<std::uint32_t, std::uint64_t> commandIntents_;
  std::map<std::uint32_t, StopJob> lastStopJobs_;
  std::thread worker_;
  std::thread::id ownerId_;
  std::size_t maxPending_;
  std::promise<Closed> closedPromise_;
  std::shared_future<Closed> closed_ = closedPromise_.get_future().share();
  void loop() noexcept;
  template <class F>
  auto enqueue(F fn, CallOptions options, bool managedOutput = false)
      -> std::future<decltype(fn(std::declval<const Guard &>()))> {
    using R = decltype(fn(std::declval<const Guard &>()));
    auto p = std::make_shared<std::promise<R>>();
    auto result = p->get_future();
    const auto now = Clock::now();
    if (options.expires <= now ||
        options.expires > now + std::chrono::minutes(5)) {
      p->set_exception(std::make_exception_ptr(Error("deadline")));
      return result;
    }
    std::lock_guard<std::mutex> lock(mutex_);
    if (std::this_thread::get_id() == ownerId_ || control_->quitting ||
        jobs_.size() >= maxPending_) {
      p->set_exception(std::make_exception_ptr(
          Error(control_->quitting ? "closed" : "busy")));
      return result;
    }
    auto cancel = [p] {
      p->set_exception(std::make_exception_ptr(Error("closed")));
    };
    jobs_.push_back(
        {[this, p, fn = std::move(fn), options, managedOutput]() mutable {
           const Guard guard = [this, options] {
             if (control_->quitting ||
                 (options.cancelled && options.cancelled->load()))
               throw Error("aborted");
             if (Clock::now() >= options.expires)
               throw Error("deadline");
           };
           bool entered = false;
           try {
             guard();
             if (!managedOutput && backend_->outputActive())
               throw Error("busy");
             entered = true;
             if constexpr (std::is_void_v<R>) {
               fn(guard);
               guard();
               p->set_value();
             } else {
               auto value = fn(guard);
               guard();
               p->set_value(std::move(value));
             }
           } catch (const Error &e) {
             p->set_exception(std::current_exception());
             if (e.fatal ||
                 (entered && (e.code == "aborted" || e.code == "deadline"))) {
               control_->quitting = true;
               backend_->revoke();
               records_->fail(e);
               control_->wake.notify_all();
             }
           } catch (...) {
             p->set_exception(std::make_exception_ptr(Error("source", true)));
             control_->quitting = true;
             backend_->revoke();
             records_->fail(Error("source", true));
             control_->wake.notify_all();
           }
         },
         std::move(cancel)});
    control_->wake.notify_one();
    return result;
  }

public:
  // Creating the queue/backend is inert;Service starts its explicit owner
  // thread.
  Service(std::shared_ptr<Backend>, std::shared_ptr<RecordQueue>,
          std::size_t maxPending = 64);
  Service(const Service &) = delete;
  Service &operator=(const Service &) = delete;
  ~Service();
  std::future<void> initialize(CallOptions = {});
  std::future<std::vector<Host>> discover(std::uint32_t seconds,
                                          bool loopbackOnly, CallOptions = {});
  std::future<ConnectionInfo> connect(std::optional<Host>, CallOptions = {});
  // Reserved terminal lane:immediate rejection of new/queued work,not SDK
  // preemption.
  std::shared_future<Closed> close() noexcept;
  // Observe completion without initiating cleanup.
  std::shared_future<Closed> completion() const { return closed_; }
  // Finite expiry starts at submission,not at a delayed SDK dispatch.
  std::future<VibrationReceipt> vibrate(VibrationRequest, CallOptions = {});
  // Reserved bounded stop lane:coalesces pending requests per glove,not
  // ordinary queue capacity. Stop is not cancelled when its caller loses
  // interest. close() remains the terminal all-cue lane.
  std::shared_future<StopReceipt>
  stop(std::uint32_t gloveId, std::optional<std::uint64_t> intent = {});
  std::future<HapticsStatus> outputStatus(CallOptions = {});
  // Trusted local extension,not an executable RPC input. Every SDK call must
  // check guard. No native handle may escape the worker or callback lifetime.
  template <class F>
  auto onOwner(F fn, CallOptions options = {})
      -> std::future<decltype(fn(std::declval<Backend &>(),
                                 std::declval<const Guard &>()))> {
    return enqueue(
        [this, fn = std::move(fn)](const Guard &guard) mutable {
          return fn(*backend_, guard);
        },
        options);
  }
};
} // namespace health_codec_manus
