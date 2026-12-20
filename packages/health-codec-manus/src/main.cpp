#include "health_codec_manus/sdk_gateway.hpp"
int main() {
  return health_codec_manus::runManusSdkGateway(
      health_codec_manus::linkedSdkApi());
}
