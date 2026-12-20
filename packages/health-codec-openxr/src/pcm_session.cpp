#include "health_codec_openxr/pcm_session.hpp"
#include <chrono>
#include <cmath>
#include <mutex>
#include <set>
#include <stdexcept>
#include <tuple>
#include <type_traits>

namespace health_codec_openxr {
namespace {
template <class T> std::uintptr_t bits(T value) {
  if constexpr (std::is_pointer_v<T>)
    return reinterpret_cast<std::uintptr_t>(value);
  else
    return static_cast<std::uintptr_t>(value);
}
using Key = std::tuple<std::uintptr_t, std::uintptr_t, XrPath>;
std::mutex leases_mutex;
std::set<Key> leases;
Key key(const Context &c) {
  return {bits(c.session), bits(c.action), c.subaction_path};
}
struct Call {
  bool &active;
  explicit Call(bool &a) : active(a) {
    if (a)
      throw std::logic_error("OpenXR PCM reentry");
    a = true;
  }
  ~Call() { active = false; }
};
} // namespace
void PcmSession::thread() const {
  if (std::this_thread::get_id() != owner_)
    throw std::logic_error("OpenXR PCM owner thread required");
}
XrHapticActionInfo PcmSession::info() const {
  return {XR_TYPE_HAPTIC_ACTION_INFO, nullptr, context_.action,
          context_.subaction_path};
}
PcmSession::PcmSession(Context c)
    : context_(c), owner_(std::this_thread::get_id()) {
  if (!c.instance || !c.session || !c.action || !c.subaction_path ||
      !c.get_instance_proc_addr || !c.pcm_extension_enabled)
    throw std::invalid_argument(
        "Explicit valid OpenXR context and enabled XR_FB_haptic_pcm required");
  // Reserve before resolving function pointers. Native SDK calls never occur
  // under the lease lock.
  {
    std::lock_guard<std::mutex> lock(leases_mutex);
    if (!leases.insert(key(c)).second)
      throw std::logic_error("OpenXR PCM binding busy");
    leased_ = true;
  }
  try {
    auto load = [&](const char *name, auto &target) {
      PFN_xrVoidFunction fn{};
      const auto result = c.get_instance_proc_addr(c.instance, name, &fn);
      if (result != XR_SUCCESS || !fn)
        throw std::runtime_error("OpenXR PCM function unavailable");
      target = reinterpret_cast<std::remove_reference_t<decltype(target)>>(fn);
    };
    load("xrGetDeviceSampleRateFB", rate_);
    load("xrApplyHapticFeedback", apply_);
    load("xrStopHapticFeedback", stop_);
    paused_ = c.state != XR_SESSION_STATE_FOCUSED;
  } catch (...) {
    release();
    throw;
  }
}
PcmSession::~PcmSession() noexcept {
  // Do not call SDK on an arbitrary destructor thread. A failed stop
  // intentionally keeps the lease.
  if (std::this_thread::get_id() == owner_ && !calling_)
    try {
      close();
    } catch (...) {
    }
}
void PcmSession::release() {
  if (leased_) {
    std::lock_guard<std::mutex> lock(leases_mutex);
    leases.erase(key(context_));
    leased_ = false;
  }
}
Rate PcmSession::get_device_sample_rate() {
  thread();
  if (closed_ || destroyed_)
    throw std::logic_error("OpenXR PCM closed");
  Call call(calling_);
  auto action = info();
  XrDevicePcmSampleRateStateFB rate{XR_TYPE_DEVICE_PCM_SAMPLE_RATE_STATE_FB,
                                    nullptr, 0};
  const auto result = rate_(context_.session, &action, &rate);
  return {result, rate.sampleRate};
}
Submitted PcmSession::submit(const float *samples, std::uint32_t count,
                             float sample_rate, bool append,
                             std::uint64_t expiry) {
  thread();
  if (closed_ || destroyed_ || paused_ ||
      revoked_.load(std::memory_order_acquire) ||
      context_.state != XR_SESSION_STATE_FOCUSED)
    throw std::logic_error("OpenXR PCM inactive");
  if (!samples || count < 1 || count > XR_MAX_HAPTIC_PCM_BUFFER_SIZE_FB ||
      !std::isfinite(sample_rate) || sample_rate <= 0)
    throw std::invalid_argument("Invalid PCM block");
  for (std::uint32_t i = 0; i < count; i++)
    if (!std::isfinite(samples[i]) || samples[i] < -1 || samples[i] > 1)
      throw std::invalid_argument("PCM samples must be in [-1,1]");
  const auto now = std::chrono::duration_cast<std::chrono::milliseconds>(
                       std::chrono::system_clock::now().time_since_epoch())
                       .count();
  if (now < 0 || expiry <= static_cast<std::uint64_t>(now) ||
      expiry - static_cast<std::uint64_t>(now) > 60000)
    throw std::logic_error("Expired or excessive PCM deadline");
  Call call(calling_);
  if (revoked_.load(std::memory_order_acquire))
    throw std::logic_error("OpenXR PCM revoked");
  auto action = info();
  std::uint32_t consumed = 0;
  XrHapticPcmVibrationFB pcm{
      XR_TYPE_HAPTIC_PCM_VIBRATION_FB,    nullptr,  count, samples, sample_rate,
      append ? XrBool32{1} : XrBool32{0}, &consumed};
  possible_output_ = true;
  const auto result =
      apply_(context_.session, &action,
             reinterpret_cast<const XrHapticBaseHeader *>(&pcm));
  if (consumed > count) {
    paused_ = true;
    throw std::runtime_error("Invalid OpenXR samplesConsumed");
  }
  if (result != XR_SUCCESS)
    paused_ = true;
  return {result, consumed};
}
XrResult PcmSession::stop() {
  thread();
  if (destroyed_ || !leased_)
    throw std::logic_error("OpenXR PCM no longer owns binding");
  Call call(calling_);
  auto action = info();
  const auto result = stop_(context_.session, &action);
  if (result == XR_SUCCESS)
    possible_output_ = false;
  else
    paused_ = true;
  return result;
}
Closed PcmSession::close() {
  thread();
  if (closed_ && close_result_.released)
    return close_result_;
  if (calling_)
    throw std::logic_error("OpenXR PCM reentry");
  revoke();
  closed_ = true;
  paused_ = true;
  bool called = false;
  auto result = XR_SUCCESS;
  if (possible_output_ && !destroyed_) {
    called = true;
    result = stop();
  }
  if (!possible_output_ || destroyed_)
    release();
  close_result_ = {!leased_, possible_output_, called, result};
  return close_result_;
}
void PcmSession::state_changed(XrSessionState state) {
  thread();
  if (calling_)
    throw std::logic_error("OpenXR PCM reentry");
  if (destroyed_ || !leased_)
    throw std::logic_error("OpenXR PCM no longer owns binding");
  context_.state = state;
  if (state != XR_SESSION_STATE_FOCUSED) {
    paused_ = true;
    if (possible_output_)
      stop();
  }
}
XrResult PcmSession::resume() {
  thread();
  if (closed_ || destroyed_ || revoked_.load(std::memory_order_acquire) ||
      context_.state != XR_SESSION_STATE_FOCUSED)
    throw std::logic_error("OpenXR PCM inactive");
  const auto result = stop();
  if (result == XR_SUCCESS)
    paused_ = false;
  return result;
}
void PcmSession::session_destroyed() {
  thread();
  if (calling_)
    throw std::logic_error("OpenXR PCM reentry");
  destroyed_ = closed_ = paused_ = true;
  possible_output_ = false;
  release();
  close_result_ = {true, false, false, XR_SUCCESS};
}
} // namespace health_codec_openxr
