#pragma once
#include "gateway.hpp"
#include "sdk_backend.hpp"
namespace health_codec_manus {
GatewayContext manusGatewayContext(SdkApi, const Value &);
int runManusSdkGateway(SdkApi, std::function<void()> afterOpen = {});
} // namespace health_codec_manus
