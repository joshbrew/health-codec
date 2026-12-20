// Original synthetic D2XX DLL. No vendor headers/library/kernel driver/USB.
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdint.h>
#include <cstring>
#include <string>
#include <vector>
#include <algorithm>
#include <cstdlib>
static HMODULE module;static std::string name;static bool opened=false;static unsigned writes=0,polls=0,reads=0;static std::vector<uint8_t> rx;
BOOL WINAPI DllMain(HINSTANCE h,DWORD reason,LPVOID){if(reason==DLL_PROCESS_ATTACH)module=h;return TRUE;}
static bool mode(const char* value){if(name.empty()){wchar_t path[32768];GetModuleFileNameW(module,path,32768);std::wstring p(path);const auto start=p.find_last_of(L"\\/");p=p.substr(start+1);for(const auto c:p)name.push_back(static_cast<char>(c));}return name==std::string(value)+".dll";}
static void hang(){Sleep(30000);}
static void owned(void* h){if(!opened||h!=reinterpret_cast<void*>(0x1234))std::_Exit(91);}
static const char* serial(){static const char opaque[]={'N',char(255),'I',0};return mode("opaque")?opaque:"NIF0001";}
static void packet(int middle){uint8_t b[16];std::memset(b,65,16);b[0]=60;b[15]=62;int values[]={-32768,middle,32767};for(int axis=0;axis<3;axis++){const unsigned u=static_cast<uint16_t>(values[axis]);for(int j=0;j<4;j++)b[1+axis*4+j]=65+((u>>(4*j))&15);}b[13]=192;b[14]=0;if(mode("malformed"))b[1]=0;rx.insert(rx.end(),b,b+16);}
#define API extern "C" __declspec(dllexport) uint32_t WINAPI
API FT_CreateDeviceInfoList(uint32_t* count){if(mode("init-hang")){DWORD n;const char marker[]="NATIVE_INIT_ENTERED\n";WriteFile(GetStdHandle(STD_ERROR_HANDLE),marker,sizeof(marker)-1,&n,nullptr);hang();}*count=mode("many")?129:mode("duplicate")?3:2;return 0;}
API FT_GetDeviceInfoDetail(uint32_t index,uint32_t* flags,uint32_t* type,uint32_t* id,uint32_t* location,void* ser,void* desc,void** handle){
 *flags=mode("busy")&&index?1:0;*type=5;*id=(mode("wrong-id")&&index)?0x04036001:0x0403cb48;*location=27+index;*handle=mode("borrowed")&&index?reinterpret_cast<void*>(0x9999):nullptr;
 std::strcpy(static_cast<char*>(ser),index?serial():"OTHER");std::strcpy(static_cast<char*>(desc),mode("wrong-description")&&index?"OTHER":"FALCON HAPTIC");return 0;
}
API FT_OpenEx(void* ser,uint32_t flag,void** handle){if(flag!=1||std::strcmp(static_cast<char*>(ser),serial()))std::_Exit(92);if(mode("open-error"))return 4;if(mode("unknown-open")){*handle=reinterpret_cast<void*>(0x9999);return 4;}if(mode("null-open")){*handle=nullptr;return 0;}opened=true;*handle=reinterpret_cast<void*>(0x1234);return 0;}
API FT_GetDeviceInfo(void* handle,uint32_t* type,uint32_t* id,void* ser,void* desc,void* dummy){owned(handle);if(dummy)std::_Exit(93);*type=5;*id=0x0403cb48;std::strcpy(static_cast<char*>(ser),mode("wrong-open-serial")?"WRONG":mode("changed-identity")&&writes?"WRONG":serial());std::strcpy(static_cast<char*>(desc),"FALCON HAPTIC");return 0;}
API FT_GetLibraryVersion(uint32_t* value){*value=0x00010430;return 0;}
API FT_GetDriverVersion(void* handle,uint32_t* value){owned(handle);*value=0x00021236;return 0;}
API FT_SetTimeouts(void* handle,uint32_t read,uint32_t write){owned(handle);if(read!=5||write!=50)std::_Exit(94);return 0;}
API FT_SetBaudRate(void* handle,uint32_t baud){owned(handle);if(baud!=1456312)std::_Exit(95);return mode("config-error")?6:0;}
API FT_SetLatencyTimer(void* handle,uint8_t latency){owned(handle);if(latency!=1)std::_Exit(96);return 0;}
API FT_SetDataCharacteristics(void* handle,uint8_t bits,uint8_t stop,uint8_t parity){owned(handle);if(bits!=8||stop||parity)std::_Exit(97);return 0;}
API FT_SetFlowControl(void* handle,uint16_t flow,uint8_t xon,uint8_t xoff){owned(handle);if(flow||xon||xoff)std::_Exit(98);return 0;}
API FT_Purge(void* handle,uint32_t mask){owned(handle);if(mask!=3)std::_Exit(99);rx.clear();return 0;}
API FT_GetQueueStatus(void* handle,uint32_t* value){owned(handle);polls++;if(mode("read-hang")&&writes>=2)hang();if(mode("queue-error")&&writes>=2)return 4;if(mode("queue-overflow")&&writes>=2){*value=4097;return 0;}*value=uint32_t(rx.size());return 0;}
API FT_GetModemStatus(void* handle,uint32_t* value){owned(handle);*value=(writes<<16)|(polls&65535);return 0;}
API FT_Write(void* handle,void* data,uint32_t size,uint32_t* written){owned(handle);if(size!=16||std::memcmp(data,"<AAAAAAAAAAAAAA>",16))std::_Exit(100);writes++;if(mode("crash")&&writes>=2)std::_Exit(23);if(mode("close-write-error")&&writes>=2)return 4;if(mode("write-error"))return 4;if(mode("partial-write")){*written=15;return 0;}*written=16;if(!mode("no-reply")&&!(mode("read-no-reply")&&writes>=2)){packet(writes);if(mode("multiple"))packet(writes+1000);}return 0;}
API FT_Read(void* handle,void* data,uint32_t capacity,uint32_t* count){owned(handle);reads++;if(mode("read-slow")&&writes>=2)Sleep(150);if(mode("read-error")&&writes>=2)return 4;const auto n=mode("fragment")?std::min<size_t>(3,std::min<size_t>(capacity,rx.size())):std::min<size_t>(capacity,rx.size());std::memcpy(data,rx.data(),n);rx.erase(rx.begin(),rx.begin()+n);*count=uint32_t(n);return 0;}
API FT_Close(void* handle){owned(handle);if(mode("close-hang"))hang();opened=false;return mode("close-error")?4:0;}
