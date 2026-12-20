// Independent demand-driven HD monitor. No JS/Python callback enters HDAPI.
#include "monitor.h"
#include <HD/hd.h>
#include <cstring>
#include <cstddef>
#include <limits>
#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#else
#include <dlfcn.h>
#endif
static_assert(sizeof(void*)==8 && sizeof(HHD)==4 && sizeof(HDenum)==4 && sizeof(HDboolean)==1 && sizeof(HDint)==4 && sizeof(HDfloat)==4 && sizeof(HDdouble)==8 && sizeof(HDErrorInfo)==12,"Unsupported SDK ABI");
#if defined(_WIN32)
static_assert(sizeof(HDlong)==4,"Windows LLP64 required");
#else
static_assert(sizeof(HDlong)==8,"Linux LP64 required");
#endif
namespace {
struct Spec { HDenum parameter; uint32_t accessors,lengths; };
const Spec specs[]={
#include "read-plan.inc"
};
static_assert(sizeof(specs)/sizeof(specs[0])==49,"Selected plan mismatch");
#define SYMBOLS(X) X(hdInitDevice) X(hdGetCurrentDevice) X(hdDisableDevice) X(hdBeginFrame) X(hdEndFrame) X(hdGetError) X(hdDisable) X(hdIsEnabled) X(hdGetBooleanv) X(hdGetIntegerv) X(hdGetFloatv) X(hdGetDoublev) X(hdGetLongv) X(hdGetString) X(hdCheckCalibration) X(hdScheduleSynchronous)
#define DECLARE(n) decltype(&n) p_##n=nullptr;
SYMBOLS(DECLARE)
#undef DECLARE
void* module=nullptr;
HHD handle=HD_INVALID_HANDLE;
bool opened=false,attempted=false;
// No unbounded stack drains. Incomplete is explicit;never promote stale values.
void drain(HcErrors& out,int32_t index,uint32_t stage){
 if(!out.complete)return;
 while(out.count<64){
  const auto e=p_hdGetError();
  if(e.errorCode==HD_SUCCESS)return;
  out.entries[out.count++]={e.errorCode,e.internalErrorCode,e.hHD,index,stage};
 }
 out.complete=0;
}
bool clean(const HcErrors& e){return e.complete && e.count==0;}
bool copyString(HDstring src,uint8_t* dst,uint32_t& length){
 if(!src)return false;
 for(uint32_t i=0;i<=1024;i++){if(src[i]==0){length=i;return true;}if(i<1024)dst[i]=static_cast<uint8_t>(src[i]);}
 return false;
}
void* symbol(const char* name){
#if defined(_WIN32)
 return reinterpret_cast<void*>(GetProcAddress(static_cast<HMODULE>(module),name));
#else
 return dlsym(module,name);
#endif
}
bool load(const char* path){
 if(!path || !*path)return false;
#if defined(_WIN32)
 const int n=MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,path,-1,nullptr,0);
 if(n<2 || n>32768)return false;
 wchar_t wide[32768];if(!MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,path,-1,wide,n))return false;
 // Absolute SDK path,dependencies confined to its directory and OS directories.
 if(!((n>3 && wide[1]==L':' && (wide[2]==L'\\' || wide[2]==L'/')) || (wide[0]==L'\\'&&wide[1]==L'\\')))return false;
 module=LoadLibraryExW(wide,nullptr,LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR|LOAD_LIBRARY_SEARCH_SYSTEM32);
#else
 if(path[0]!='/')return false;
 module=dlopen(path,RTLD_NOW|RTLD_LOCAL);
#endif
 if(!module)return false;
#define BIND(n) p_##n=reinterpret_cast<decltype(p_##n)>(symbol(#n));if(!p_##n)return false;
 SYMBOLS(BIND)
#undef BIND
 return true;
}
struct Work {const HcRequest* requests;uint32_t count;HcBatch* out;};
HDCallbackCode HDCALLBACK frame(void* data){
 auto& w=*static_cast<Work*>(data);auto& b=*w.out;
 if(++b.callbackCount!=1)return HD_CALLBACK_DONE;
 // Native callback only. No allocation,IPC,application hooks or logging here.
 p_hdDisable(HD_FORCE_OUTPUT);const auto force=p_hdIsEnabled(HD_FORCE_OUTPUT);drain(b.errors,-1,1);
 if(force || !clean(b.errors))return HD_CALLBACK_DONE;
 b.frameEntered=1;p_hdBeginFrame(handle);drain(b.errors,-1,2);
 if(clean(b.errors))for(uint32_t i=0;i<w.count;i++){
  const auto& r=w.requests[i];auto& v=b.values[i];v.count=r.count;
  // Full maximum documented buffer capacity,even when a3-slot model is selected.
  HDboolean flags[16]={};HDint ints[16]={};HDfloat floats[16]={};HDdouble doubles[16]={};HDlong longs[16]={};
  const auto parameter=specs[r.parameter].parameter;
  switch(r.accessor){
   case 0:p_hdGetBooleanv(parameter,flags);for(uint32_t j=0;j<r.count;j++)v.numbers[j]=flags[j];break;
   case 1:p_hdGetIntegerv(parameter,ints);for(uint32_t j=0;j<r.count;j++)v.numbers[j]=ints[j];break;
   case 2:p_hdGetFloatv(parameter,floats);for(uint32_t j=0;j<r.count;j++)v.numbers[j]=floats[j];break;
   case 3:p_hdGetDoublev(parameter,doubles);for(uint32_t j=0;j<r.count;j++)v.numbers[j]=doubles[j];break;
   case 4:p_hdGetLongv(parameter,longs);for(uint32_t j=0;j<r.count;j++)v.integers[j]=longs[j];break;
   case 5:if(!copyString(p_hdGetString(parameter),v.text,v.bytes))b.errors.complete=0;break;
  }
  drain(b.errors,static_cast<int32_t>(i),3);
  if(!b.errors.complete)break;
 }
 // Pair every attempted begin,including an error from hdBeginFrame.
 p_hdEndFrame(handle);b.frameEnded=1;drain(b.errors,-1,4);
 return HD_CALLBACK_DONE;
}
}
uint32_t hc_oh_profile(){
#if defined(_WIN32)
 return 1;
#else
 return 2;
#endif
}
uint32_t hc_oh_sizeof(uint32_t kind){switch(kind){case 0:return sizeof(HcRequest);case 1:return sizeof(HcBatch);case 2:return sizeof(HcMeta);case 3:return sizeof(HcClose);default:return 0;}}
const char* hc_oh_contract(){return
#include "contract.inc"
;}
int hc_oh_close(HcClose* out){
 if(!out)return 1;
 std::memset(out,0,sizeof(*out));out->errors.complete=1;out->noHandleOpened=opened?0:1;
 if(opened){
  p_hdDisable(HD_FORCE_OUTPUT);const auto force=p_hdIsEnabled(HD_FORCE_OUTPUT);drain(out->errors,-1,6);
  out->forceOff=force==0 && clean(out->errors);
  const auto before=out->errors.count;
  p_hdDisableDevice(handle);drain(out->errors,-1,7);
  out->deviceDisabled=out->errors.complete && out->errors.count==before;
  opened=false;handle=HD_INVALID_HANDLE;
 }
 // Leave the library resident until process exit;never unload a potentially
 // outstanding vendor callback after a failed/uncertain native call.
 return clean(out->errors)?0:5;
}
int hc_oh_open(const char* library,const char* config,const uint8_t* serial,uint32_t serialBytes,HcMeta* meta,HcClose* cleanup){
 if(!meta||!cleanup||!config||!*config||!serial||!serialBytes||serialBytes>1024)return 1;
 std::memset(meta,0,sizeof(*meta));std::memset(cleanup,0,sizeof(*cleanup));cleanup->noHandleOpened=1;cleanup->errors.complete=1;
 if(attempted)return 2;attempted=true;
 if(!load(library))return 3;
 HcErrors e={};e.complete=1;
 if(p_hdGetCurrentDevice()!=HD_INVALID_HANDLE)return 2;
 drain(e,-1,0);if(!clean(e))return 5;
 handle=p_hdInitDevice(config);opened=handle!=HD_INVALID_HANDLE;
 drain(e,-1,0);
 int failure=5;
 if(opened && clean(e)){
  p_hdDisable(HD_FORCE_OUTPUT);const auto force=p_hdIsEnabled(HD_FORCE_OUTPUT);drain(e,-1,1);
  if(!force && clean(e)){
   meta->profile=hc_oh_profile();meta->longBytes=sizeof(HDlong);meta->handle=handle;
   bool strings=copyString(p_hdGetString(HD_DEVICE_SERIAL_NUMBER),meta->serial,meta->serialBytes);
   strings=copyString(p_hdGetString(HD_VERSION),meta->version,meta->versionBytes)&&strings;
   meta->calibration=p_hdCheckCalibration();drain(e,-1,0);
   if(strings && clean(e)){
    if(meta->serialBytes==serialBytes && std::memcmp(serial,meta->serial,serialBytes)==0)return 0;
    failure=2;
   }
  }
 }
 hc_oh_close(cleanup);
 // Preserve startup and cleanup native errors in one bounded report.
 for(uint32_t i=0;i<e.count && cleanup->errors.count<64;i++)cleanup->errors.entries[cleanup->errors.count++]=e.entries[i];
 if(!e.complete || cleanup->errors.count==64)cleanup->errors.complete=0;
 return failure;
}
int hc_oh_read(const HcRequest* requests,uint32_t count,HcBatch* out){
 if(!out||!requests||!opened||count<1||count>49)return 1;
 std::memset(out,0,sizeof(*out));out->handle=handle;out->count=count;out->errors.complete=1;
 uint64_t seen=0;
 for(uint32_t i=0;i<count;i++){
  const auto& r=requests[i];if(r.parameter>=49||r.accessor>=6||r.count>16)return 1;
  const auto& spec=specs[r.parameter];
  if(!(spec.accessors&(1u<<r.accessor)) || (r.accessor==5?r.count!=0:!(spec.lengths&(1u<<r.count))) || (seen&(uint64_t(1)<<r.parameter)))return 1;
  seen|=uint64_t(1)<<r.parameter;
  out->values[i].count=r.count;
 }
 drain(out->errors,-1,0);if(!clean(out->errors))return 0;
 Work work={requests,count,out};p_hdScheduleSynchronous(frame,&work,HD_DEFAULT_SCHEDULER_PRIORITY);drain(out->errors,-1,5);
 return 0;
}
