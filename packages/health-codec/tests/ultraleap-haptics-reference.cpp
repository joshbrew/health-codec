// Original compile/layout probe against an externally supplied pinned header.
// No native SDK library is linked or executed.
#include <ultraleap/haptics/ulhaptics.h>
#include <type_traits>
#include <cstddef>
#include <cstdio>
#include <cstring>
#include <cstdint>
static_assert(ULH_SDK_VERSION_INT==0x040101);
static_assert(sizeof(void*)==8&&sizeof(size_t)==8&&sizeof(bool)==1&&sizeof(ulh_status)==4);
static_assert(sizeof(ulh_control_point)==28&&alignof(ulh_control_point)==1);
static_assert(sizeof(ulh_control_point_at_time)==36&&offsetof(ulh_control_point_at_time,time)==28);
static_assert(sizeof(ulh_firmware_versions_content)==12&&offsetof(ulh_firmware_versions_content,dirty)==7&&offsetof(ulh_firmware_versions_content,valid)==8);
static_assert(sizeof(ulh_firmware_versions)==72&&sizeof(ulh_version_info)==56);
static_assert(std::is_same_v<decltype(&ulh_init),ulh_status(*)(ulh_context** ctx)>);
static_assert(std::is_same_v<decltype(&ulh_exit),ulh_status(*)(ulh_context* ctx)>);
static_assert(std::is_same_v<decltype(&ulh_device_info_make_list),ulh_status(*)(ulh_context* ctx,ulh_device_info*** device_info_list,size_t* device_count)>);
static_assert(std::is_same_v<decltype(&ulh_device_info_free_list),ulh_status(*)(ulh_device_info** device_info_list,size_t device_count,bool unref_devices)>);
static_assert(std::is_same_v<decltype(&ulh_device_open),ulh_status(*)(ulh_device_info* device_info,ulh_device** device)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_info),ulh_device_info*(*)(ulh_device* device)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_firmware_versions),ulh_status(*)(const ulh_device* device,ulh_firmware_versions* versions)>);
static_assert(std::is_same_v<decltype(&ulh_device_close),ulh_status(*)(ulh_device* device)>);
static_assert(std::is_same_v<decltype(&ulh_device_open_manual),ulh_status(*)(ulh_context* ctx,ulh_connection_type conn,const char* connect_path,ulh_device** device)>);
static_assert(std::is_same_v<decltype(&ulh_device_mock_create),ulh_status(*)(ulh_context* ctx,const char* model,const char* serial,ulh_device** device)>);
static_assert(std::is_same_v<decltype(&ulh_device_is_mock),ulh_status(*)(const ulh_device* device,bool* is_mock)>);
static_assert(std::is_same_v<decltype(&ulh_device_info_is_mock),ulh_status(*)(const ulh_device_info* device_info,bool* is_mock)>);
static_assert(std::is_same_v<decltype(&ulh_device_info_mock_set_connection_type),ulh_status(*)(ulh_device_info* device_info,ulh_connection_type type)>);
static_assert(std::is_same_v<decltype(&ulh_device_mock_set_control_point_update_frequency),ulh_status(*)(ulh_device* device,uint32_t update_frequency)>);
static_assert(std::is_same_v<decltype(&ulh_device_info_ref),ulh_status(*)(ulh_device_info* device_info)>);
static_assert(std::is_same_v<decltype(&ulh_device_info_unref),ulh_status(*)(ulh_device_info* device_info)>);
static_assert(std::is_same_v<decltype(&ulh_device_info_get_connection_type),ulh_connection_type(*)(const ulh_device_info* device_info)>);
static_assert(std::is_same_v<decltype(&ulh_device_is_connected),bool(*)(const ulh_device* device)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_identifier),const char*(*)(const ulh_device* device)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_model_name),const char*(*)(const ulh_device* device)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_serial_number),const char*(*)(const ulh_device* device)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_control_point_update_frequency),ulh_status(*)(const ulh_device* device,uint32_t* frequency)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_recent_control_point),ulh_status(*)(const ulh_device* device,ulh_control_point_at_time* cp)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_control_point_history),ulh_status(*)(const ulh_device* device,ulh_control_point_at_time* buffer,size_t* size)>);
static_assert(std::is_same_v<decltype(&ulh_device_consume_control_point_history),ulh_status(*)(const ulh_device* device,ulh_control_point_at_time* buffer,size_t* size)>);
static_assert(std::is_same_v<decltype(&ulh_device_clear_control_point_history),ulh_status(*)(const ulh_device* device)>);
static_assert(std::is_same_v<decltype(&ulh_device_get_control_point_history_max_size),ulh_status(*)(const ulh_device* device,size_t* max_size)>);
static_assert(std::is_same_v<decltype(&ulh_device_set_control_point_history_max_size),ulh_status(*)(ulh_device* device,size_t max_size)>);
static_assert(std::is_same_v<decltype(&ulh_device_hape_get_version),ulh_status(*)(const ulh_device* device,ulh_hape_version* version)>);
static_assert(std::is_same_v<decltype(&ulh_device_hape_is_supported),ulh_status(*)(const ulh_device* device,bool* value)>);
static_assert(std::is_same_v<decltype(&ulh_device_hape_is_emitting),ulh_status(*)(const ulh_device* device,bool* value)>);
static_assert(std::is_same_v<decltype(&ulh_device_hape_start),ulh_status(*)(ulh_device* device,float softValue)>);
static_assert(std::is_same_v<decltype(&ulh_device_hape_stop),ulh_status(*)(ulh_device* device,float softValue)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_primitive_set_parameter),ulh_status(*)(ulh_device* device,ulh_hapev3_primitive_parameter parameter,float value)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_animator_set_transform),ulh_status(*)(ulh_device* device,ulh_hapev3_animator_transform transform,const float* matrix_3x3)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_send_command),ulh_status(*)(ulh_device* device,ulh_hapev3_command command,uint32_t value)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_envelope_update_node),ulh_status(*)(ulh_device* device,ulh_hapev3_node node,float intensity,float t)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_envelope_set_transition),ulh_status(*)(ulh_device* device,ulh_hapev3_node node,ulh_hapev3_node_transition transition)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_envelope_set_length),ulh_status(*)(ulh_device* device,uint32_t value)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_envelope_set_repeat_count),ulh_status(*)(ulh_device* device,uint32_t value)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_envelope_set_mode),ulh_status(*)(ulh_device* device,ulh_hapev3_envelope_mode mode)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_envelope_set_end_node),ulh_status(*)(ulh_device* device,ulh_hapev3_node node)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_envelope_set_master_volume),ulh_status(*)(ulh_device* device,float intensity)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_painter_update_node),ulh_status(*)(ulh_device* device,ulh_hapev3_node node,float x,float y,float zRotation,float xScale,float yScale,float t)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_painter_set_transition),ulh_status(*)(ulh_device* device,ulh_hapev3_node node,ulh_hapev3_node_transition transition)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_painter_set_length),ulh_status(*)(ulh_device* device,uint32_t value)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_painter_set_repeat_count),ulh_status(*)(ulh_device* device,uint32_t value)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_painter_set_mode),ulh_status(*)(ulh_device* device,ulh_hapev3_painter_mode mode)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_painter_set_end_node),ulh_status(*)(ulh_device* device,ulh_hapev3_node node)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_set_tracker),ulh_status(*)(ulh_device* device,const float* matrix_4x4)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_load_json_string),ulh_status(*)(ulh_device* device,const char* json)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_load_json_file),ulh_status(*)(ulh_device* device,const char* path)>);
static_assert(std::is_same_v<decltype(&ulh_device_hapev3_reset_to_default),ulh_status(*)(ulh_device* device)>);
static_assert(std::is_same_v<decltype(&ulh_get_version_info),const ulh_version_info*(*)(void)>);
static_assert(ULH_OK==0);
static_assert(ULH_ERROR_INVALID_ARGUMENT==-4097);
static_assert(ULH_ERROR_NULL_ARGUMENT==-4098);
static_assert(ULH_ERROR_DEVICE_NOT_CONNECTED==-8193);
static_assert(ULH_ERROR_DEVICE_NOT_OPEN==-8194);
static_assert(ULH_ERROR_DEVICE_HAS_ERRORS==-8195);
static_assert(ULH_ERROR_DEVICE_ALREADY_OPENED==-8196);
static_assert(ULH_ERROR_DEVICE_FEATURE_UNSUPPORTED==-8197);
static_assert(ULH_ERROR_INTERNAL==-49374);
static_assert(ULH_ERROR_NO_IMPL==-57005);
static_assert(ULH_CONNTYPE_NONE==0);
static_assert(ULH_CONNTYPE_UNKNOWN==1);
static_assert(ULH_CONNTYPE_HID==16);
static_assert(ULH_HAPEV3_PARAMETER_DRAW_FREQUENCY==0);
static_assert(ULH_HAPEV3_PARAMETER_MAX_T==1);
static_assert(ULH_HAPEV3_PARAMETER_A==2);
static_assert(ULH_HAPEV3_PARAMETER_B==3);
static_assert(ULH_HAPEV3_PARAMETER_a==4);
static_assert(ULH_HAPEV3_PARAMETER_b==5);
static_assert(ULH_HAPEV3_PARAMETER_d==6);
static_assert(ULH_HAPEV3_PARAMETER_k==7);
static_assert(ULH_HAPEV3_TRANSFORM_T1==0);
static_assert(ULH_HAPEV3_TRANSFORM_T1A1==1);
static_assert(ULH_HAPEV3_TRANSFORM_T1A2==2);
static_assert(ULH_HAPEV3_TRANSFORM_T2==3);
static_assert(ULH_HAPEV3_TRANSFORM_T2A1==4);
static_assert(ULH_HAPEV3_TRANSFORM_T2A2==5);
static_assert(ULH_HAPEV3_COMMAND_T1A1_RESET_COUNT==2);
static_assert(ULH_HAPEV3_COMMAND_T2A1_RESET_COUNT==3);
static_assert(ULH_HAPEV3_COMMAND_T1A1_SWITCH_COUNT==4);
static_assert(ULH_HAPEV3_COMMAND_T1A2_SWITCH_COUNT==5);
static_assert(ULH_HAPEV3_COMMAND_T2A1_SWITCH_COUNT==6);
static_assert(ULH_HAPEV3_COMMAND_T2A2_SWITCH_COUNT==7);
static_assert(ULH_HAPEV3_COMMAND_ENABLE_ANIMATOR==8);
static_assert(ULH_HAPEV3_COMMAND_ENABLE_PAINTER==9);
static_assert(ULH_HAPEV3_COMMAND_ENABLE_ENVELOPE==10);
static_assert(ULH_HAPEV3_ENVELOPE_FORWARD==0);
static_assert(ULH_HAPEV3_ENVELOPE_BACKWARD==1);
static_assert(ULH_HAPEV3_ENVELOPE_PINGPONG==2);
static_assert(ULH_HAPEV3_ENVELOPE_RANDOM==3);
static_assert(ULH_HAPEV3_PAINTER_FORWARD==0);
static_assert(ULH_HAPEV3_PAINTER_BACKWARD==1);
static_assert(ULH_HAPEV3_PAINTER_PINGPONG==2);
static_assert(ULH_HAPEV3_PAINTER_RANDOM==3);
static_assert(ULH_HAPEV3_TRANSITION_LINEAR==0);
static_assert(ULH_HAPEV3_TRANSITION_COSINE==1);
static_assert(ULH_HAPE_VERSION_NONE==0);
static_assert(ULH_HAPE_VERSION_V3==3);
static void hex(const void* value,size_t size){const auto* bytes=(const unsigned char*)value;for(size_t i=0;i<size;i++)std::printf("%02x",bytes[i]);}
int main(){
 std::printf("{\"compiledSignatures\":54,\"compiledConstants\":48,\"packedControlPointBytes\":%zu,\"timedControlPointBytes\":%zu,\"firmwareBytes\":%zu,\"versionBytes\":%zu,\"fixtures\":[",sizeof(ulh_control_point),sizeof(ulh_control_point_at_time),sizeof(ulh_firmware_versions),sizeof(ulh_version_info));
 uint32_t seed=0x12345678;
 for(int index=0;index<128;index++){
  ulh_control_point_at_time cp{};uint32_t bits[7];for(auto& b:bits){seed=seed*1664525u+1013904223u;b=seed;}if(index==0){bits[0]=0x80000000u;bits[1]=0x7fc12345u;bits[2]=0x7f800000u;bits[3]=0xff800000u;bits[4]=0x3f800000u;bits[5]=0;bits[6]=0x40000000u;}
  float* fields[]={&cp.cp.x,&cp.cp.y,&cp.cp.z,&cp.cp.dx,&cp.cp.dy,&cp.cp.dz,&cp.cp.intensity};for(int i=0;i<7;i++)std::memcpy(fields[i],&bits[i],4);
  uint32_t timeWords[2]={seed,(uint32_t)(0x3ff00000u+index)};if(index==0){timeWords[0]=0;timeWords[1]=0x80000000u;}std::memcpy(&cp.time,timeWords,8);
  if(index)std::printf(",");std::printf("{\"bits\":[");for(int i=0;i<7;i++)std::printf("%s%u",i?",":"",bits[i]);std::printf("],\"timeWords\":[%u,%u],\"hex\":\"",timeWords[0],timeWords[1]);hex(&cp,sizeof(cp));std::printf("\"}");
 }
 ulh_firmware_versions versions;std::memset(&versions,0xcc,sizeof(versions));ulh_firmware_versions_content* records[]={&versions.fpga_solver_version,&versions.mcu_bootloader_version,&versions.mcu_dfu_flashloader_version,&versions.mcu_fpga_programmer_version,&versions.mcu_haptics_app_version,&versions.hardware_version};for(int i=0;i<6;i++){auto& r=*records[i];r.git_hash=0xf0000000u+i;r.major=(uint8_t)i;r.minor=(uint8_t)(255-i);r.patch=(uint8_t)(2*i);r.dirty=i%2!=0;r.valid=i!=3;}
 std::printf("],\"firmwareHex\":\"");hex(&versions,sizeof(versions));std::printf("\",\"vendorLibraryLinked\":false,\"vendorLibraryExecuted\":false,\"deviceOpened\":false}\n");
}
