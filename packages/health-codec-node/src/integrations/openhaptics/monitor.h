// Original process-private FFI ABI. Application IPC uses canonical health-wire.
#pragma once
#include <stdint.h>
#if defined(_WIN32)
#define HC_EXPORT extern "C" __declspec(dllexport)
#else
#define HC_EXPORT extern "C" __attribute__((visibility("default")))
#endif
struct HcRequest { uint32_t parameter, accessor, count; };
struct HcError { uint32_t errorCode; int32_t internalErrorCode; uint32_t hHD; int32_t readIndex; uint32_t stage; };
struct HcErrors { uint32_t count, complete; HcError entries[64]; };
struct HcValue { uint32_t count, bytes; double numbers[16]; int64_t integers[16]; uint8_t text[1024]; };
struct HcBatch { uint32_t handle, callbackCount, frameEntered, frameEnded, count; HcErrors errors; HcValue values[49]; };
struct HcMeta { uint32_t profile, longBytes, handle, calibration, serialBytes, versionBytes; uint8_t serial[1024], version[1024]; };
struct HcClose { uint32_t noHandleOpened, forceOff, deviceDisabled; HcErrors errors; };
// Return0 on success. No strings are decoded or NUL-terminated across this ABI.
HC_EXPORT uint32_t hc_oh_sizeof(uint32_t kind);
HC_EXPORT uint32_t hc_oh_profile();
HC_EXPORT const char* hc_oh_contract();
HC_EXPORT int hc_oh_open(const char* library,const char* config,const uint8_t* serial,uint32_t serialBytes,HcMeta*,HcClose*);
HC_EXPORT int hc_oh_read(const HcRequest*,uint32_t count,HcBatch*);
HC_EXPORT int hc_oh_close(HcClose*);
