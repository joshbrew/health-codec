// Original native test peer. Compiles against separately supplied pinned vendor
// headers; no SDK source/binary is bundled. Never used by a production opener.
#include "cast.h"
#include <thread>
#include <chrono>
#include <atomic>
#include <cstring>
#include <cstddef>
#include <cstdint>
static CusInitParams config{};
static std::thread producer;
static std::atomic<int> connected{0};
static unsigned int mode=0;
static void emit(){
  std::this_thread::sleep_for(std::chrono::milliseconds(10));
  if(mode==19005){for(int i=0;i<1000;i++)config.progressFn(i);return;}
  if(mode==19008||mode==19009||mode==19010||mode==19013){
    CusRawImageInfo n{};n.lines=1;n.samples=2;n.bitsPerSample=16;unsigned char data[4]={1,2,3,4};
    if(mode==19008){n.lines=2147483647;n.samples=2147483647;}
    if(mode==19013)n.bitsPerSample=12;
    config.newRawImageFn(mode==19010?nullptr:data,&n,mode==19009?2048:0,nullptr);return;
  }
  if(mode==19014)return;
  CusPosInfo pos{};pos.tm=INT64_MIN;pos.gx=1;pos.gy=2;pos.gz=3;pos.ax=4;pos.ay=5;pos.az=6;pos.mx=7;pos.my=8;pos.mz=9;pos.qw=2;pos.qx=3;pos.qy=4;pos.qz=5;
  CusProcessedImageInfo p{};p.width=2;p.height=1;p.bitsPerPixel=32;p.imageSize=8;p.micronsPerPixel=123;p.originX=-4;p.originY=5;p.tm=INT64_MAX;p.angle=-2;p.fps=30;p.overlay=7;p.format=Uncompressed;
  for(int i=0;i<10;i++){p.tgc[i].depth=i*2;p.tgc[i].gain=30+i;}
  unsigned char processed[8]={1,2,3,4,5,6,7,8};config.newProcessedImageFn(processed,&p,1,&pos);std::memset(processed,0,8);p.originX=999;pos.qw=99;
  CusRawImageInfo r{};r.lines=1;r.samples=2;r.bitsPerSample=16;r.axialSize=1;r.lateralSize=2;r.samplingRate=60;r.vsound=1540;r.tm=0;r.rf=1;r.fps=20;
  unsigned char raw[4]={0,128,255,127};config.newRawImageFn(raw,&r,0,nullptr);std::memset(raw,0,4);
  CusSpectralImageInfo s{};s.lines=1;s.samples=2;s.bitsPerSample=8;s.period=.1;s.micronsPerSample=3;s.velocityPerSample=.4;s.pw=1;
  unsigned char spectrum[2]={9,8};config.newSpectralImageFn(spectrum,&s);std::memset(spectrum,0,2);
  pos.qw=2;pos.tm=9007199254740993LL;config.newImuDataFn(&pos);pos.tm=0;pos.qw=99;
  config.newImageReadyFn(2,9007199254740993LL,8);config.freezeFn(2);config.buttonFn(ButtonDown,3);config.progressFn(42);config.errorFn("synthetic diagnostic");
}
extern "C" {
CAST_EXPORT CusInitParams castDefaultInitParams(){return {};}
CAST_EXPORT int castInit(const CusInitParams* p){config=*p;return p->width==7?-1:0;}
CAST_EXPORT int castConnect(const char*,unsigned int port,const char*,CusConnectFn cb){mode=port;if(mode==19002)return -1;if(mode==19004)return 0;connected=1;cb(4000,4001,mode==19003?-1:0);producer=std::thread(emit);return 0;}
CAST_EXPORT int castDisconnect(CusReturnFn cb){connected=0;cb(mode==19007?-1:0);return 0;}
CAST_EXPORT int castDestroy(){if(mode==19006)for(;;)std::this_thread::sleep_for(std::chrono::seconds(1));if(producer.joinable())producer.join();return 0;}
CAST_EXPORT int castIsConnected(){return connected;}
CAST_EXPORT int castProbeInfo(CusProbeInfo* p){if(mode==19015)return -1;*p={3,192,123,20,5000000};return 0;}
__declspec(dllexport) int fixtureLayout(int i){
  using Args=decltype(CusInitParams{}.args);
  #define L(T) sizeof(T),alignof(T)
  #define F(T,f) offsetof(T,f)
  const int facts[]={
    L(CusTgcInfo),F(CusTgcInfo,depth),F(CusTgcInfo,gain),
    L(CusPosInfo),F(CusPosInfo,tm),F(CusPosInfo,gx),F(CusPosInfo,gy),F(CusPosInfo,gz),F(CusPosInfo,ax),F(CusPosInfo,ay),F(CusPosInfo,az),F(CusPosInfo,mx),F(CusPosInfo,my),F(CusPosInfo,mz),F(CusPosInfo,qw),F(CusPosInfo,qx),F(CusPosInfo,qy),F(CusPosInfo,qz),
    L(CusProbeInfo),F(CusProbeInfo,version),F(CusProbeInfo,elements),F(CusProbeInfo,pitch),F(CusProbeInfo,radius),F(CusProbeInfo,frequency),
    L(CusProcessedImageInfo),F(CusProcessedImageInfo,width),F(CusProcessedImageInfo,height),F(CusProcessedImageInfo,bitsPerPixel),F(CusProcessedImageInfo,imageSize),F(CusProcessedImageInfo,micronsPerPixel),F(CusProcessedImageInfo,originX),F(CusProcessedImageInfo,originY),F(CusProcessedImageInfo,tm),F(CusProcessedImageInfo,angle),F(CusProcessedImageInfo,fps),F(CusProcessedImageInfo,overlay),F(CusProcessedImageInfo,format),F(CusProcessedImageInfo,tgc),
    L(CusRawImageInfo),F(CusRawImageInfo,lines),F(CusRawImageInfo,samples),F(CusRawImageInfo,bitsPerSample),F(CusRawImageInfo,axialSize),F(CusRawImageInfo,lateralSize),F(CusRawImageInfo,samplingRate),F(CusRawImageInfo,vsound),F(CusRawImageInfo,tm),F(CusRawImageInfo,jpeg),F(CusRawImageInfo,rf),F(CusRawImageInfo,angle),F(CusRawImageInfo,fps),F(CusRawImageInfo,tgc),
    L(CusSpectralImageInfo),F(CusSpectralImageInfo,lines),F(CusSpectralImageInfo,samples),F(CusSpectralImageInfo,bitsPerSample),F(CusSpectralImageInfo,period),F(CusSpectralImageInfo,micronsPerSample),F(CusSpectralImageInfo,velocityPerSample),F(CusSpectralImageInfo,pw),
    L(Args),F(Args,argc),F(Args,argv),
    L(CusInitParams),F(CusInitParams,args),F(CusInitParams,storeDir),F(CusInitParams,newProcessedImageFn),F(CusInitParams,newRawImageFn),F(CusInitParams,newSpectralImageFn),F(CusInitParams,newImageReadyFn),F(CusInitParams,newImuDataFn),F(CusInitParams,freezeFn),F(CusInitParams,buttonFn),F(CusInitParams,progressFn),F(CusInitParams,errorFn),F(CusInitParams,width),F(CusInitParams,height)
  };
  return i>=0&&i<sizeof(facts)/sizeof(facts[0])?facts[i]:-1;
}
}
