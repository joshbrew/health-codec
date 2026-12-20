#include "health_codec_openxr/pcm_session.hpp"
#include <chrono>
#include <cmath>
#include <cstring>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <vector>
using namespace health_codec_openxr;
static int checks = 0, applies = 0, stops = 0, rates = 0, loads = 0;
static XrResult apply_result = XR_SUCCESS, stop_result = XR_SUCCESS,
                rate_result = XR_SUCCESS;
static float rate_value = 2000;
static uint32_t consumed = 1;
static bool last_append = false;
static std::vector<float> last_samples;
static PcmSession *reenter = nullptr;
void check(bool v) {
  if (!v)
    throw std::runtime_error("check failed " + std::to_string(checks + 1));
  checks++;
}
template <class F> void rejects(F f) {
  bool threw = false;
  try {
    f();
  } catch (const std::exception &) {
    threw = true;
  }
  check(threw);
}
XrResult XRAPI_PTR rate_fn(XrSession, const XrHapticActionInfo *a,
                           XrDevicePcmSampleRateGetInfoFB *r) {
  rates++;
  check(a->type == XR_TYPE_HAPTIC_ACTION_INFO && a->next == nullptr);
  check(r->type == XR_TYPE_DEVICE_PCM_SAMPLE_RATE_STATE_FB &&
        r->next == nullptr);
  r->sampleRate = rate_value;
  return rate_result;
}
XrResult XRAPI_PTR apply_fn(XrSession, const XrHapticActionInfo *a,
                            const XrHapticBaseHeader *base) {
  applies++;
  check(a->subactionPath != XR_NULL_PATH);
  check(base->type == XR_TYPE_HAPTIC_PCM_VIBRATION_FB && base->next == nullptr);
  const auto *p = reinterpret_cast<const XrHapticPcmVibrationFB *>(base);
  check(p->sampleRate == 2000);
  last_append = p->append == XR_TRUE;
  last_samples.assign(p->buffer, p->buffer + p->bufferSize);
  *p->samplesConsumed = consumed;
  if (reenter)
    rejects([] { reenter->stop(); });
  return apply_result;
}
XrResult XRAPI_PTR stop_fn(XrSession, const XrHapticActionInfo *a) {
  stops++;
  check(a->type == XR_TYPE_HAPTIC_ACTION_INFO && a->next == nullptr);
  return stop_result;
}
XrResult XRAPI_PTR proc(XrInstance, const char *name, PFN_xrVoidFunction *fn) {
  loads++;
  if (!strcmp(name, "xrGetDeviceSampleRateFB"))
    *fn = reinterpret_cast<PFN_xrVoidFunction>(rate_fn);
  else if (!strcmp(name, "xrApplyHapticFeedback"))
    *fn = reinterpret_cast<PFN_xrVoidFunction>(apply_fn);
  else if (!strcmp(name, "xrStopHapticFeedback"))
    *fn = reinterpret_cast<PFN_xrVoidFunction>(stop_fn);
  else
    return XR_ERROR_FUNCTION_UNSUPPORTED;
  return XR_SUCCESS;
}
XrResult XRAPI_PTR unavailable(XrInstance, const char *, PFN_xrVoidFunction *) {
  return XR_ERROR_FUNCTION_UNSUPPORTED;
}
Context context(XrPath path = 1) {
  return {reinterpret_cast<XrInstance>(1),
          reinterpret_cast<XrSession>(2),
          reinterpret_cast<XrAction>(3),
          path,
          proc,
          true,
          XR_SESSION_STATE_FOCUSED};
}
const uint64_t expiry = std::chrono::duration_cast<std::chrono::milliseconds>(
                            std::chrono::system_clock::now().time_since_epoch())
                            .count() +
                        30000;
float samples[] = {-1, 0, 1};
int main() {
  try {
    auto c = context();
    c.pcm_extension_enabled = false;
    rejects([&] { PcmSession p(c); });
    check(loads == 0);
    c = context();
    c.subaction_path = 0;
    rejects([&] { PcmSession p(c); });
    c = context();
    c.get_instance_proc_addr = unavailable;
    rejects([&] { PcmSession p(c); });
    {
      PcmSession p(context());
      check(applies == 0 && stops == 0);
      rejects([] { PcmSession duplicate(context()); });
      PcmSession right(context(2));
      check(right.close().released);
      check(p.close().released);
      check(p.close().released);
      PcmSession fresh(context());
      int before = stops;
      rejects([&] { p.stop(); });
      rejects([&] { p.state_changed(XR_SESSION_STATE_VISIBLE); });
      check(stops == before);
      check(fresh.close().released);
    }
    {
      PcmSession p(context());
      auto r = p.get_device_sample_rate();
      check(r.xr_result == XR_SUCCESS && r.sample_rate == 2000);
      rate_value = 0;
      rate_result = XR_SESSION_NOT_FOCUSED;
      r = p.get_device_sample_rate();
      check(r.xr_result == XR_SESSION_NOT_FOCUSED && r.sample_rate == 0);
      rate_value = 2000;
      rate_result = XR_SUCCESS;
      int before = applies;
      for (float rate : {0.f, -1.f, std::numeric_limits<float>::infinity(),
                         std::numeric_limits<float>::quiet_NaN()})
        rejects([&] { p.submit(samples, 3, rate, false, expiry); });
      rejects([&] { p.submit(nullptr, 1, 2000, false, expiry); });
      rejects([&] { p.submit(samples, 0, 2000, false, expiry); });
      rejects([&] { p.submit(samples, 4001, 2000, false, expiry); });
      rejects([&] { p.submit(samples, 3, 2000, false, 1); });
      float bad[] = {1.01f};
      rejects([&] { p.submit(bad, 1, 2000, false, expiry); });
      check(applies == before);
      consumed = 1;
      auto written = p.submit(samples, 3, 2000, false, expiry);
      check(written.samples_consumed == 1 && written.xr_result == 0 &&
            !last_append);
      check(last_samples == std::vector<float>({-1, 0, 1}));
      consumed = 0;
      written = p.submit(samples, 3, 2000, true, expiry);
      check(written.samples_consumed == 0 && last_append);
      std::vector<float> maximum(4000, 0);
      consumed = 4000;
      check(
          p.submit(maximum.data(), 4000, 2000, true, expiry).samples_consumed ==
          4000);
      check(p.stop() == XR_SUCCESS && !p.possible_output());
      check(p.close().released);
    }
    {
      PcmSession p(context());
      consumed = 0;
      apply_result = XR_SESSION_NOT_FOCUSED;
      check(p.submit(samples, 3, 2000, false, expiry).xr_result ==
            XR_SESSION_NOT_FOCUSED);
      rejects([&] { p.submit(samples, 3, 2000, true, expiry); });
      apply_result = XR_SUCCESS;
      check(p.resume() == XR_SUCCESS);
      consumed = 3;
      p.submit(samples, 3, 2000, false, expiry);
      p.state_changed(XR_SESSION_STATE_VISIBLE);
      check(!p.possible_output());
      rejects([&] { p.submit(samples, 3, 2000, true, expiry); });
      p.state_changed(XR_SESSION_STATE_FOCUSED);
      rejects([&] { p.submit(samples, 3, 2000, true, expiry); });
      check(p.resume() == XR_SUCCESS);
      p.submit(samples, 3, 2000, false, expiry);
      check(p.close().released);
    }
    {
      PcmSession p(context());
      consumed = 3;
      p.submit(samples, 3, 2000, false, expiry);
      stop_result = XR_SESSION_NOT_FOCUSED;
      auto r = p.close();
      check(!r.released && r.possible_output && r.stop_called &&
            r.stop_result == XR_SESSION_NOT_FOCUSED);
      rejects([] { PcmSession duplicate(context()); });
      int before = stops;
      p.session_destroyed();
      check(p.close().released && stops == before);
      rejects([&] { p.stop(); });
      PcmSession fresh(context());
      check(fresh.close().released);
      stop_result = XR_SUCCESS;
    }
    {
      PcmSession p(context());
      consumed = 4;
      rejects([&] { p.submit(samples, 3, 2000, false, expiry); });
      check(p.possible_output());
      rejects([&] { p.submit(samples, 3, 2000, false, expiry); });
      check(p.close().released);
      consumed = 3;
    }
    {
      PcmSession p(context());
      reenter = &p;
      p.submit(samples, 3, 2000, false, expiry);
      reenter = nullptr;
      check(p.close().released);
    }
    {
      PcmSession p(context());
      bool wrong = false;
      std::thread other([&] {
        try {
          p.submit(samples, 3, 2000, false, expiry);
        } catch (const std::logic_error &) {
          wrong = true;
        }
        p.revoke();
      });
      other.join();
      check(wrong);
      rejects([&] { p.submit(samples, 3, 2000, false, expiry); });
      rejects([&] { p.resume(); });
      check(p.close().released);
    }
    {
      int before = stops;
      {
        PcmSession p(context());
        p.submit(samples, 3, 2000, false, expiry);
      }
      check(stops == before + 1);
      PcmSession next(context());
      check(next.close().released);
    }
    std::cout
        << "{\"nativeChecks\":" << checks
        << ",\"realSdkHeaders\":true,\"fakeDispatch\":true,\"realThread\":true,"
           "\"openXrRuntimeExecuted\":false,\"physicalOutput\":false}"
        << std::endl;
    return 0;
  } catch (const std::exception &e) {
    std::cerr << e.what() << std::endl;
    return 1;
  }
}
