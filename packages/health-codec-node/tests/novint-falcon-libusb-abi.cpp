// Compile-only check against an explicitly supplied public libusb1.0.29 header.
// No libusb implementation,driver,context,device or firmware is executed.
#include "libusb-1.0.29.h"
#include <cstddef>
#include <cstdint>
#include <type_traits>
static_assert(sizeof(void*)==8 && sizeof(int)==4 && sizeof(ssize_t)==8);
static_assert(sizeof(libusb_device_descriptor)==18);
static_assert(offsetof(libusb_device_descriptor,idVendor)==8);
static_assert(offsetof(libusb_device_descriptor,idProduct)==10);
static_assert(offsetof(libusb_device_descriptor,iSerialNumber)==16);
static_assert(offsetof(libusb_device_descriptor,bNumConfigurations)==17);
static_assert(sizeof(libusb_version)==24);
static_assert(offsetof(libusb_version,nano)==6);
static_assert(offsetof(libusb_version,rc)==8);
static_assert(offsetof(libusb_version,describe)==16);
#define CHECK(name,result,...) static_assert(std::is_same_v<decltype(&name),result(LIBUSB_CALL*)(__VA_ARGS__)>);
CHECK(libusb_get_version,const libusb_version*,void)
CHECK(libusb_init_context,int,libusb_context**,const libusb_init_option*,int)
CHECK(libusb_exit,void,libusb_context*)
CHECK(libusb_get_device_list,ssize_t,libusb_context*,libusb_device***)
CHECK(libusb_free_device_list,void,libusb_device**,int)
CHECK(libusb_get_device_descriptor,int,libusb_device*,libusb_device_descriptor*)
CHECK(libusb_get_bus_number,uint8_t,libusb_device*)
CHECK(libusb_get_device_address,uint8_t,libusb_device*)
CHECK(libusb_get_port_numbers,int,libusb_device*,uint8_t*,int)
CHECK(libusb_open,int,libusb_device*,libusb_device_handle**)
CHECK(libusb_get_device,libusb_device*,libusb_device_handle*)
CHECK(libusb_close,void,libusb_device_handle*)
CHECK(libusb_get_configuration,int,libusb_device_handle*,int*)
CHECK(libusb_kernel_driver_active,int,libusb_device_handle*,int)
CHECK(libusb_claim_interface,int,libusb_device_handle*,int)
CHECK(libusb_release_interface,int,libusb_device_handle*,int)
CHECK(libusb_control_transfer,int,libusb_device_handle*,uint8_t,uint8_t,uint16_t,uint16_t,unsigned char*,uint16_t,unsigned int)
CHECK(libusb_bulk_transfer,int,libusb_device_handle*,unsigned char,unsigned char*,int,int*,unsigned int)
