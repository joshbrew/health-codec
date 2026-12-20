#pragma once
#include <atomic>
#include <cstdint>
#include <openxr/openxr.h>
#include <string>
#include <thread>

namespace health_codec_openxr {
// App retains instance/session/action/path ownership and forwards lifecycle on
// the same owner thread.
struct Context {
  XrInstance instance;
  XrSession session;
  XrAction action;
  XrPath subaction_path;
  PFN_xrGetInstanceProcAddr get_instance_proc_addr;
  bool pcm_extension_enabled;
  XrSessionState state;
};
struct Rate {
  XrResult xr_result;
  float sample_rate;
};
struct Submitted {
  XrResult xr_result;
  std::uint32_t samples_consumed;
};
struct Closed {
  bool released;
  bool possible_output;
  bool stop_called;
  XrResult stop_result;
};
/** Source-only synchronous owner: no loader link, SDK download, polling,
 * threads or internal queue. Post bounded blocks from your worker/JS transport
 * onto this thread. One binding per session/action/path. This object must
 * outlive in-flight host requests; its destructor must run on the owner thread.
 * Quarantined leases stay reserved until native stop succeeds or the app
 * confirms session destruction. */
class PcmSession final {
public:
  explicit PcmSession(Context context);
  ~PcmSession() noexcept;
  PcmSession(const PcmSession &) = delete;
  PcmSession &operator=(const PcmSession &) = delete;
  Rate get_device_sample_rate();
  Submitted submit(const float *samples, std::uint32_t count, float sample_rate,
                   bool append, std::uint64_t expires_at_unix_ms);
  XrResult stop();
  Closed close();
  // Thread-safe terminal admission revocation: call synchronously when
  // accepting host close/cancel, BEFORE queuing owner-thread cleanup. In-flight
  // SDK work still needs stop/close acknowledgement.
  void revoke() noexcept { revoked_.store(true, std::memory_order_release); }
  // Call BEFORE the application invalidates its own handles; state loss latches
  // output off and stops.
  void state_changed(XrSessionState state);
  // Explicit recovery after focus returns; successful stop required, never
  // replays previous samples.
  XrResult resume();
  // Only after xrDestroySession has completed: no further SDK call, release the
  // quarantined lease.
  void session_destroyed();
  bool closed() const noexcept { return closed_; }
  bool possible_output() const noexcept { return possible_output_; }
  XrSessionState state() const noexcept { return context_.state; }
  // Native context is an escape hatch for app integrations, not permission to
  // share the leased action.
  const Context &api() const noexcept { return context_; }

private:
  void thread() const;
  void release();
  XrHapticActionInfo info() const;
  Context context_;
  std::thread::id owner_;
  PFN_xrGetDeviceSampleRateFB rate_{};
  PFN_xrApplyHapticFeedback apply_{};
  PFN_xrStopHapticFeedback stop_{};
  bool leased_ = false, closed_ = false, paused_ = false,
       possible_output_ = false, destroyed_ = false, calling_ = false;
  std::atomic<bool> revoked_{false};
  Closed close_result_{false, false, false, XR_SUCCESS};
};
} // namespace health_codec_openxr
