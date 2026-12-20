// Original synthetic SDK ABI fixture. No vendor header/library or hardware.
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <cstdint>
#include <cstring>
#include <string>
#include <cstdio>
#include <cstdlib>
#include <algorithm>
static HMODULE module;
BOOL WINAPI DllMain(HINSTANCE h,DWORD reason,LPVOID){if(reason==DLL_PROCESS_ATTACH)module=h;return TRUE;}
static std::string path(){char b[4096];GetModuleFileNameA(module,b,sizeof(b));return b;}
static bool mode(const char* name){const auto p=path();return p.substr(p.find_last_of("\\/")+1)==std::string(name)+".dll";}
static void log(const char* name){auto p=path()+".log";FILE* f=nullptr;fopen_s(&f,p.c_str(),"ab");if(f){fprintf(f,"%s\n",name);fclose(f);}}
static void hang(){Sleep(30000);}
static void* ctx=(void*)0x1000;static void* infoA=(void*)0x2000;static void* infoB=(void*)0x3000;static void* device=(void*)0x4000;
static void* list[]={infoA,infoB};static bool opened=false,mocked=false,listMade=false,listFreed=false;static size_t count=2,maximum=8192,cursor=0;static int historyCalls=0;static void* selected;
static std::string mockModel,mockSerial,mockIdentifier;
static void own(void* h){if(!opened||h!=device)std::_Exit(91);}
struct Version{const char* version="4.1.1";const char* longVersion="4.1.1-Windows-Win64";const char* date="2023-09-19";const char* platform="Windows-Win64";const char* variant="Public";uint32_t major=4,minor=1,patch=1;};
static Version version;
#pragma pack(push,1)
struct Point{float x,y,z,dx,dy,dz,intensity;double time;};
#pragma pack(pop)
static_assert(sizeof(Point)==36&&sizeof(Version)==56);
static Point point(size_t i){Point p{float(cursor+i+1),-0.0f,0,0,1,0,.5f,100.25+(double)(cursor+i)};uint32_t nan=0x7fc12345;memcpy(&p.z,&nan,4);return p;}
#define API extern "C" __declspec(dllexport)
API const Version* ulh_get_version_info(){log("version");if(mode("null-version"))return nullptr;if(mode("wrong-version"))version.minor=2;return &version;}
API int32_t ulh_init(void** out){log("init");if(mode("init-hang")){fputs("NATIVE_INIT_ENTERED\n",stderr);fflush(stderr);hang();}if(mode("init-error"))return -0xc0de;if(mode("unknown-init")){*out=ctx;return -0xc0de;}*out=ctx;return 0;}
API int32_t ulh_exit(void* p){log("exit");if(p!=ctx||opened||(listMade&&!listFreed))std::_Exit(92);if(mode("exit-hang"))hang();return mode("exit-error")?-0xc0de:0;}
API int32_t ulh_device_info_make_list(void* p,void*** out,size_t* n){log("list");if(p!=ctx)std::_Exit(93);if(mode("list-error"))return -0xc0de;if(mode("unknown-list")){*out=list;return -0xc0de;}if(mode("no-device")){*out=nullptr;*n=0;return 0;}*out=list;count=mode("many")?129:2;*n=count;listMade=true;return 0;}
API int32_t ulh_device_info_free_list(void** p,size_t n,uint8_t unref){log("free-list");if(p!=list||n!=count||unref!=1)std::_Exit(94);if(mode("free-error"))return -0xc0de;listFreed=true;return 0;}
API int32_t ulh_device_open(void* p,void** out){log("open");if(p!=infoA&&p!=infoB)std::_Exit(95);if(mode("open-error"))return -0x2004;if(mode("unknown-open")){*out=(void*)0xdead;return -0x2004;}if(mode("null-open"))return 0;selected=p;opened=true;*out=device;return 0;}
API int32_t ulh_device_mock_create(void* p,const char* model,const char* serial,void** out){log("mock-create");if(p!=ctx||!model||!serial)std::_Exit(96);if(mode("mock-error"))return -0x1001;mocked=true;mockModel=model;mockSerial=serial;mockIdentifier="SDK-MOCK:"+mockSerial;opened=true;*out=device;return 0;}
API void* ulh_device_get_info(void* p){log("info");own(p);return mode("null-info")?nullptr:infoB;}
API int32_t ulh_device_close(void* p){log("close");own(p);if(mode("close-hang"))hang();if(mode("close-error"))return -0x2003;opened=false;return 0;}
API int32_t ulh_device_info_is_mock(void* p,uint8_t* b){log("info-mock");if(p!=infoB)std::_Exit(97);*b=mocked;return 0;}
API int32_t ulh_device_is_mock(void* p,uint8_t* b){log("is-mock");own(p);*b=mode("wrong-mock")?!mocked:mocked;return 0;}
API uint32_t ulh_device_info_get_connection_type(void* p){log("connection");if(p!=infoB)std::_Exit(98);return mocked?0:0x10;}
API uint8_t ulh_device_is_connected(void* p){log("connected");own(p);return mode("disconnected")?0:mode("bad-bool")?2:1;}
API const char* ulh_device_get_identifier(void* p){log("identifier");own(p);if(mode("null-string"))return nullptr;if(mode("long-string")){static std::string s(5000,'L');return s.c_str();}if(mode("changed-identity")&&historyCalls)return "CHANGED";return mocked?mockIdentifier.c_str():selected==infoA?"OTHER":"ULH:DEVICE:1";}
API const char* ulh_device_get_model_name(void* p){log("model");own(p);return mocked?mockModel.c_str():"HDK-REC192";}
API const char* ulh_device_get_serial_number(void* p){log("serial");own(p);static const char opaque[]={'H',(char)255,'1',0};return mode("opaque")?opaque:mocked?mockSerial.c_str():"HAPTIC1";}
API int32_t ulh_device_get_firmware_versions(void* p,void* out){log("firmware");own(p);auto* b=(uint8_t*)out;memset(b,0xcc,72);for(uint32_t i=0;i<6;i++){uint32_t hash=0xf0000000+i;memcpy(b+i*12,&hash,4);b[i*12+4]=(uint8_t)i;b[i*12+5]=255-i;b[i*12+6]=2*i;b[i*12+7]=i%2;b[i*12+8]=i!=3;}if(mode("firmware-error"))return -0x2003;if(mode("firmware-bad-bool"))b[7]=2;return 0;}
API int32_t ulh_device_get_control_point_update_frequency(void* p,uint32_t* out){log("frequency");own(p);*out=mode("zero-frequency")?0:40000;return 0;}
API int32_t ulh_device_get_control_point_history_max_size(void* p,size_t* out){log("maximum");own(p);*out=mode("huge-maximum")?(size_t)0xffffffffffffffffULL:maximum;return 0;}
API int32_t ulh_device_set_control_point_history_max_size(void* p,size_t n){log("set-maximum");own(p);if(n>4096)std::_Exit(99);maximum=n;return 0;}
API int32_t ulh_device_clear_control_point_history(void* p){log("clear");own(p);cursor=0;return 0;}
static int32_t history(void* p,void* out,size_t* n,bool consume){own(p);historyCalls++;if(mode("read-hang"))hang();if(mode("crash"))std::_Exit(23);size_t capacity=*n;if(capacity>4096)std::_Exit(100);size_t written=mode("empty")?0:mode("full-capacity")?capacity:std::min((size_t)2,capacity);auto* b=(uint8_t*)out;for(size_t i=0;i<written;i++){auto cp=point(i);memcpy(b+i*36,&cp,36);}*n=mode("overflow-count")?capacity+1:written;if(consume)cursor+=written;if(mode("read-error"))return -0x4321;return 0;}
API int32_t ulh_device_get_control_point_history(void* p,void* out,size_t* n){log("peek");return history(p,out,n,false);}
API int32_t ulh_device_consume_control_point_history(void* p,void* out,size_t* n){log("consume");return history(p,out,n,true);}
API int32_t ulh_device_get_recent_control_point(void* p,void* out){log("recent");own(p);auto cp=point(0);memcpy(out,&cp,36);return mode("recent-error")?-0x2003:0;}
API int32_t ulh_device_hape_get_version(void* p,uint8_t* out){log("hape-version");own(p);*out=mode("no-hape")?0:3;return 0;}
API int32_t ulh_device_hape_is_supported(void* p,uint8_t* out){log("supported");own(p);*out=mode("no-hape")?0:1;return 0;}
API int32_t ulh_device_hape_is_emitting(void* p,uint8_t* out){log("emitting");own(p);if(mode("emission-query-error"))return -0x2003;*out=mode("emitting")||(mode("starts-emitting")&&historyCalls)?1:0;return 0;}
