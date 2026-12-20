// Original synthetic libusb ABI fixture. No vendor headers,library,USB or driver.
#include <cstdint>
#include <cstring>
#include <string>
#include <vector>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <chrono>
#ifdef _WIN32
#include <windows.h>
#define API extern "C" __declspec(dllexport)
#define CALL __stdcall
static HMODULE module;
BOOL WINAPI DllMain(HMODULE m,DWORD why,LPVOID){if(why==DLL_PROCESS_ATTACH)module=m;return TRUE;}
static std::string path(){char b[4096];GetModuleFileNameA(module,b,sizeof(b));return b;}
#else
#include <dlfcn.h>
#define API extern "C" __attribute__((visibility("default")))
#define CALL
static std::string path(){Dl_info d{};dladdr((void*)&path,&d);return d.dli_fname;}
#endif
static bool mode(const char* s){return path().find(std::string("/")+s+".")!=std::string::npos||path().find(std::string("\\")+s+".")!=std::string::npos;}
static void log(const char* op){FILE* f=fopen((path()+".log").c_str(),"ab");if(f){fprintf(f,"%s\n",op);fclose(f);}}
static void hang(){std::this_thread::sleep_for(std::chrono::seconds(30));}
static void* context=(void*)0x1111;static void* device=(void*)0x2222;static void* handle=(void*)0x3333;static void* root=(void*)0x4444;
static void* list[3]={device,nullptr,nullptr};static bool opened=false,claimed=false;static int writes=0,stage=0,reads=0,controls=0;static bool listCreated=false,listFreed=false,released=false,closing=false,quiet=false;
#pragma pack(push,1)
struct Desc{uint8_t length=18,type=1;uint16_t usb=0x200;uint8_t cls=0,sub=0,proto=0,packet=8;uint16_t vid=0x403,pid=0xcb48,version=0x600;uint8_t manufacturer=1,product=2,serial=3,configs=1;};
#pragma pack(pop)
struct Version{uint16_t major=1,minor=0,micro=29,nano=0;const char* rc="";const char* describe="fixture";};
static Version version;
static std::vector<uint8_t> pending;
static std::vector<uint8_t> frame(int count){std::vector<uint8_t> f(16,'A');f[0]='<';f[15]='>';int16_t values[3]={-32768,(int16_t)count,32767};for(int axis=0;axis<3;axis++){uint16_t n=(uint16_t)values[axis];for(int j=0;j<4;j++)f[1+axis*4+j]='A'+((n>>(j*4))&15);}f[13]=0xc0;f[14]=0;return f;}
API const Version* CALL libusb_get_version(){log("version");if(mode("old-version"))version.micro=26;return &version;}
API int CALL libusb_init_context(void** p,void* options,int count){log("init");if(options||count)return -99;if(mode("init-hang")){fputs("NATIVE_INIT_ENTERED\n",stderr);fflush(stderr);hang();}if(mode("init-error"))return -11;*p=context;return 0;}
API void CALL libusb_exit(void* p){log("exit");if(p!=context||opened||(listCreated&&!listFreed))std::abort();if(mode("exit-hang"))hang();}
API intptr_t CALL libusb_get_device_list(void* p,void*** out){log("list");if(p!=context)return -99;if(mode("list-error"))return -11;listCreated=true;*out=list;if(mode("many"))return 129;if(mode("duplicate")){list[1]=device;return 2;}if(mode("mixed-devices")){list[0]=root;list[1]=device;return 2;}return 1;}
API void CALL libusb_free_device_list(void** p,int unref){log("free-list");if(p!=list||unref!=1)std::abort();listFreed=true;}
API int CALL libusb_get_device_descriptor(void* p,Desc* d){log("descriptor");if(p!=device)return -99;*d=Desc{};if(mode("wrong-id"))d->pid=1;if(mode("descriptor-error"))return -4;if(mode("changed-descriptor")&&writes)d->version=0x700;return 0;}
API uint8_t CALL libusb_get_bus_number(void* p){log("bus");return p==device||p==root?2:0;}
API uint8_t CALL libusb_get_device_address(void* p){log("address");return p==device?7:p==root?1:0;}
API int CALL libusb_get_port_numbers(void* p,uint8_t* out,int n){log("ports");if(p!=device||n!=7)return -99;out[0]=3;out[1]=1;return 2;}
API int CALL libusb_open(void* p,void** out){log("open");if(p!=device)return -99;if(mode("open-error"))return -3;if(mode("unknown-open")){*out=handle;return -3;}if(mode("null-open"))return 0;*out=handle;opened=true;return 0;}
API void* CALL libusb_get_device(void* h){log("get-device");return h==handle?device:nullptr;}
API void CALL libusb_close(void* h){log("close");if(h!=handle||!opened)std::abort();if(mode("close-hang"))hang();opened=false;closing=true;}
API int CALL libusb_get_configuration(void* h,int* value){log("configuration");if(h!=handle)return -99;*value=mode("changed-configuration")&&writes?2:1;return 0;}
API int CALL libusb_kernel_driver_active(void* h,int iface){log("kernel");if(h!=handle||iface)return -99;return mode("kernel-active")?1:mode("kernel-unsupported")?-12:0;}
API int CALL libusb_claim_interface(void* h,int iface){log("claim");if(h!=handle||iface)return -99;if(mode("claim-error"))return -6;claimed=true;return 0;}
API int CALL libusb_release_interface(void* h,int iface){log("release");if(h!=handle||iface||!claimed)return -99;released=true;return mode("release-error")?-4:0;}
API int CALL libusb_control_transfer(void* h,uint8_t type,uint8_t request,uint16_t value,uint16_t index,void* output,uint16_t length,unsigned timeout){
 log("control");if(h!=handle||timeout!=100)return -99;std::vector<uint8_t> b;
 if(type==0x80&&request==6){
  if(value==0x300&&index==0)b={4,3,9,4};
  else if(value==0x303&&index==0x409)b={8,3,'N',0,'I',0,'F',0};
  else if(value==0x200&&index==0){b={9,2,32,0,1,1,0,0x80,50,9,4,0,0,2,0xff,0xff,0xff,0,7,5,0x81,2,64,0,0,7,5,2,2,64,0,0};if(mode("bad-endpoint"))b[22]=32;if(mode("bad-config-length"))b[18]=0;}
  else return -9;
  if(mode("wrong-serial")&&value==0x303)b[2]='X';
  if(mode("bad-string")&&value==0x303)b[0]=6;
  int n=(int)b.size()<length?(int)b.size():length;memcpy(output,b.data(),n);return n;
 }
 if(type==0x81&&request==10&&value==0&&index==0&&length==1&&claimed){((uint8_t*)output)[0]=mode("wrong-alt")?1:0;return 1;}
 if(type!=0x40||index||length||!claimed)return -99;
 const int requests[6]={9,3,4,2,0,0},values[6]={1,2,8,0,1,2};if(controls>=6||request!=requests[controls]||value!=values[controls])return -99;controls++;return mode("control-error")&&controls==2?-9:0;
}
API int CALL libusb_bulk_transfer(void* h,uint8_t endpoint,void* data,int length,int* transferred,unsigned timeout){
 log(endpoint==2?"OUT":"IN");*transferred=0;if(h!=handle||!claimed||controls!=6)return -99;
 if(endpoint==2){if(length!=16||timeout!=50||memcmp(data,"<AAAAAAAAAAAAAA>",16))return -99;writes++;stage=0;if(mode("write-error")||(mode("close-write-error")&&writes>=2))return -4;*transferred=mode("partial-write")?15:16;pending=frame(writes);if(mode("malformed"))pending[1]=0;if(mode("multiple")){auto f=frame(writes+1000);pending.insert(pending.end(),f.begin(),f.end());}return 0;}
 if(endpoint!=0x81||length!=64||timeout<1||timeout>10)return -99;reads++;
 if(mode("read-hang")&&writes==2)hang();
 if(mode("stale")&&writes==1&&pending.empty()&&quiet){pending=frame(999);quiet=false;}
 if(mode("status-only")&&writes&&stage++==0){((uint8_t*)data)[0]=0x12;((uint8_t*)data)[1]=0x34;*transferred=2;return 0;}
 if(mode("overflow")&&writes){memset(data,65,64);*transferred=64;return 0;}
 if(!pending.empty()&&!mode("no-reply")&&!(mode("read-no-reply")&&writes>1)){
  if(mode("read-slow")&&writes>=2)std::this_thread::sleep_for(std::chrono::milliseconds(150));
  int n=(int)pending.size();if(n>62)n=62;if(mode("fragment")&&n>3)n=3;if(mode("partial-error")&&n>4)n=4;
  ((uint8_t*)data)[0]=0x12;((uint8_t*)data)[1]=0x34;memcpy((uint8_t*)data+2,pending.data(),n);pending.erase(pending.begin(),pending.begin()+n);*transferred=n+2;
  if(mode("one-byte"))*transferred=1;
  if(mode("partial-error"))return -4;
  return mode("timeout-data")?-7:0;
 }
 quiet=true;return -7;
}
