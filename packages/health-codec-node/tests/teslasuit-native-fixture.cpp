// Original synthetic test peer from public functional declarations. Not a Teslasuit SDK/header/device emulator.
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <thread>
#include <atomic>
#include <chrono>
#include <mutex>
#define EXPORT extern "C" __declspec(dllexport)
typedef int TsStatusCode;
typedef struct TsDeviceHandle TsDeviceHandle;
typedef unsigned int TsAssetType;
typedef struct TsAsset TsAsset;
typedef void* TsMapping2dBoneContent;
typedef unsigned char TsMapping2dVersion;
typedef unsigned char TsLayout2dType;
typedef unsigned char TsLayout2dElementType;
typedef unsigned char TsBone2dSide;
typedef void* TsMapping2dBone;
typedef void const* TsMapping2d;
typedef void* TsLayout2d;
typedef void const* TsMocapSkeleton;
typedef void const* TsMocapSensorSkeleton;
typedef const void* const TsForceFeedbackPositionContainer;
typedef unsigned int TsHapticParamType;
typedef unsigned long long TsHapticParamValue;
typedef void const* TsEmgData;
typedef void const* TsHrvData;
typedef void const* TsPpgData;
typedef void const* TsRawPpgData;
typedef void const* TsBiaData;
typedef void const* TsCurrentFeedbackData;
typedef int TsBoneIndex;
typedef int TsBiomechanicalIndex;
typedef int TsProductType;
typedef int TsDeviceSide;
typedef int TsDeviceEvent;
typedef int TsDeviceEventPolicy;
typedef int TsForceFeedbackLockDirection;
typedef struct TsVersion {
uint32_t major;
uint32_t minor;
uint32_t patch;
uint32_t build;
} TsVersion;
typedef struct TsDevice {
uint8_t uuid[16];
} TsDevice;
typedef struct TsVec2f {
float x;
float y;
} TsVec2f;
typedef struct TsVec3f {
float x;
float y;
float z;
} TsVec3f;
typedef struct TsQuat {
float w;
float x;
float y;
float z;
} TsQuat;
typedef struct TsMocapBone {
TsVec3f position;
TsQuat rotation;
} TsMocapBone;
typedef struct TsMocapSensor {
TsQuat quat9x;
TsQuat quat6x;
TsVec3f accel;
TsVec3f gyro;
TsVec3f magn;
TsVec3f linear_accel;
uint64_t timestamp;
} TsMocapSensor;
typedef struct TsForceFeedbackConfig {
TsBoneIndex bone;
float angle;
uint8_t hardness_percent;
TsForceFeedbackLockDirection lock_direction;
} TsForceFeedbackConfig;
typedef struct TsHapticParam {
TsHapticParamType type;
TsHapticParamValue value;
} TsHapticParam;
typedef struct TsHapticParamMultiplier {
TsHapticParamType type;
float value;
} TsHapticParamMultiplier;
typedef struct TsEmgOptions {
uint32_t lower_bandwidth;
uint32_t upper_bandwidth;
uint32_t sampling_frequency;
uint8_t sample_size;
} TsEmgOptions;
typedef struct TsBiaConfig {
uint32_t* channels;
uint32_t number_of_channels;
uint32_t start_frequency;
uint32_t frequency_step;
uint32_t number_of_steps;
} TsBiaConfig;
typedef struct TsComplex {
int real_value;
int im_value;
} TsComplex;
typedef struct TsHrv {
float mean_rr;
float sdnn;
float sdsd;
float rmssd;
float sd1;
float sd2;
float lf_hf;
} TsHrv;
typedef void(* TsDeviceEventCallback) (const TsDevice *dev, TsDeviceEvent event, void *user_data);
typedef void(* TsMocapSkeletonCallback) (TsDeviceHandle *dev, TsMocapSkeleton skeleton, void *user_data);
typedef void(* TsMocapSensorSkeletonCallback) (TsDeviceHandle *dev, TsMocapSensorSkeleton skeleton, void *user_data);
typedef void(* TsForceFeedbackPositionUpdatedCallback) (TsDeviceHandle *dev, TsForceFeedbackPositionContainer container, void *user_data);
typedef void(* TsEmgUpdatedCallback) (TsDeviceHandle *dev, const TsEmgData emg_data, void *user_data);
typedef void(* TsHrvUpdatedCallback) (TsDeviceHandle *dev, const TsHrvData hrv_data, void *user_data);
typedef void(* TsPpgUpdatedCallback) (TsDeviceHandle *dev, const TsPpgData ppg_data, void *user_data);
typedef void(* TsRawPpgUpdatedCallback) (TsDeviceHandle *dev, const TsRawPpgData raw_ppg_data, void *user_data);
typedef void(* TsBiaUpdatedCallback) (TsDeviceHandle *dev, const TsBiaData bia_data, void *user_data);
typedef void(* TsCurrentFeedbackUpdatedCallback) (TsDeviceHandle *dev, const TsCurrentFeedbackData feedback_data, void *user_data);

using FixtureCallback=void(*)(TsDeviceHandle*,const void*,void*);
static std::atomic<FixtureCallback> fixture_callbacks[9]{};
static TsDeviceHandle* fixture_devices[9]={};
static void* fixture_users[9]={};
static std::atomic<int> fixture_test_mode{0},fixture_pending{0};
static std::atomic<uint32_t> fixture_starts[7]{},fixture_stops[7]{};
static std::atomic<bool> fixture_active[7]{};
struct FixtureFrame{uint64_t live;};
static bool fixture_reentered=false;
static TsStatusCode fixture_status(const void* p){return p&&static_cast<const FixtureFrame*>(p)->live==0xfeedface?0:static_cast<TsStatusCode>(0x80000001u);}
EXPORT void fixture_mode(int mode){fixture_test_mode=mode;}
EXPORT uint32_t fixture_start_count(uint32_t i){return i<7?fixture_starts[i].load():0;}
EXPORT uint32_t fixture_stop_count(uint32_t i){return i<7?fixture_stops[i].load():0;}
EXPORT bool fixture_is_active(uint32_t i){return i<7&&fixture_active[i].load();}
EXPORT int fixture_pending_count(){return fixture_pending.load();}
EXPORT void fixture_emit(uint32_t i){if(i>=9)return;auto callback=fixture_callbacks[i].load();if(!callback)return;FixtureFrame frame{0xfeedface};callback(fixture_test_mode==5?nullptr:fixture_devices[i],&frame,fixture_users[i]);frame.live=0;}
EXPORT void fixture_emit_async(uint32_t i){fixture_pending++;std::thread([i]{fixture_emit(i);fixture_pending--;}).detach();}


static std::atomic<int> fixture_inits{0},fixture_uninits{0},fixture_opens{0},fixture_closes{0},fixture_enumerations{0};
static std::atomic<bool> fixture_initialized{false};
static TsDevice fixture_target{},fixture_opened{},fixture_other{};
static std::atomic<TsDeviceEventCallback> fixture_event_callback{nullptr};
static void* fixture_event_user=nullptr;
static char fixture_path[4097]={};
static void fixture_ids(){static std::once_flag once;std::call_once(once,[]{for(int i=0;i<16;i++){fixture_target.uuid[i]=static_cast<uint8_t>(i);fixture_other.uuid[i]=255;}});}
EXPORT int fixture_owner_count(uint32_t i){switch(i){case 0:return fixture_inits;case 1:return fixture_uninits;case 2:return fixture_opens;case 3:return fixture_closes;case 4:return fixture_enumerations;default:return 0;}}
EXPORT bool fixture_sdk_initialized(){return fixture_initialized;}
EXPORT uint8_t fixture_path_byte(uint32_t i){return i<4097?static_cast<uint8_t>(fixture_path[i]):0;}
EXPORT void fixture_emit_event(int event,bool selected){auto callback=fixture_event_callback.load();if(!callback)return;fixture_ids();callback(fixture_test_mode==44?nullptr:selected?&fixture_target:&fixture_other,event,fixture_event_user);}
EXPORT void fixture_event_async(int event,bool selected){fixture_pending++;std::thread([event,selected]{fixture_emit_event(event,selected);fixture_pending--;}).detach();}


static std::atomic<int> fixture_output_fault{0};
static std::atomic<uint32_t> fixture_output_forbidden{0};
EXPORT uint32_t fixture_output_forbidden_count(){return fixture_output_forbidden.load();}
static std::atomic<uint32_t> fixture_output_counts[7]{};
static std::atomic<bool> fixture_output_created{false},fixture_output_playing{false},fixture_output_force{false};
static std::atomic<uint64_t> fixture_output_values[12]{};
static std::atomic<uint32_t> fixture_trace_size{0},fixture_trace[128]{};
static std::atomic<float> fixture_force_angle{0};
static void output_trace(uint32_t value){uint32_t i=fixture_trace_size.fetch_add(1);if(i<128)fixture_trace[i]=value;}
EXPORT void fixture_output_mode(int mode){fixture_output_fault=mode;}
EXPORT uint32_t fixture_output_count(uint32_t i){return i<7?fixture_output_counts[i].load():0;}
EXPORT uint64_t fixture_output_value(uint32_t i){return i<12?fixture_output_values[i].load():0;}
EXPORT float fixture_output_angle(){return fixture_force_angle;}
EXPORT bool fixture_output_active(bool force){return force?fixture_output_force.load():fixture_output_playing.load();}
EXPORT uint32_t fixture_output_trace(uint32_t i){return i<128?fixture_trace[i].load():0;}


static std::thread fixture_auto_thread;
static void fixture_start_auto(){
#ifdef FIXTURE_AUTO_STREAM
 if(fixture_auto_thread.joinable())return;
 fixture_auto_thread=std::thread([]{
  uint32_t loops=0;bool attached=false;
  while(fixture_initialized){
   if(fixture_event_callback.load()&&!attached){fixture_emit_event(1,true);attached=true;}
   const int groups[9]={0,0,1,1,2,3,4,5,6};
   for(uint32_t i=0;i<9&&fixture_initialized;i++)if((i==6||i==7||fixture_active[groups[i]].load())&&fixture_callbacks[i].load())fixture_emit(i);
   loops++;
#ifdef FIXTURE_AUTO_TERMINAL
   if(loops==10)fixture_emit_event(2,true);
#endif
   std::this_thread::sleep_for(std::chrono::milliseconds(50));
  }
 });
#endif
}
static void fixture_stop_auto(){fixture_initialized=false;if(fixture_auto_thread.joinable())fixture_auto_thread.join();}

static std::atomic<uint32_t> calls{0};
EXPORT uint32_t fixture_calls(){return calls;}
EXPORT size_t fixture_size(uint32_t index){switch(index){case 0:return sizeof(TsVersion);case 1:return sizeof(TsDevice);case 2:return sizeof(TsVec2f);case 3:return sizeof(TsVec3f);case 4:return sizeof(TsQuat);case 5:return sizeof(TsMocapBone);case 6:return sizeof(TsMocapSensor);case 7:return sizeof(TsForceFeedbackConfig);case 8:return sizeof(TsHapticParam);case 9:return sizeof(TsHapticParamMultiplier);case 10:return sizeof(TsEmgOptions);case 11:return sizeof(TsBiaConfig);case 12:return sizeof(TsComplex);case 13:return sizeof(TsHrv);default:return 0;}}
EXPORT size_t fixture_offset(uint32_t record,uint32_t field){switch(record){case 0:switch(field){case 0:return offsetof(TsVersion,major);case 1:return offsetof(TsVersion,minor);case 2:return offsetof(TsVersion,patch);case 3:return offsetof(TsVersion,build);default:return 0;}case 1:switch(field){case 0:return offsetof(TsDevice,uuid);default:return 0;}case 2:switch(field){case 0:return offsetof(TsVec2f,x);case 1:return offsetof(TsVec2f,y);default:return 0;}case 3:switch(field){case 0:return offsetof(TsVec3f,x);case 1:return offsetof(TsVec3f,y);case 2:return offsetof(TsVec3f,z);default:return 0;}case 4:switch(field){case 0:return offsetof(TsQuat,w);case 1:return offsetof(TsQuat,x);case 2:return offsetof(TsQuat,y);case 3:return offsetof(TsQuat,z);default:return 0;}case 5:switch(field){case 0:return offsetof(TsMocapBone,position);case 1:return offsetof(TsMocapBone,rotation);default:return 0;}case 6:switch(field){case 0:return offsetof(TsMocapSensor,quat9x);case 1:return offsetof(TsMocapSensor,quat6x);case 2:return offsetof(TsMocapSensor,accel);case 3:return offsetof(TsMocapSensor,gyro);case 4:return offsetof(TsMocapSensor,magn);case 5:return offsetof(TsMocapSensor,linear_accel);case 6:return offsetof(TsMocapSensor,timestamp);default:return 0;}case 7:switch(field){case 0:return offsetof(TsForceFeedbackConfig,bone);case 1:return offsetof(TsForceFeedbackConfig,angle);case 2:return offsetof(TsForceFeedbackConfig,hardness_percent);case 3:return offsetof(TsForceFeedbackConfig,lock_direction);default:return 0;}case 8:switch(field){case 0:return offsetof(TsHapticParam,type);case 1:return offsetof(TsHapticParam,value);default:return 0;}case 9:switch(field){case 0:return offsetof(TsHapticParamMultiplier,type);case 1:return offsetof(TsHapticParamMultiplier,value);default:return 0;}case 10:switch(field){case 0:return offsetof(TsEmgOptions,lower_bandwidth);case 1:return offsetof(TsEmgOptions,upper_bandwidth);case 2:return offsetof(TsEmgOptions,sampling_frequency);case 3:return offsetof(TsEmgOptions,sample_size);default:return 0;}case 11:switch(field){case 0:return offsetof(TsBiaConfig,channels);case 1:return offsetof(TsBiaConfig,number_of_channels);case 2:return offsetof(TsBiaConfig,start_frequency);case 3:return offsetof(TsBiaConfig,frequency_step);case 4:return offsetof(TsBiaConfig,number_of_steps);default:return 0;}case 12:switch(field){case 0:return offsetof(TsComplex,real_value);case 1:return offsetof(TsComplex,im_value);default:return 0;}case 13:switch(field){case 0:return offsetof(TsHrv,mean_rr);case 1:return offsetof(TsHrv,sdnn);case 2:return offsetof(TsHrv,sdsd);case 3:return offsetof(TsHrv,rmssd);case 4:return offsetof(TsHrv,sd1);case 5:return offsetof(TsHrv,sd2);case 6:return offsetof(TsHrv,lf_hf);default:return 0;}default:return 0;}}
EXPORT TsAsset* ts_asset_load_from_path(const char* asset_path){calls++;return nullptr;}
EXPORT TsAsset* ts_asset_load_from_binary_data(const uint8_t* asset_binary_data,uint64_t size){calls++;return nullptr;}
EXPORT TsStatusCode ts_asset_get_type(TsAsset* asset,TsAssetType* asset_type){calls++;return {};}
EXPORT void ts_asset_unload(TsAsset* asset){calls++;return;}
EXPORT TsStatusCode ts_emg_set_update_callback(TsDeviceHandle* dev,TsEmgUpdatedCallback ts_callback,void* user_data){calls++;fixture_devices[5]=dev;fixture_users[5]=user_data;fixture_callbacks[5]=reinterpret_cast<FixtureCallback>(ts_callback);return fixture_test_mode==10&&5==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_emg_set_options(TsDeviceHandle* dev,TsEmgOptions emg_options){calls++;return static_cast<int>(emg_options.lower_bandwidth+emg_options.upper_bandwidth+emg_options.sampling_frequency+emg_options.sample_size);}
EXPORT TsStatusCode ts_emg_start_streaming(TsDeviceHandle* dev){calls++;fixture_starts[3]++;if(fixture_test_mode==13)std::this_thread::sleep_for(std::chrono::milliseconds(80));fixture_active[3]=true;if(fixture_test_mode==12&&3==1){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}return fixture_test_mode==8&&3==1?static_cast<int>(0x80000003u):0;}
EXPORT TsStatusCode ts_emg_stop_streaming(TsDeviceHandle* dev){calls++;fixture_stops[3]++;fixture_active[3]=false;return fixture_test_mode==9&&3==1?static_cast<int>(0x80000004u):0;}
EXPORT TsStatusCode ts_emg_get_options(const TsEmgData emg_data,TsEmgOptions* sensor_options){calls++;if(fixture_status(emg_data)!=0)return fixture_status(emg_data);*sensor_options=TsEmgOptions{1,40,512,4};return 0;}
EXPORT TsStatusCode ts_emg_get_number_of_nodes(const TsEmgData emg_data,uint8_t* number_of_nodes){calls++;if(fixture_status(emg_data)!=0)return fixture_status(emg_data);if(fixture_test_mode==7)return static_cast<int>(0x80000005u);*number_of_nodes=fixture_test_mode==1?0:fixture_test_mode==11?2:1;return 0;}
EXPORT TsStatusCode ts_emg_get_node_indexes(const TsEmgData emg_data,uint8_t* node_indexes,uint8_t number_of_nodes){calls++;if(fixture_status(emg_data)!=0)return fixture_status(emg_data);if(fixture_test_mode==14)return static_cast<int>(0x80000006u);for(uint8_t i=0;i<number_of_nodes;i++)node_indexes[i]=7;return 0;}
EXPORT TsStatusCode ts_emg_get_number_of_channels(const TsEmgData emg_data,uint8_t node_index,uint64_t* number_of_channels){calls++;if(fixture_status(emg_data)!=0)return fixture_status(emg_data);*number_of_channels=1;return 0;}
EXPORT TsStatusCode ts_emg_get_channel_data_size(const TsEmgData emg_data,uint8_t node_index,uint64_t* size){calls++;if(fixture_status(emg_data)!=0)return fixture_status(emg_data);*size=fixture_test_mode==17?0:2;return 0;}
EXPORT TsStatusCode ts_emg_get_channel_data(const TsEmgData emg_data,uint8_t node_index,uint32_t channel_index,int64_t* channel_data,uint64_t channel_data_size){calls++;if(channel_data&&channel_data_size>=2){channel_data[0]=INT64_MIN;channel_data[1]=INT64_MAX;}return 0;}
EXPORT TsStatusCode ts_emg_get_number_of_node_timestamps(const TsEmgData emg_data,uint8_t node_index,uint64_t* number_of_timestamps){calls++;if(fixture_status(emg_data)!=0)return fixture_status(emg_data);*number_of_timestamps=1;return 0;}
EXPORT TsStatusCode ts_emg_get_node_timestamps(const TsEmgData emg_data,uint8_t node_index,uint64_t* timestamps,uint64_t number_of_timestamps){calls++;if(fixture_status(emg_data)!=0)return fixture_status(emg_data);for(uint64_t i=0;i<number_of_timestamps;i++)timestamps[i]=UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_ppg_set_update_callback(TsDeviceHandle* dev,TsPpgUpdatedCallback ts_callback,void* user_data){calls++;fixture_devices[2]=dev;fixture_users[2]=user_data;fixture_callbacks[2]=reinterpret_cast<FixtureCallback>(ts_callback);if(fixture_test_mode==19){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}return fixture_test_mode==10&&2==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_hrv_set_update_callback(TsDeviceHandle* dev,TsHrvUpdatedCallback ts_callback,void* user_data){calls++;fixture_devices[3]=dev;fixture_users[3]=user_data;fixture_callbacks[3]=reinterpret_cast<FixtureCallback>(ts_callback);return fixture_test_mode==10&&3==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_ppg_start_streaming(TsDeviceHandle* dev){calls++;fixture_starts[1]++;if(fixture_test_mode==13)std::this_thread::sleep_for(std::chrono::milliseconds(80));fixture_active[1]=true;if(fixture_test_mode==12&&1==1){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}return fixture_test_mode==8&&1==1?static_cast<int>(0x80000003u):0;}
EXPORT TsStatusCode ts_ppg_stop_streaming(TsDeviceHandle* dev){
#ifdef FIXTURE_BAD_STOP
 fixture_test_mode=9;
#endif
calls++;fixture_stops[1]++;if(fixture_test_mode==18){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}fixture_active[1]=false;return fixture_test_mode==9&&1==1?static_cast<int>(0x80000004u):0;}
EXPORT TsStatusCode ts_ppg_get_number_of_nodes(const TsPpgData ppg_data,uint8_t* number_of_nodes){calls++;if(fixture_status(ppg_data)!=0)return fixture_status(ppg_data);if(fixture_test_mode==7)return static_cast<int>(0x80000005u);*number_of_nodes=fixture_test_mode==1?0:fixture_test_mode==11?2:1;return 0;}
EXPORT TsStatusCode ts_ppg_get_node_indexes(const TsPpgData ppg_data,uint8_t* node_indexes,uint8_t number_of_indexes){calls++;if(fixture_status(ppg_data)!=0)return fixture_status(ppg_data);if(fixture_test_mode==14)return static_cast<int>(0x80000006u);for(uint8_t i=0;i<number_of_indexes;i++)node_indexes[i]=7;return 0;}
EXPORT TsStatusCode ts_ppg_get_heart_rate(const TsPpgData ppg_data,uint8_t node_index,uint32_t* heart_rate){calls++;if(fixture_status(ppg_data)!=0)return fixture_status(ppg_data);*heart_rate=0;if(fixture_test_mode==2)return static_cast<int>(0x80000007u);if(fixture_test_mode==3)return 7;return 0;}
EXPORT TsStatusCode ts_ppg_is_heart_rate_valid(const TsPpgData ppg_data,uint8_t node_index,bool* is_valid){calls++;if(fixture_status(ppg_data)!=0)return fixture_status(ppg_data);*is_valid=false;return 0;}
EXPORT TsStatusCode ts_ppg_get_timestamp(const TsPpgData ppg_data,uint8_t node_index,uint64_t* timestamp){calls++;if(timestamp)*timestamp=fixture_test_mode==16?0:UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_hrv_get_data(const TsHrvData hrv_data,TsHrv* hrv){calls++;if(hrv){*hrv={};hrv->mean_rr=12.5f;hrv->sdnn=-0.0f;}return 0;}
EXPORT TsStatusCode ts_ppg_raw_set_update_callback(TsDeviceHandle* dev,TsRawPpgUpdatedCallback ts_callback,void* user_data){calls++;fixture_devices[4]=dev;fixture_users[4]=user_data;fixture_callbacks[4]=reinterpret_cast<FixtureCallback>(ts_callback);return fixture_test_mode==10&&4==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_ppg_raw_start_streaming(TsDeviceHandle* dev){calls++;fixture_starts[2]++;if(fixture_test_mode==13)std::this_thread::sleep_for(std::chrono::milliseconds(80));fixture_active[2]=true;if(fixture_test_mode==12&&2==1){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}return fixture_test_mode==8&&2==1?static_cast<int>(0x80000003u):0;}
EXPORT TsStatusCode ts_ppg_raw_stop_streaming(TsDeviceHandle* dev){calls++;fixture_stops[2]++;fixture_active[2]=false;return fixture_test_mode==9&&2==1?static_cast<int>(0x80000004u):0;}
EXPORT TsStatusCode ts_ppg_calibrate(TsDeviceHandle* dev){calls++;return {};}
EXPORT TsStatusCode ts_ppg_raw_get_number_of_nodes(const TsRawPpgData raw_ppg_data,uint8_t* number_of_nodes){calls++;if(fixture_status(raw_ppg_data)!=0)return fixture_status(raw_ppg_data);if(fixture_test_mode==7)return static_cast<int>(0x80000005u);*number_of_nodes=fixture_test_mode==1?0:fixture_test_mode==11?2:1;return 0;}
EXPORT TsStatusCode ts_ppg_raw_get_node_indexes(const TsRawPpgData raw_ppg_data,uint8_t* node_indexes,uint8_t number_of_indexes){calls++;if(fixture_status(raw_ppg_data)!=0)return fixture_status(raw_ppg_data);if(fixture_test_mode==14)return static_cast<int>(0x80000006u);for(uint8_t i=0;i<number_of_indexes;i++)node_indexes[i]=7;return 0;}
EXPORT TsStatusCode ts_ppg_raw_get_data_size(const TsRawPpgData raw_ppg_data,uint8_t node_index,uint64_t* size){calls++;if(fixture_status(raw_ppg_data)!=0)return fixture_status(raw_ppg_data);*size=fixture_test_mode==4?UINT64_MAX:fixture_test_mode==17?0:2;return 0;}
EXPORT TsStatusCode ts_ppg_raw_get_infrared_data(const TsRawPpgData raw_ppg_data,uint8_t node_index,uint64_t* infrared_data,uint64_t size){calls++;if(fixture_status(raw_ppg_data)!=0)return fixture_status(raw_ppg_data);for(uint64_t i=0;i<size;i++)infrared_data[i]=i==0?0:UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_ppg_raw_get_red_data(const TsRawPpgData raw_ppg_data,uint8_t node_index,uint64_t* red_data,uint64_t size){calls++;if(fixture_status(raw_ppg_data)!=0)return fixture_status(raw_ppg_data);for(uint64_t i=0;i<size;i++)red_data[i]=i==0?0:UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_ppg_raw_get_blue_data(const TsRawPpgData raw_ppg_data,uint8_t node_index,uint64_t* blue_data,uint64_t size){calls++;if(fixture_status(raw_ppg_data)!=0)return fixture_status(raw_ppg_data);for(uint64_t i=0;i<size;i++)blue_data[i]=i==0?0:UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_ppg_raw_get_green_data(const TsRawPpgData raw_ppg_data,uint8_t node_index,uint64_t* green_data,uint64_t size){calls++;if(fixture_status(raw_ppg_data)!=0)return fixture_status(raw_ppg_data);for(uint64_t i=0;i<size;i++)green_data[i]=i==0?0:UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_ppg_raw_get_timestamp(const TsRawPpgData raw_ppg_data,uint8_t node_index,uint64_t* timestamp){calls++;if(fixture_status(raw_ppg_data)!=0)return fixture_status(raw_ppg_data);*timestamp=UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_bia_set_update_callback(TsDeviceHandle* dev,TsBiaUpdatedCallback ts_callback,void* user_data){calls++;fixture_devices[6]=dev;fixture_users[6]=user_data;fixture_callbacks[6]=reinterpret_cast<FixtureCallback>(ts_callback);return fixture_test_mode==10&&6==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_bia_set_streaming_config(TsDeviceHandle* dev,const TsBiaConfig* config){calls++;return {};}
EXPORT TsStatusCode ts_bia_start_streaming(TsDeviceHandle* dev){calls++;fixture_starts[4]++;if(fixture_test_mode==13)std::this_thread::sleep_for(std::chrono::milliseconds(80));fixture_active[4]=true;if(fixture_test_mode==12&&4==1){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}return fixture_test_mode==8&&4==1?static_cast<int>(0x80000003u):0;}
EXPORT TsStatusCode ts_bia_stop_streaming(TsDeviceHandle* dev){calls++;fixture_stops[4]++;fixture_active[4]=false;return fixture_test_mode==9&&4==1?static_cast<int>(0x80000004u):0;}
EXPORT TsStatusCode ts_bia_get_number_of_channels(const TsBiaData bia_data,uint64_t* number_of_channels){calls++;if(fixture_status(bia_data)!=0)return fixture_status(bia_data);*number_of_channels=1;return 0;}
EXPORT TsStatusCode ts_bia_get_channels_indexes(const TsBiaData bia_data,uint32_t* channel_indexes,uint64_t size){calls++;if(fixture_status(bia_data)!=0)return fixture_status(bia_data);for(uint64_t i=0;i<size;i++)channel_indexes[i]=4;return 0;}
EXPORT TsStatusCode ts_bia_get_channel_number_of_frequencies(const TsBiaData bia_data,uint32_t channel_index,uint64_t* number_of_frequencies){calls++;if(fixture_status(bia_data)!=0)return fixture_status(bia_data);*number_of_frequencies=2;return 0;}
EXPORT TsStatusCode ts_bia_get_channel_frequencies(const TsBiaData bia_data,uint32_t channel_index,uint32_t* frequencies,uint64_t size){calls++;if(fixture_status(bia_data)!=0)return fixture_status(bia_data);for(uint64_t i=0;i<size;i++)frequencies[i]=500;return 0;}
EXPORT TsStatusCode ts_bia_get_channel_frequency_complex_value(const TsBiaData bia_data,uint32_t channel_index,uint32_t frequency_value,TsComplex* complex_value){calls++;if(fixture_status(bia_data)!=0)return fixture_status(bia_data);*complex_value=TsComplex{-2147483647,2147483647};return 0;}
EXPORT TsStatusCode ts_current_feedback_set_update_callback(TsDeviceHandle* dev,TsCurrentFeedbackUpdatedCallback ts_callback,void* user_data){calls++;fixture_devices[7]=dev;fixture_users[7]=user_data;fixture_callbacks[7]=reinterpret_cast<FixtureCallback>(ts_callback);return fixture_test_mode==10&&7==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_current_feedback_start_streaming(TsDeviceHandle* dev){calls++;fixture_starts[5]++;if(fixture_test_mode==13)std::this_thread::sleep_for(std::chrono::milliseconds(80));fixture_active[5]=true;if(fixture_test_mode==12&&5==1){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}return fixture_test_mode==8&&5==1?static_cast<int>(0x80000003u):0;}
EXPORT TsStatusCode ts_current_feedback_stop_streaming(TsDeviceHandle* dev){calls++;fixture_stops[5]++;fixture_active[5]=false;return fixture_test_mode==9&&5==1?static_cast<int>(0x80000004u):0;}
EXPORT TsStatusCode ts_current_feedback_get_number_of_nodes(TsCurrentFeedbackData data,uint64_t* number_of_nodes){calls++;if(fixture_status(data)!=0)return fixture_status(data);*number_of_nodes=1;return 0;}
EXPORT TsStatusCode ts_current_feedback_get_nodes_indexes(TsCurrentFeedbackData data,uint8_t* nodes_indexes,uint64_t number_of_nodes){calls++;if(fixture_status(data)!=0)return fixture_status(data);for(uint64_t i=0;i<number_of_nodes;i++)nodes_indexes[i]=7;return 0;}
EXPORT TsStatusCode ts_current_feedback_get_number_of_node_channels(TsCurrentFeedbackData data,uint8_t node_index,uint64_t* number_of_channels){calls++;if(fixture_status(data)!=0)return fixture_status(data);*number_of_channels=1;return 0;}
EXPORT TsStatusCode ts_current_feedback_get_channels_indexes(TsCurrentFeedbackData data,uint8_t node_index,uint32_t* channels_indexes,uint64_t number_of_channels){calls++;if(fixture_status(data)!=0)return fixture_status(data);for(uint64_t i=0;i<number_of_channels;i++)channels_indexes[i]=4;return 0;}
EXPORT TsStatusCode ts_current_feedback_get_channel_value(TsCurrentFeedbackData data,uint8_t node_index,uint32_t channel_index,uint32_t* channel_value){calls++;if(fixture_status(data)!=0)return fixture_status(data);*channel_value=0;return 0;}
#ifndef FIXTURE_OMIT_VERSION
EXPORT TsVersion ts_get_version(){calls++;return TsVersion{2,5,1,7};}
#endif
EXPORT TsStatusCode ts_initialize(){
#ifdef FIXTURE_SLOW_INIT
 std::this_thread::sleep_for(std::chrono::milliseconds(500));
#endif
calls++;fixture_inits++;if(fixture_test_mode==33)std::this_thread::sleep_for(std::chrono::milliseconds(80));fixture_initialized=true;fixture_start_auto();return fixture_test_mode==21?1:0;}
EXPORT TsStatusCode ts_initialize_with_path(const char* data_directory){calls++;fixture_inits++;strncpy_s(fixture_path,sizeof(fixture_path),data_directory,_TRUNCATE);fixture_initialized=true;fixture_start_auto();return 0;}
EXPORT void ts_uninitialize(){calls++;fixture_uninits++;output_trace(21);fixture_stop_auto();if(fixture_test_mode==40){std::thread t([]{fixture_emit_event(2,true);fixture_emit(2);});t.join();}fixture_initialized=false;return;}
EXPORT const char* ts_get_status_code_message(TsStatusCode status_code){calls++;return nullptr;}
EXPORT TsStatusCode ts_get_device_list(TsDevice* list,uint32_t* list_size){calls++;fixture_enumerations++;fixture_ids();uint32_t capacity=*list_size;uint32_t count=fixture_test_mode==27||(fixture_test_mode==38&&fixture_enumerations>=2)?0:fixture_test_mode==25?2:fixture_test_mode==26?capacity+1:1;for(uint32_t i=0;i<count&&i<capacity;i++)list[i]=fixture_target;*list_size=count;return 0;}
EXPORT TsStatusCode ts_set_device_event_callback(TsDeviceEventPolicy policy,TsDeviceEventCallback callback,void* user_data){calls++;fixture_event_user=user_data;fixture_event_callback=callback;if(fixture_test_mode==35){std::thread t([]{fixture_emit_event(2,true);});t.join();}return fixture_test_mode==36?static_cast<int>(0x80000020u):0;}
EXPORT TsDeviceHandle* ts_device_open(const TsDevice* device){calls++;fixture_opens++;if(device)fixture_opened=*device;if(fixture_test_mode==34)std::this_thread::sleep_for(std::chrono::milliseconds(80));return fixture_test_mode==28?nullptr:reinterpret_cast<TsDeviceHandle*>(static_cast<uintptr_t>(0x123456789abcdef0ULL));}
EXPORT void ts_device_close(TsDeviceHandle* dev){calls++;fixture_closes++;output_trace(20);if(fixture_test_mode==40){std::thread t([]{fixture_emit_event(2,true);fixture_emit(2);});t.join();}return;}
EXPORT const TsDevice* ts_device_get_id(TsDeviceHandle* dev){calls++;if(fixture_test_mode==24){fixture_ids();return &fixture_other;}return fixture_test_mode==48?nullptr:&fixture_opened;}
EXPORT const char* ts_device_get_name(TsDeviceHandle* dev){calls++;return fixture_test_mode<20||fixture_test_mode==30?nullptr:"Synthetic Teslasuit";}
EXPORT const char* ts_device_get_serial(TsDeviceHandle* dev){calls++;static const char bad[]={static_cast<char>(0xff),0};static const char long_name[]="01234567890123456789012345678901234567890123456789";return fixture_test_mode==30?nullptr:fixture_test_mode==31?bad:fixture_test_mode==32?long_name:fixture_test_mode==29?"wrong-serial":"synthetic-serial";}
EXPORT TsProductType ts_device_get_product_type(TsDeviceHandle* dev){calls++;if(fixture_test_mode==22)return 2;return reinterpret_cast<uintptr_t>(dev)==0x123456789abcdef0ULL?1:-1;}
EXPORT TsDeviceSide ts_device_get_device_side(TsDeviceHandle* dev){calls++;if(fixture_test_mode==37){std::thread t([]{fixture_emit_event(2,true);});t.join();}return fixture_test_mode==23?1:0;}
EXPORT TsStatusCode ts_force_feedback_enable(TsDeviceHandle* dev,const TsForceFeedbackConfig* configs,uint64_t size){calls++;fixture_output_counts[5]++;output_trace(5);fixture_output_force=true;fixture_output_values[5]=static_cast<uint32_t>(configs[0].bone);fixture_output_values[6]=configs[0].hardness_percent;fixture_force_angle=configs[0].angle;if(fixture_output_fault==13)std::this_thread::sleep_for(std::chrono::milliseconds(80));if(fixture_output_fault==16){std::thread t([]{fixture_emit(2);});t.join();}return fixture_output_fault==14?static_cast<int>(0x80000034u):0;}
EXPORT TsStatusCode ts_force_feedback_disable(TsDeviceHandle* dev,const TsBoneIndex* bones,uint64_t size){calls++;fixture_output_counts[6]++;output_trace(6);fixture_output_values[10]=static_cast<uint32_t>(bones[0]);if(fixture_output_fault==17){std::thread t([]{fixture_emit(2);});t.join();}if(fixture_output_fault==15)return static_cast<int>(0x80000035u);fixture_output_force=false;return 0;}
EXPORT TsStatusCode ts_force_feedback_set_position_update_callback(TsDeviceHandle* dev,TsForceFeedbackPositionUpdatedCallback callback,void* user_data){calls++;fixture_devices[8]=dev;fixture_users[8]=user_data;fixture_callbacks[8]=reinterpret_cast<FixtureCallback>(callback);return fixture_test_mode==10&&8==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_force_feedback_start_position_streaming(TsDeviceHandle* dev){calls++;fixture_starts[6]++;if(fixture_test_mode==13)std::this_thread::sleep_for(std::chrono::milliseconds(80));fixture_active[6]=true;if(fixture_test_mode==12&&6==1){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}return fixture_test_mode==8&&6==1?static_cast<int>(0x80000003u):0;}
EXPORT TsStatusCode ts_force_feedback_stop_position_streaming(TsDeviceHandle* dev){calls++;fixture_stops[6]++;fixture_active[6]=false;return fixture_test_mode==9&&6==1?static_cast<int>(0x80000004u):0;}
EXPORT TsStatusCode ts_force_feedback_get_flexion_angle(TsForceFeedbackPositionContainer container,TsBoneIndex index,float* angle){calls++;if(fixture_status(container)!=0)return fixture_status(container);*angle=-0.0f;return 0;}
EXPORT TsStatusCode ts_force_feedback_get_abduction_angle(TsForceFeedbackPositionContainer container,TsBoneIndex index,float* angle){calls++;if(fixture_status(container)!=0)return fixture_status(container);*angle=12.5f;return 0;}
EXPORT TsStatusCode ts_haptic_is_player_running(TsDeviceHandle* dev,bool* is_running){calls++;return {};}
EXPORT TsStatusCode ts_haptic_stop_player(TsDeviceHandle* dev){calls++;fixture_output_forbidden++;return {};}
EXPORT TsStatusCode ts_haptic_get_player_paused(TsDeviceHandle* dev,bool* is_paused){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_player_paused(TsDeviceHandle* dev,bool is_paused){calls++;fixture_output_forbidden++;return {};}
EXPORT TsStatusCode ts_haptic_get_player_muted(TsDeviceHandle* dev,bool* is_muted){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_player_muted(TsDeviceHandle* dev,bool is_muted){calls++;fixture_output_forbidden++;return {};}
EXPORT TsStatusCode ts_haptic_get_player_time(TsDeviceHandle* dev,uint64_t* time){calls++;if(time)*time=UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_haptic_get_number_of_master_multipliers(TsDeviceHandle* dev,uint64_t* number_of_multipliers){calls++;return {};}
EXPORT TsStatusCode ts_haptic_get_master_multipliers(TsDeviceHandle* dev,TsHapticParamMultiplier* multipliers,uint64_t number_of_multipliers){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_master_multipliers(TsDeviceHandle* dev,const TsHapticParamMultiplier* multipliers,uint64_t number_of_multipliers){calls++;fixture_output_forbidden++;return {};}
EXPORT TsStatusCode ts_haptic_create_playable_from_asset(TsDeviceHandle* dev,TsAsset* haptic_asset,bool is_looped,uint64_t* playable_id){calls++;fixture_output_counts[1]++;output_trace(1);fixture_output_created=true;fixture_output_values[2]=5;fixture_output_values[8]=is_looped?1:0;*playable_id=UINT64_MAX;return 0;}
EXPORT TsStatusCode ts_haptic_is_playable_exists(TsDeviceHandle* dev,uint64_t playable_id,bool* is_exists){calls++;*is_exists=fixture_output_created&&fixture_output_fault!=5;return 0;}
EXPORT TsStatusCode ts_haptic_play_playable(TsDeviceHandle* dev,uint64_t playable_id){calls++;fixture_output_counts[2]++;output_trace(2);fixture_output_playing=true;if(fixture_output_fault==9)std::this_thread::sleep_for(std::chrono::milliseconds(80));if(fixture_output_fault==16){std::thread t([]{fixture_emit(2);});t.join();}return fixture_output_fault==10?static_cast<int>(0x80000031u):0;}
EXPORT TsStatusCode ts_haptic_play_touch(TsDeviceHandle* dev,TsHapticParam* params,uint64_t size,const TsMapping2dBoneContent* channels,uint64_t number_of_channels,uint64_t duration){calls++;return {};}
EXPORT TsStatusCode ts_haptic_create_touch(TsDeviceHandle* dev,TsHapticParam* params,uint64_t params_size,const TsMapping2dBoneContent* channels,uint64_t number_of_channels,uint64_t duration,uint64_t* playable_id){calls++;fixture_output_counts[0]++;output_trace(1);fixture_output_created=true;fixture_output_values[0]=params[0].value;if(fixture_output_fault==19)params[0].value=3;fixture_output_values[1]=reinterpret_cast<uintptr_t>(channels[0]);fixture_output_values[2]=duration;fixture_output_values[7]=params_size>1?params[1].value:0;fixture_output_values[9]=reinterpret_cast<uintptr_t>(params);if(fixture_output_fault==1)std::this_thread::sleep_for(std::chrono::milliseconds(80));if(fixture_output_fault==2)return static_cast<int>(0x80000030u);*playable_id=fixture_output_fault==3?0:UINT64_MAX;return fixture_output_fault==4?7:0;}
EXPORT TsAsset* ts_haptic_create_material_asset(TsAsset* touch_sequence,TsAsset* effect){calls++;return nullptr;}
EXPORT TsStatusCode ts_haptic_is_playable_playing(TsDeviceHandle* dev,uint64_t playable_id,bool* is_playing){calls++;return {};}
EXPORT TsStatusCode ts_haptic_stop_playable(TsDeviceHandle* dev,uint64_t playable_id){calls++;fixture_output_counts[3]++;output_trace(3);fixture_output_values[3]=playable_id;if(fixture_output_fault==17){std::thread t([]{fixture_emit(2);});t.join();}if(fixture_output_fault==11)return static_cast<int>(0x80000032u);fixture_output_playing=false;return 0;}
EXPORT TsStatusCode ts_haptic_remove_playable(TsDeviceHandle* dev,uint64_t playable_id){calls++;fixture_output_counts[4]++;output_trace(4);fixture_output_values[4]=playable_id;if(fixture_output_fault==12)return static_cast<int>(0x80000033u);fixture_output_created=false;fixture_output_playing=false;return 0;}
EXPORT TsStatusCode ts_haptic_get_playable_paused(TsDeviceHandle* dev,uint64_t playable_id,bool* is_paused){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_playable_paused(TsDeviceHandle* dev,uint64_t playable_id,bool is_paused){calls++;return {};}
EXPORT TsStatusCode ts_haptic_get_playable_muted(TsDeviceHandle* dev,uint64_t playable_id,bool* is_muted){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_playable_muted(TsDeviceHandle* dev,uint64_t playable_id,bool is_muted){calls++;return {};}
EXPORT TsStatusCode ts_haptic_get_playable_looped(TsDeviceHandle* dev,uint64_t playable_id,bool* is_looped){calls++;*is_looped=fixture_output_fault==6;return 0;}
EXPORT TsStatusCode ts_haptic_set_playable_looped(TsDeviceHandle* dev,uint64_t playable_id,bool is_looped){calls++;return {};}
EXPORT TsStatusCode ts_haptic_get_number_of_playable_multipliers(TsDeviceHandle* dev,uint64_t playable_id,uint64_t* number_of_multipliers){calls++;return {};}
EXPORT TsStatusCode ts_haptic_get_playable_multipliers(TsDeviceHandle* dev,uint64_t playable_id,TsHapticParamMultiplier* multipliers,uint64_t number_of_multipliers){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_playable_multipliers(TsDeviceHandle* dev,uint64_t playable_id,const TsHapticParamMultiplier* multipliers,uint64_t number_of_multipliers){calls++;return {};}
EXPORT TsStatusCode ts_haptic_get_playable_local_time(TsDeviceHandle* dev,uint64_t playable_id,uint64_t* local_time){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_playable_local_time(TsDeviceHandle* dev,uint64_t playable_id,uint64_t local_time){calls++;return {};}
EXPORT TsStatusCode ts_haptic_get_playable_duration(TsDeviceHandle* dev,uint64_t playable_id,uint64_t* duration){calls++;*duration=fixture_output_fault==7?UINT64_MAX:fixture_output_fault==8?0:fixture_output_values[2].load();return 0;}
EXPORT TsStatusCode ts_haptic_clear_all_playables(TsDeviceHandle* dev){calls++;fixture_output_forbidden++;return {};}
EXPORT TsStatusCode ts_haptic_add_channel_to_dynamic_playable(TsDeviceHandle* dev,const TsMapping2dBoneContent channel,uint64_t playable_id){calls++;return {};}
EXPORT TsStatusCode ts_haptic_remove_channel_from_dynamic_playable(TsDeviceHandle* dev,const TsMapping2dBoneContent channel,uint64_t playable_id){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_material_channel_impact(TsDeviceHandle* dev,const TsMapping2dBoneContent channel,float impact,uint64_t playable_id){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_global_power(TsDeviceHandle* dev,float value){calls++;fixture_output_forbidden++;return {};}
EXPORT TsStatusCode ts_haptic_get_global_power(TsDeviceHandle* dev,float* value){calls++;return {};}
EXPORT TsStatusCode ts_haptic_set_multiplier_change_callback(TsDeviceHandle* dev,void (*callback)()){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_get_by_device(TsDeviceHandle* dev,TsMapping2d* mapping){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_get_by_version(TsMapping2dVersion version,TsMapping2d* mapping){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_get_number_of_layouts(const TsMapping2d mapping,uint64_t* number_of_layouts){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_get_layouts(const TsMapping2d mapping,TsLayout2d* layouts,uint64_t number_of_layouts){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_layout_get_index(TsLayout2d layout,uint8_t* layout_index){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_layout_get_type(const TsLayout2d layout,TsLayout2dType* layout_type){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_layout_get_element_type(const TsLayout2d layout,TsLayout2dElementType* element_type){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_layout_get_number_of_bones(const TsLayout2d layout,uint64_t* number_of_bones){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_layout_get_bones(const TsLayout2d layout,TsMapping2dBone* bones,uint64_t number_of_bones){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_bone_get_index(const TsMapping2dBone bone,TsBoneIndex* bone_index){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_bone_get_side(const TsMapping2dBone bone,TsBone2dSide* bone_side){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_bone_get_number_of_contents(const TsMapping2dBone bone,uint64_t* number_of_contents){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_bone_get_contents(const TsMapping2dBone bone,TsMapping2dBoneContent* bone_contents,uint64_t number_of_bone_contents){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_bone_content_get_number_of_points(const TsMapping2dBoneContent bone_content,uint64_t* number_of_points){calls++;return {};}
EXPORT TsStatusCode ts_mapping2d_bone_content_get_points(const TsMapping2dBoneContent bone_content,TsVec2f* points,uint64_t number_of_points){calls++;return {};}
EXPORT TsStatusCode ts_mocap_set_skeleton_update_callback(TsDeviceHandle* dev,TsMocapSkeletonCallback callback,void* user_data){calls++;fixture_devices[1]=dev;fixture_users[1]=user_data;fixture_callbacks[1]=reinterpret_cast<FixtureCallback>(callback);return fixture_test_mode==10&&1==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_mocap_set_sensor_skeleton_update_callback(TsDeviceHandle* dev,TsMocapSensorSkeletonCallback callback,void* user_data){calls++;fixture_devices[0]=dev;fixture_users[0]=user_data;fixture_callbacks[0]=reinterpret_cast<FixtureCallback>(callback);return fixture_test_mode==10&&0==2?static_cast<int>(0x80000002u):0;}
EXPORT TsStatusCode ts_mocap_start_streaming(TsDeviceHandle* dev){calls++;fixture_starts[0]++;if(fixture_test_mode==13)std::this_thread::sleep_for(std::chrono::milliseconds(80));fixture_active[0]=true;if(fixture_test_mode==12&&0==1){std::thread callback_thread([]{fixture_emit(2);});callback_thread.join();}return fixture_test_mode==8&&0==1?static_cast<int>(0x80000003u):0;}
EXPORT TsStatusCode ts_mocap_stop_streaming(TsDeviceHandle* dev){calls++;fixture_stops[0]++;fixture_active[0]=false;return fixture_test_mode==9&&0==1?static_cast<int>(0x80000004u):0;}
EXPORT TsStatusCode ts_mocap_skeleton_calibrate(TsDeviceHandle* dev){calls++;return {};}
EXPORT TsStatusCode ts_mocap_skeleton_get_bone(const TsMocapSkeleton skeleton,TsBoneIndex index,TsMocapBone* bone){calls++;if(fixture_status(skeleton)!=0)return fixture_status(skeleton);*bone={};bone->position.x=-0.0f;bone->rotation.w=1.0f;return 0;}
EXPORT TsStatusCode ts_mocap_sensor_skeleton_get_bone(const TsMocapSensorSkeleton skeleton,TsBoneIndex index,TsMocapSensor* bone){calls++;if(fixture_status(skeleton)!=0)return fixture_status(skeleton);if(fixture_test_mode==6&&!fixture_reentered){fixture_reentered=true;fixture_emit(0);}*bone={};bone->timestamp=UINT64_MAX;bone->accel.x=-0.0f;bone->quat9x.w=1.0f;return 0;}
EXPORT TsStatusCode ts_mocap_skeleton_get_biomechanical_angle(const TsMocapSkeleton skeleton,TsBiomechanicalIndex index,float* angle){calls++;if(fixture_status(skeleton)!=0)return fixture_status(skeleton);*angle=12.5f;return 0;}
EXPORT TsStatusCode ts_mocap_skeleton_get_foot_contacts(const TsMocapSkeleton skeleton,int* left_foot,int* right_foot){calls++;if(fixture_status(skeleton)!=0)return fixture_status(skeleton);*left_foot=-7;*right_foot=0;return 0;}
