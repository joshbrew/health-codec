// Original synthetic HDAPI. Not vendor code,not a device emulator/physical proof.
#define HD_EXPORTS
#include <HD/hd.h>
#include <cstring>
#include <climits>
#include <limits>
#include <chrono>
#include <thread>
#include <cstdlib>
#include <string>
namespace {
std::string mode="normal";bool opened=false,force=true,inFrame=false;unsigned frames=0;int pending=0;HDenum errorStage=0;
void hang(){std::this_thread::sleep_for(std::chrono::seconds(30));}
bool is(const char* name){return mode==name;}
void fail(int count,HDenum code){pending=count;errorStage=code;}
int count(HDenum p){switch(p){case HD_CURRENT_TRANSFORM:case HD_LAST_TRANSFORM:return 16;case HD_CURRENT_ENCODER_VALUES:case HD_LAST_ENCODER_VALUES:case HD_MAX_WORKSPACE_DIMENSIONS:case HD_USABLE_WORKSPACE_DIMENSIONS:return 6;case HD_CURRENT_POSITION:case HD_CURRENT_VELOCITY:case HD_CURRENT_ANGULAR_VELOCITY:case HD_CURRENT_JOINT_ANGLES:case HD_CURRENT_GIMBAL_ANGLES:case HD_LAST_POSITION:case HD_LAST_VELOCITY:case HD_LAST_ANGULAR_VELOCITY:case HD_LAST_JOINT_ANGLES:case HD_LAST_GIMBAL_ANGLES:case HD_CURRENT_FORCE:case HD_CURRENT_TORQUE:case HD_CURRENT_JOINT_TORQUE:case HD_CURRENT_GIMBAL_TORQUE:return 3;case HD_MOTOR_TEMPERATURE:case HD_CURRENT_MOTOR_DAC_VALUES:return 6;default:return 1;}}
}
HHD HDAPIENTRY hdInitDevice(HDstring config){mode=config;if(is("init-hang"))hang();if(is("init-error")){fail(1,HD_COMM_ERROR);return HD_INVALID_HANDLE;}opened=true;return 7;}
HHD HDAPIENTRY hdGetCurrentDevice(){return opened?7:HD_INVALID_HANDLE;}
void HDAPIENTRY hdDisableDevice(HHD id){if(id!=7)std::abort();if(is("close-hang"))hang();opened=false;if(is("close-error"))fail(1,HD_COMM_ERROR);}
void HDAPIENTRY hdBeginFrame(HHD id){if(id!=7||inFrame||force)std::abort();inFrame=true;frames++;if(is("begin-error"))fail(1,HD_ILLEGAL_BEGIN);}
void HDAPIENTRY hdEndFrame(HHD id){if(id!=7||!inFrame)std::abort();inFrame=false;if(is("end-error"))fail(1,HD_ILLEGAL_END);}
HDErrorInfo HDAPIENTRY hdGetError(){if(pending>0){pending--;return {errorStage,-pending-20,pending%2?99u:7u};}return {HD_SUCCESS,0,7};}
void HDAPIENTRY hdDisable(HDenum capability){if(capability!=HD_FORCE_OUTPUT)std::abort();if(is("force-stuck"))return;if(is("close-force-error")&&frames)fail(1,HD_FORCE_ERROR);force=false;}
HDboolean HDAPIENTRY hdIsEnabled(HDenum capability){if(capability!=HD_FORCE_OUTPUT)std::abort();return force?1:0;}
void HDAPIENTRY hdGetBooleanv(HDenum,HDboolean* p){p[0]=255;}
void HDAPIENTRY hdGetIntegerv(HDenum parameter,HDint* p){p[0]=parameter==HD_UPDATE_RATE?frames:INT_MIN;}
void HDAPIENTRY hdGetFloatv(HDenum parameter,HDfloat* p){for(int i=0;i<count(parameter);i++)p[i]=i?float(i+2):-0.0f;}
void HDAPIENTRY hdGetDoublev(HDenum parameter,HDdouble* p){
 if(!inFrame)std::abort();if(is("read-hang"))hang();if(is("read-slow"))std::this_thread::sleep_for(std::chrono::milliseconds(120));if(is("crash"))std::abort();
 for(int i=0;i<count(parameter);i++)p[i]=i?i+2:-0.0;
 if(parameter==HD_CURRENT_POSITION){if(is("read-error"))fail(2,HD_INVALID_OPERATION);if(is("overflow"))fail(100,HD_DEVICE_FAULT);if(is("nan"))p[0]=std::numeric_limits<double>::quiet_NaN();}
}
void HDAPIENTRY hdGetLongv(HDenum parameter,HDlong* p){for(int i=0;i<count(parameter);i++)p[i]=i?LONG_MAX:LONG_MIN;}
HDstring HDAPIENTRY hdGetString(HDenum parameter){static const char serial[]={'O','H',char(255),0};static char huge[1026];if(parameter==HD_VERSION)return "synthetic-3.30/NOT-3.5";if(parameter==HD_DEVICE_SERIAL_NUMBER)return serial;if(is("overlong")){std::memset(huge,'x',1025);return huge;}return "opaque\377";}
HDenum HDAPIENTRY hdCheckCalibration(){return HD_CALIBRATION_NEEDS_MANUAL_INPUT;}
void HDAPIENTRY hdScheduleSynchronous(HDSchedulerCallback callback,void* data,HDushort){
 if(is("no-callback"))return;
 if(is("threaded")){std::thread t([&]{if(callback(data)!=HD_CALLBACK_DONE)std::abort();});t.join();}else if(callback(data)!=HD_CALLBACK_DONE)std::abort();
 if(is("twice"))callback(data);if(is("schedule-error"))fail(1,HD_SCHEDULER_FULL);
}
