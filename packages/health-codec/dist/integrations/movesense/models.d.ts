/** Generated from official Movesense device library2.3.2,commit87254d2a34b9e3569817e9218fb1a059c9c7b3e2.
 * Expected resource DTOs, not proof of GSP operation support. Native64-bit values use bigint; MDS JSON adapters need their own lossless boundary.
 * No vendor runtime or binary is bundled. Unknown fields remain explicit. */
/**  Source: resources/movesense-api/comm/1wire.yaml#/definitions/OWPeerEntry. */
export type MovesenseExpected_movesense_api_comm_1wire_OWPeerEntry = {
    /** Address of the 1wire device Native uint64. */
    readonly "Address": bigint;
    /** handle of the peer connection. Native int32. */
    readonly "handle"?: number;
    /** Flags describing the peer */
    readonly "Flags": MovesenseExpected_movesense_api_comm_1wire_OWPeerFlags;
};
/**  Source: resources/movesense-api/comm/1wire.yaml#/definitions/OWPeerList. */
export type MovesenseExpected_movesense_api_comm_1wire_OWPeerList = {
    /**  */
    readonly "ConnectedPeers": readonly (MovesenseExpected_movesense_api_comm_1wire_OWPeerEntry)[];
};
/**  Source: resources/movesense-api/comm/1wire.yaml#/definitions/OWPeerChange. */
export type MovesenseExpected_movesense_api_comm_1wire_OWPeerChange = {
    /**  */
    readonly "Peer": MovesenseExpected_movesense_api_comm_1wire_OWPeerEntry;
    /**  */
    readonly "State": MovesenseExpected_movesense_api_comm_1wire_OWPeerState;
};
/** State of the peer. Source: resources/movesense-api/comm/1wire.yaml#/definitions/OWPeerState. */
export type MovesenseExpected_movesense_api_comm_1wire_OWPeerState = 0 | 1;
/** Flags describing the peer. Source: resources/movesense-api/comm/1wire.yaml#/definitions/OWPeerFlags. */
export type MovesenseExpected_movesense_api_comm_1wire_OWPeerFlags = 1 | 2 | 3;
/** Command for 1wire device communication. Source: resources/movesense-api/comm/1wire.yaml#/definitions/OWCommand. */
export type MovesenseExpected_movesense_api_comm_1wire_OWCommand = {
    /** Bytes to write as a part of command */
    readonly "DataOut": readonly (number)[];
    /** Bytes to read from peer after writing Native uint8. */
    readonly "ReadCount": number;
    /** Tells 1wire master to continue previous command, so will not do RESET PULSE nor MATCH ROM. If not given, defaults to "false". */
    readonly "ContPrev"?: boolean;
};
/** Command result Source: resources/movesense-api/comm/1wire.yaml#/definitions/OWCommandResult. */
export type MovesenseExpected_movesense_api_comm_1wire_OWCommandResult = {
    /** Bytes read from peer */
    readonly "Data": readonly (number)[];
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/BleConfig. */
export type MovesenseExpected_movesense_api_comm_ble_BleConfig = {
    /** Name of the BLE device in GAP profile */
    readonly "DeviceName"?: string;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/ConnConfig. */
export type MovesenseExpected_movesense_api_comm_ble_ConnConfig = {
    /** MTU of the connection (this is a read-only property). Native uint16. */
    readonly "mtu"?: number;
    /** DataLength setting of the connection from sensor */
    readonly "dltx"?: MovesenseExpected_movesense_api_comm_ble_DL;
    /** DataLength setting of the connection to sensor */
    readonly "dlrx"?: MovesenseExpected_movesense_api_comm_ble_DL;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/DL. */
export type MovesenseExpected_movesense_api_comm_ble_DL = {
    /** BLE L2LDataLength octets setting of the connection (Max MTU+4 and 251) Native uint16. */
    readonly "octets": number;
    /** BLE L2LDataLength time setting of the connection. Automatic if not given. Native uint16. Unit: us. */
    readonly "time"?: number;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/AdvParams. */
export type MovesenseExpected_movesense_api_comm_ble_AdvParams = {
    /** Address of the peer in directed advertising. If not set, do broadcast advertising. */
    readonly "PeerAddr"?: MovesenseExpected_movesense_api_types_MacAddress48;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/AdvState. */
export type MovesenseExpected_movesense_api_comm_ble_AdvState = {
    /** True if advertising is currently enabled. */
    readonly "isAdvertising": boolean;
    /** Address of the peer in directed advertising. If not set, broadcast advertising active. */
    readonly "PeerAddr"?: MovesenseExpected_movesense_api_types_MacAddress48;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/AdvProps. */
export type MovesenseExpected_movesense_api_comm_ble_AdvProps = {
    /** CONNECTABLE advertising (false = NONCONNECTABLE) */
    readonly "Connectable": boolean;
    /** SCANNABLE advertising (false = NONSCANNABLE) */
    readonly "Scannable": boolean;
    /** Anonymous advertising. Omit sender address from all PDUs. */
    readonly "Anonymous": boolean;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/AdvSettings. */
export type MovesenseExpected_movesense_api_comm_ble_AdvSettings = {
    /** Advertising packet content as byte array. If not set, uses previously set or default. See e.g. https://www.pubnub.com/blog/2015-04-14-building-android-beacon-android-ibeacon-tutorial-overview/ */
    readonly "AdvPacket"?: readonly (number)[];
    /** Scan Response packet content as byte array. If not set, uses previously set or default. */
    readonly "ScanRespPacket"?: readonly (number)[];
    /** Advertising interval between 32 and 16384 in 0.625 ms units Native uint16. */
    readonly "Interval": number;
    /** Advertising timeout in seconds. 0 == advertise forever Native uint16. Unit: s. */
    readonly "Timeout": number;
    /** Optinal properties for advertising */
    readonly "Properties"?: MovesenseExpected_movesense_api_comm_ble_AdvProps;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/PeerEntry. */
export type MovesenseExpected_movesense_api_comm_ble_PeerEntry = {
    /** Address of the peer */
    readonly "Address": MovesenseExpected_movesense_api_types_MacAddress48;
    /** Name of the peer */
    readonly "Name"?: string;
    /** handle of the peer connection. Native uint32. */
    readonly "handle"?: number;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/PeerList. */
export type MovesenseExpected_movesense_api_comm_ble_PeerList = {
    /**  */
    readonly "ConnectedPeers": readonly (MovesenseExpected_movesense_api_comm_ble_PeerEntry)[];
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/PeerChange. */
export type MovesenseExpected_movesense_api_comm_ble_PeerChange = {
    /**  */
    readonly "Peer": MovesenseExpected_movesense_api_comm_ble_PeerEntry;
    /**  */
    readonly "State": MovesenseExpected_movesense_api_comm_ble_PeerState;
};
/** State of the BLE peer. Source: resources/movesense-api/comm/ble.yaml#/definitions/PeerState. */
export type MovesenseExpected_movesense_api_comm_ble_PeerState = 0 | 1;
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/ScanParams. */
export type MovesenseExpected_movesense_api_comm_ble_ScanParams = {
    /** Whether to do an active scan. Active scan sends ScanRequest packet to discovered peers and receives ScanResponse packets. Passive scan only listens to Advertise packets. */
    readonly "active": boolean;
    /** Scan timeout between 0x0001 and 0xFFFF in seconds, 0x0000 disables timeout. Native uint16. */
    readonly "timeout": number;
    /** Scan window between 0x0004 and 0x4000 in 0.625 ms units (2.5 ms to 10.24 s). Scan window is the time that scan will listen for advertise packets until switching radio off to save power Native uint16. */
    readonly "window": number;
    /** Scan interval between 0x0004 and 0x4000 in 0.625 ms units (2.5 ms to 10.24 s). Scan interval is the time spent in radio off between scan windows. Native uint16. */
    readonly "interval": number;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/ScanResult. */
export type MovesenseExpected_movesense_api_comm_ble_ScanResult = {
    /** Address of the peer */
    readonly "address": MovesenseExpected_movesense_api_types_MacAddress48;
    /** What kind of scan packet this is, Advertise [false] or ScanResponse [true] */
    readonly "isScanResponse": boolean;
    /** RSSI (Signal strength) in dBm Native int8. */
    readonly "rssi": number;
    /** Advertising or ScanResponse packet content as byte array. See e.g. https://www.pubnub.com/blog/2015-04-14-building-android-beacon-android-ibeacon-tutorial-overview/ */
    readonly "dataPacket": readonly (number)[];
    /** Name of the peer if found in the packet */
    readonly "name"?: string;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/ConnParams. */
export type MovesenseExpected_movesense_api_comm_ble_ConnParams = {
    /** Minimum Connection Interval in 1.25 ms units Native uint16. */
    readonly "min_conn_interval": number;
    /** Maximum Connection Interval in 1.25 ms units Native uint16. */
    readonly "max_conn_interval": number;
    /** Slave Latency in number of connection events Native uint16. */
    readonly "slave_latency": number;
    /** Connection Supervision Timeout in 10 ms units Native uint16. */
    readonly "sup_timeout": number;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/BondEntry. */
export type MovesenseExpected_movesense_api_comm_ble_BondEntry = {
    /** MAC address of the bonded device */
    readonly "Address": MovesenseExpected_movesense_api_types_MacAddress48;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/BondList. */
export type MovesenseExpected_movesense_api_comm_ble_BondList = {
    /**  */
    readonly "BondedDevices": readonly (MovesenseExpected_movesense_api_comm_ble_BondEntry)[];
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/BondingSettings. */
export type MovesenseExpected_movesense_api_comm_ble_BondingSettings = {
    /**  */
    readonly "Policy": MovesenseExpected_movesense_api_comm_ble_BondingPolicy;
    /** Time in seconds after restart when bonding is always enabled Native uint16. */
    readonly "RecoveryTime": number;
};
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/BondingPolicy. */
export type MovesenseExpected_movesense_api_comm_ble_BondingPolicy = 0 | 1 | 2 | 3;
/**  Source: resources/movesense-api/comm/ble.yaml#/definitions/PHY. */
export type MovesenseExpected_movesense_api_comm_ble_PHY = 1 | 2 | 4;
/**  Source: resources/movesense-api/comm/ble_gattsvc.yaml#/definitions/GattSvcList. */
export type MovesenseExpected_movesense_api_comm_ble_gattsvc_GattSvcList = {
    /**  */
    readonly "services": readonly (MovesenseExpected_movesense_api_comm_ble_gattsvc_GattSvc)[];
};
/**  Source: resources/movesense-api/comm/ble_gattsvc.yaml#/definitions/GattSvc. */
export type MovesenseExpected_movesense_api_comm_ble_gattsvc_GattSvc = {
    /** UUID of the GATT service. 2 byte registered Service UUID or full 128bit custom UUID */
    readonly "uuid": readonly (number)[];
    /** Characteristics available in the GATT service */
    readonly "chars": readonly (MovesenseExpected_movesense_api_comm_ble_gattsvc_GattChar)[];
    /** handle of the GATT service. Can be used as URL parameter to access specific service Native uint16. */
    readonly "handle"?: number;
};
/**  Source: resources/movesense-api/comm/ble_gattsvc.yaml#/definitions/GattChar. */
export type MovesenseExpected_movesense_api_comm_ble_gattsvc_GattChar = {
    /** UUID of the GATT service. 2 byte registered Service UUID or full 128bit custom UUID */
    readonly "uuid": readonly (number)[];
    /** UUID of the GATT service. 2 byte registered Service UUID or full 128bit custom UUID */
    readonly "props": readonly (MovesenseExpected_movesense_api_comm_ble_gattsvc_GattProperty)[];
    /** handle of the GATT characteristic. Can be used as URL parameter to access specific characteristic Native uint16. */
    readonly "handle"?: number;
    /** Initial value of the characteristic. Max length can be MTU - 3 bytes. */
    readonly "initial_value"?: readonly (number)[];
    /** Security mode of the characteristic (optional, defaults to open) */
    readonly "sec_mode"?: MovesenseExpected_movesense_api_comm_ble_gattsvc_SecurityMode;
};
/**  Source: resources/movesense-api/comm/ble_gattsvc.yaml#/definitions/Characteristic. */
export type MovesenseExpected_movesense_api_comm_ble_gattsvc_Characteristic = {
    /** Value of the characteristic. Max length can be MAX MTU - 3 bytes. Max possible MTU = 513 bytes (??? Check this!) */
    readonly "bytes": readonly (number)[];
    /** Optional boolean that tells if NOTIFY or INDICATE type characteristic has been enabled by client. */
    readonly "notifications"?: boolean;
};
/** List of possible properties for GATT characteristic Source: resources/movesense-api/comm/ble_gattsvc.yaml#/definitions/GattProperty. */
export type MovesenseExpected_movesense_api_comm_ble_gattsvc_GattProperty = 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** List of possible security modes for GATT characteristic. Note: Not all modes are supported by all implementations. If secmode is not given, the characteristic is open by default (if enabled), or no access rights (if disabled). Source: resources/movesense-api/comm/ble_gattsvc.yaml#/definitions/SecurityMode. */
export type MovesenseExpected_movesense_api_comm_ble_gattsvc_SecurityMode = 2 | 3 | 4;
/**  Source: resources/movesense-api/comm/ble_gattsvc.yaml#/definitions/GattSvcHandle. */
export type MovesenseExpected_movesense_api_comm_ble_gattsvc_GattSvcHandle = number;
/**  Source: resources/movesense-api/component/ds24l65.yaml#/definitions/CommandsObject. */
export type MovesenseExpected_movesense_api_component_ds24l65_CommandsObject = {
    /**  */
    readonly "commands": readonly (number)[];
};
/**  Source: resources/movesense-api/component/ds24l65.yaml#/definitions/EEprom64ByteArray. */
export type MovesenseExpected_movesense_api_component_ds24l65_EEprom64ByteArray = {
    /**  */
    readonly "bytes": readonly (number)[];
};
/**  Source: resources/movesense-api/component/eeprom.yaml#/definitions/EepromData. */
export type MovesenseExpected_movesense_api_component_eeprom_EepromData = {
    /** Byte array of data */
    readonly "bytes": readonly (number)[];
};
/** EEPROM chip information Source: resources/movesense-api/component/eeprom.yaml#/definitions/EepromInfo. */
export type MovesenseExpected_movesense_api_component_eeprom_EepromInfo = {
    /** Model */
    readonly "Model": string;
    /** Size in bytes Native uint32. */
    readonly "Size": number;
};
/**  Source: resources/movesense-api/component/led.yaml#/definitions/LedColor. */
export type MovesenseExpected_movesense_api_component_led_LedColor = 0 | 1 | 2;
/**  Source: resources/movesense-api/component/led.yaml#/definitions/LedState. */
export type MovesenseExpected_movesense_api_component_led_LedState = {
    /**  */
    readonly "IsOn": boolean;
    /**  */
    readonly "LedColor"?: MovesenseExpected_movesense_api_component_led_LedColor;
};
/**  Source: resources/movesense-api/component/led.yaml#/definitions/Leds. */
export type MovesenseExpected_movesense_api_component_led_Leds = {
    /**  */
    readonly "LedStates": readonly (MovesenseExpected_movesense_api_component_led_LedState)[];
};
/**  Source: resources/movesense-api/component/lsm6ds3.yaml#/definitions/WakeUpState. */
export type MovesenseExpected_movesense_api_component_lsm6ds3_WakeUpState = {
    /** Wake-up trigger (valid only in PowerOff and FullPowerOff modes) 0 = no wakeup 1 = WAKE_UP (any movement) level: 0 - 63 (threshold) 2 = DOUBLE_TAP (Z axis) level: 0 - 7 (delay between taps) 3 = SINGLE_TAP (Z axis) 4 = FREE_FALL level: 0 = 156 mg, 7 = 500 mg Native uint8. */
    readonly "state": number;
    /** 0 = default level other = wake-up trigger level (see above) Native uint8. */
    readonly "level": number;
};
/**  Source: resources/movesense-api/component/lsm6ds3.yaml#/definitions/TapParams. */
export type MovesenseExpected_movesense_api_component_lsm6ds3_TapParams = {
    /** Duration of maximum time gap for double tap recognition. Default:_ 0000 When double tap recognition is enabled, this register expresses the maximum time between two consecutive detected taps to determine a double tap event. The default value of these bits is 0000b which corresponds to 16*ODR_XL time. If the DUR[3:0] bits are set to a different value, 1LSB corresponds to 32*ODR_XL time. Native uint8. */
    readonly "doubleTapDur"?: number;
    /** Expected quiet time after a tap detection. Default value:_ 00 Quiet time is the time after the first detected tap in which there must not be any overthreshold event. The default value of these bits is 00b which corresponds to 2*ODR_XL time. If the QUIET[1:0] bits are set to a different value, 1LSB corresponds to 4*ODR_XL time. Native uint8. */
    readonly "doubleTapQuiet"?: number;
    /** Threshold for tap & double tap recognition. Default value:_ 00000 1 LSb corresponds to FS_XL/2^5 Native uint8. */
    readonly "tapThs"?: number;
    /** Tap detection enabled axes as bitfield:_ x=8, y=4, z=2 Native uint8. */
    readonly "axes"?: number;
};
/**  Source: resources/movesense-api/component/nrf52.yaml#/definitions/TxPow. */
export type MovesenseExpected_movesense_api_component_nrf52_TxPow = {
    /** New output level, +4..-40, in steps of -4. 0 = +4, 11 = -40. Native uint8. */
    readonly "level": number;
};
/**  Source: resources/movesense-api/component/nrf52.yaml#/definitions/TestMode. */
export type MovesenseExpected_movesense_api_component_nrf52_TestMode = {
    /** LE_RESET = 0 LE_RECEIVER_TEST = 1 LE_TRANSMITTER_TEST = 2 LE_TEST_END = 3 Native uint8. */
    readonly "cmd": number;
    /** Phys. channel no. Actual frequency = (2402 + chn * 2) Native uint8. */
    readonly "chn": number;
    /** Phys. channel no. Actual frequency = (2402 + chn * 2) Native uint8. */
    readonly "chn_end"?: number;
    /** Payload length Native uint8. */
    readonly "len": number;
    /** Payload bit pattern 0x0 = DTM_PKT_PRBS9 0x1 = DTM_PKT_0X0F 0x2 = DTM_PKT_0X55 0xffffffff = DTM_PKT_VENDORSPECIFIC (CW) Native uint32. */
    readonly "payload": number;
    /** Timeout after which the test is finished. 0 = no timeout (only valid for single channel tests). Native uint8. */
    readonly "timeout": number;
};
/**  Source: resources/movesense-api/info.yaml#/definitions/ModulesStatusArray. */
export type MovesenseExpected_movesense_api_info_ModulesStatusArray = {
    /**  */
    readonly "data": readonly (MovesenseExpected_movesense_api_info_ModuleStatus)[];
};
/**  Source: resources/movesense-api/info.yaml#/definitions/ModuleStatus. */
export type MovesenseExpected_movesense_api_info_ModuleStatus = {
    /** Module name */
    readonly "name": string;
    /** Module status */
    readonly "enabled": boolean;
};
/**  Source: resources/movesense-api/info.yaml#/definitions/AppInfo. */
export type MovesenseExpected_movesense_api_info_AppInfo = {
    /** Application name */
    readonly "name": string;
    /** Application version */
    readonly "version": string;
    /** Application provider */
    readonly "company": string;
    /**  */
    readonly "modules"?: MovesenseExpected_movesense_api_info_ModulesStatusArray;
};
/**  Source: resources/movesense-api/info.yaml#/definitions/DeviceInfo. */
export type MovesenseExpected_movesense_api_info_DeviceInfo = {
    /** Original Equipment Manufacturer (OEM) */
    readonly "manufacturerName": string;
    /** Brand name of the device */
    readonly "brandName"?: string;
    /** Official product name visible to the consumers */
    readonly "productName": string;
    /** Internal SW variant name */
    readonly "variant": string;
    /** Product design name */
    readonly "design"?: string;
    /** Identifier defining which firmware can be installed on the device. This ID together with the variant name is used to check/fetch the latest FW. Different PCBAs which can run the same Firmware, have the same HwCompatibilityId. */
    readonly "hwCompatibilityId": string;
    /** Identifier of hardware configuration used when building the firmware. */
    readonly "hwConfig": string;
    /** Globally unique device serial number (12 digit) */
    readonly "serial": string;
    /** Globally unique PCBA assemply identifier (this can be OEM specific). */
    readonly "pcbaSerial": string;
    /** Version number of the firmware. */
    readonly "sw": string;
    /** Identifier for the HW configuration. Everytime there are changes in componets/PCB, this ID is updated. In Suunto case, the format is varying number of <letter, number> pairs. */
    readonly "hw": string;
    /**  */
    readonly "additionalVersionInfo"?: MovesenseExpected_movesense_api_types_VersionInfoArray;
    /** Array of structs containing pairs of address type identifier and address. */
    readonly "addressInfo"?: readonly (MovesenseExpected_movesense_api_types_AddressInfo)[];
    /** Movesense-api level. This is defined by single number. */
    readonly "apiLevel": string;
};
/**  Source: resources/movesense-api/meas/acc.yaml#/definitions/AccInfo. */
export type MovesenseExpected_movesense_api_meas_acc_AccInfo = {
    /** Available sample rates for acceleration measurement. */
    readonly "SampleRates": readonly (number)[];
    /** Available ranges for acceleration measurement. For example range value 2 means the range is -2...+2 G. */
    readonly "Ranges": readonly (number)[];
};
/**  Source: resources/movesense-api/meas/acc.yaml#/definitions/AccConfig. */
export type MovesenseExpected_movesense_api_meas_acc_AccConfig = {
    /** Acceleration range. For example if set 2 the range is -2...+2 G. Native uint8. */
    readonly "GRange": number;
};
/**  Source: resources/movesense-api/meas/acc.yaml#/definitions/AccData. */
export type MovesenseExpected_movesense_api_meas_acc_AccData = {
    /** Local timestamp of first measurement. Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
    /**  Unit: m/s^2. */
    readonly "ArrayAcc": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
};
/**  Source: resources/movesense-api/meas/ecg.yaml#/definitions/ECGInfo. */
export type MovesenseExpected_movesense_api_meas_ecg_ECGInfo = {
    /** Sample Per Second for the ECG data Native uint16. Unit: Hz. */
    readonly "CurrentSampleRate"?: number;
    /** Available sample rates for ECG data subscription */
    readonly "AvailableSampleRates": readonly (number)[];
    /** Array size per one notification Native uint16. */
    readonly "ArraySize": number;
    /** Available user settable low-pass filters. Optional in cases device does not support filters. */
    readonly "LowPass": readonly (number)[];
    /** Available user settable high-pass filter. Optional in case device does not support filters. */
    readonly "HighPass": readonly (number)[];
};
/**  Source: resources/movesense-api/meas/ecg.yaml#/definitions/ECGConfig. */
export type MovesenseExpected_movesense_api_meas_ecg_ECGConfig = {
    /** Low pass filter setting. If set must be one of values returned by /Meas/ECG/Info. If set null, disables filter Native uint16. */
    readonly "LowPass"?: number | null;
    /** High pass filter setting. If set must be one of values returned by /Meas/ECG/Info.. If set null, disables filter Native float. */
    readonly "HighPass"?: number | null;
};
/**  Source: resources/movesense-api/meas/ecg.yaml#/definitions/ECGData. */
export type MovesenseExpected_movesense_api_meas_ecg_ECGData = {
    /**  */
    readonly "Samples": readonly (number)[];
    /** Local relative timestamp of measurement. Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
};
/**  Source: resources/movesense-api/meas/ecg.yaml#/definitions/ECGDataVoltage. */
export type MovesenseExpected_movesense_api_meas_ecg_ECGDataVoltage = {
    /**  */
    readonly "Samples": readonly (number)[];
    /** Local relative timestamp of measurement. Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
};
/**  Source: resources/movesense-api/meas/gyro.yaml#/definitions/GyroInfo. */
export type MovesenseExpected_movesense_api_meas_gyro_GyroInfo = {
    /** Available sample rates for gyroscope measurement. */
    readonly "SampleRates": readonly (number)[];
    /** Available ranges for angular range measurement rate. For example range value 500 means the range is -500...+500 dps. */
    readonly "Ranges": readonly (number)[];
};
/**  Source: resources/movesense-api/meas/gyro.yaml#/definitions/GyroConfig. */
export type MovesenseExpected_movesense_api_meas_gyro_GyroConfig = {
    /** Degree per second range. For example if set 500 the range is -500...+500 dps. Native int32. Unit: deg/s. */
    readonly "DPSRange": number;
};
/**  Source: resources/movesense-api/meas/gyro.yaml#/definitions/GyroData. */
export type MovesenseExpected_movesense_api_meas_gyro_GyroData = {
    /** Local timestamp of first measurement. Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
    /** Measured angular velocity values (3D) in array. Unit: dps (degree per second). */
    readonly "ArrayGyro": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
};
/**  Source: resources/movesense-api/meas/hr.yaml#/definitions/HRInfo. */
export type MovesenseExpected_movesense_api_meas_hr_HRInfo = {
    /** Minimum supported RR interval Native uint16. Unit: ms. */
    readonly "Min": number;
    /** Maximum supported RR interval Native uint16. Unit: ms. */
    readonly "Max": number;
    /** Accuracy of the RR measurement within the supported range (-Accuracy - +Accuracy). Native float. Unit: ms. */
    readonly "Accuracy": number;
};
/**  Source: resources/movesense-api/meas/imu.yaml#/definitions/IMUInfo. */
export type MovesenseExpected_movesense_api_meas_imu_IMUInfo = {
    /** Available sample rates for IMU measurement. */
    readonly "SampleRates": readonly (number)[];
    /** Available ranges for acceleration measurement. For example range value 2 means the range is -2...+2 G. */
    readonly "AccRanges": readonly (number)[];
    /** Available ranges for angular range measurement rate. For example range value 500 means the range is -500...+500 dps. */
    readonly "GyroRanges": readonly (number)[];
    /** Available scales for magnetometer measurement. For example scale value 400 means the range is -400...+400 µT (microtesla). */
    readonly "MagnRanges": readonly (number)[];
};
/**  Source: resources/movesense-api/meas/imu.yaml#/definitions/IMUConfig. */
export type MovesenseExpected_movesense_api_meas_imu_IMUConfig = {
    /** Acceleration range. For example if set 2 the range is -2...+2 G. Native uint8. */
    readonly "AccRange": number;
    /** Degree per second range. For example if set 500 the range is -500...+500 dps. Native uint16. Unit: deg/s. */
    readonly "GyroRange": number;
    /** Magnetometer scale. For example if set 400 the range is -400...+400 µT (microtesla). Native uint16. */
    readonly "MagnRange": number;
};
/**  Source: resources/movesense-api/meas/imu.yaml#/definitions/IMU9Data. */
export type MovesenseExpected_movesense_api_meas_imu_IMU9Data = {
    /** Local timestamp of first measurement. Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
    /** Measured acceleration values (3D) in array. Unit: m/s^2. */
    readonly "ArrayAcc": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
    /** Measured angular velocity values (3D) in array. Unit: dps (degree per second). */
    readonly "ArrayGyro": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
    /** Measured magnetic field values (3D) in array. */
    readonly "ArrayMagn": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
};
/**  Source: resources/movesense-api/meas/imu.yaml#/definitions/IMU6Data. */
export type MovesenseExpected_movesense_api_meas_imu_IMU6Data = {
    /** Local timestamp of first measurement. Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
    /** Measured acceleration values (3D) in array. Unit: m/s^2. */
    readonly "ArrayAcc": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
    /** Measured angular velocity values (3D) in array. Unit: dps (degree per second). */
    readonly "ArrayGyro": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
};
/**  Source: resources/movesense-api/meas/imu.yaml#/definitions/IMU6MData. */
export type MovesenseExpected_movesense_api_meas_imu_IMU6MData = {
    /** Local timestamp of first measurement. Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
    /** Measured acceleration values (3D) in array. Unit: m/s^2. */
    readonly "ArrayAcc": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
    /** Measured magnetic field values (3D) in array. */
    readonly "ArrayMagn": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
};
/**  Source: resources/movesense-api/meas/magn.yaml#/definitions/MagnInfo. */
export type MovesenseExpected_movesense_api_meas_magn_MagnInfo = {
    /** Available sample rates for magnetometer measurement. */
    readonly "SampleRates": readonly (number)[];
    /** Available scales for magnetometer measurement. For example scale value 400 means the range is -400...+400 µT (microtesla). */
    readonly "Scale": readonly (number)[];
};
/**  Source: resources/movesense-api/meas/magn.yaml#/definitions/MagnConfig. */
export type MovesenseExpected_movesense_api_meas_magn_MagnConfig = {
    /** Magnetometer scale. For example if set 400 the range is -400...+400 µT (microtesla). Native uint16. */
    readonly "Scale": number;
};
/**  Source: resources/movesense-api/meas/magn.yaml#/definitions/MagnData. */
export type MovesenseExpected_movesense_api_meas_magn_MagnData = {
    /** Local timestamp of first measured data. Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
    /**  Unit: microtesla. */
    readonly "ArrayMagn": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
};
/**  Source: resources/movesense-api/meas/temp.yaml#/definitions/TempInfo. */
export type MovesenseExpected_movesense_api_meas_temp_TempInfo = {
    /** Minimum supported temperature measurement Native int32. Unit: kelvin. */
    readonly "Min": number;
    /** Maximum supported temperature measurement Native int32. Unit: kelvin. */
    readonly "Max": number;
    /** Accuracy of the measurement within the supported range (-Accuracy - +Accuracy). Native float. Unit: kelvin. */
    readonly "Accuracy": number;
};
/**  Source: resources/movesense-api/meas/temp.yaml#/definitions/TemperatureValue. */
export type MovesenseExpected_movesense_api_meas_temp_TemperatureValue = {
    /** Local timestamp of the measurement Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
    /** Temperature measurement Native float. Unit: kelvin. */
    readonly "Measurement": number;
};
/**  Source: resources/movesense-api/mem/datalogger.yaml#/definitions/DataLoggerConfig. */
export type MovesenseExpected_movesense_api_mem_datalogger_DataLoggerConfig = {
    /** Array of structs containing wb-paths to the subscription of data to log. */
    readonly "dataEntries": MovesenseExpected_movesense_api_mem_datalogger_DataEntryArray;
};
/**  Source: resources/movesense-api/mem/datalogger.yaml#/definitions/DataEntryArray. */
export type MovesenseExpected_movesense_api_mem_datalogger_DataEntryArray = {
    /**  */
    readonly "dataEntry": readonly (MovesenseExpected_movesense_api_mem_datalogger_DataEntry)[];
};
/**  Source: resources/movesense-api/mem/datalogger.yaml#/definitions/DataEntry. */
export type MovesenseExpected_movesense_api_mem_datalogger_DataEntry = {
    /**  */
    readonly "path": string;
};
/** State of the DataLogger component. Source: resources/movesense-api/mem/datalogger.yaml#/definitions/DataLoggerState. */
export type MovesenseExpected_movesense_api_mem_datalogger_DataLoggerState = 1 | 2 | 3;
/**  Source: resources/movesense-api/mem/logbook.yaml#/definitions/LogEntries. */
export type MovesenseExpected_movesense_api_mem_logbook_LogEntries = {
    /** Zero or more log entries describing log contents. Zero entries are received if log iteration has completed. */
    readonly "elements": readonly (MovesenseExpected_movesense_api_mem_logbook_LogEntry)[];
};
/**  Source: resources/movesense-api/mem/logbook.yaml#/definitions/LogEntry. */
export type MovesenseExpected_movesense_api_mem_logbook_LogEntry = {
    /** Id of the log entry. Native uint32. */
    readonly "Id": number;
    /** Timestamp of last modification to entry in seconds after 0:00 Jan 1st 1970 (UTC) without leap seconds. Native uint32. */
    readonly "ModificationTimestamp": number;
    /**  Native uint64. */
    readonly "Size"?: bigint;
};
/**  Source: resources/movesense-api/mem/logbook.yaml#/definitions/LogDataNotification. */
export type MovesenseExpected_movesense_api_mem_logbook_LogDataNotification = {
    /** Offset of this data from beginning of the log. Native uint32. */
    readonly "offset": number;
    /** The bytes of data starting from offset. */
    readonly "bytes": readonly (number)[];
};
/**  Source: resources/movesense-api/misc/calibration.yaml#/definitions/CalibrationSequence. */
export type MovesenseExpected_movesense_api_misc_calibration_CalibrationSequence = {
    /**  */
    readonly "vector": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
};
/** ID associated to the physical gear. When no external gear is connected to the Movesense device, the GearId is 0. Source: resources/movesense-api/misc/gear.yaml#/definitions/GearId. */
export type MovesenseExpected_movesense_api_misc_gear_GearId = bigint;
/**  Source: resources/movesense-api/misc/manufacturing.yaml#/definitions/ProductData. */
export type MovesenseExpected_movesense_api_misc_manufacturing_ProductData = {
    /** Original manufacturer of the device */
    readonly "manufacturerName": string;
    /** Product name from PLM/Plasma */
    readonly "productName": string;
    /** NG SW variant name */
    readonly "variant": string;
    /** Product design from PLM/Plasma */
    readonly "design"?: string;
    /** Identifier defining which SW firmware can be installed on the device. This ID together with the variant name is used to check/fetch the latest FW. Different PCBAs which can run the same Firmware version have the same HwCompatibilityId. */
    readonly "hwCompatibilityId": string;
    /** Globally unique serial number */
    readonly "serial": string;
    /**  */
    readonly "pcbaSerial": string;
    /** Identifier for the HW configuration. Everytime there are changes in componets/PCB, this ID is updated. In Suunto case, the format is varying number of <letter, number> pairs. */
    readonly "hw": string;
    /** Array of structs containing pairs of address type identifier and address. */
    readonly "addressInfo"?: readonly (MovesenseExpected_movesense_api_types_AddressInfo)[];
};
/**  Source: resources/movesense-api/misc/manufacturing.yaml#/definitions/CalibrationData. */
export type MovesenseExpected_movesense_api_misc_manufacturing_CalibrationData = {
    /**  */
    readonly "acc_matrix"?: MovesenseExpected_movesense_api_misc_manufacturing_CalibrationMatrix;
    /**  */
    readonly "acc_bias"?: MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D;
    /**  */
    readonly "gyro_matrix"?: MovesenseExpected_movesense_api_misc_manufacturing_CalibrationMatrix;
    /**  */
    readonly "magn_matrix"?: MovesenseExpected_movesense_api_misc_manufacturing_CalibrationMatrix;
    /**  */
    readonly "magn_bias"?: MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D;
};
/**  Source: resources/movesense-api/misc/manufacturing.yaml#/definitions/CalibrationMatrix. */
export type MovesenseExpected_movesense_api_misc_manufacturing_CalibrationMatrix = {
    /**  */
    readonly "data": readonly (MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D)[];
};
/**  Source: resources/movesense-api/misc/manufacturing.yaml#/definitions/StepsDone. */
export type MovesenseExpected_movesense_api_misc_manufacturing_StepsDone = {
    /**  */
    readonly "steps": readonly (MovesenseExpected_movesense_api_misc_manufacturing_Step)[];
};
/**  Source: resources/movesense-api/misc/manufacturing.yaml#/definitions/Step. */
export type MovesenseExpected_movesense_api_misc_manufacturing_Step = {
    /**  Native uint8. */
    readonly "stepNum": number;
};
/**  Source: resources/movesense-api/system/debug.yaml#/definitions/DebugMessageConfig. */
export type MovesenseExpected_movesense_api_system_debug_DebugMessageConfig = {
    /** Show system messages. */
    readonly "SystemMessages"?: boolean;
    /** Show user messages. */
    readonly "UserMessages"?: boolean;
};
/**  Source: resources/movesense-api/system/debug.yaml#/definitions/DebugLevel. */
export type MovesenseExpected_movesense_api_system_debug_DebugLevel = 0 | 1 | 2 | 3 | 4;
/**  Source: resources/movesense-api/system/debug.yaml#/definitions/DebugMessage. */
export type MovesenseExpected_movesense_api_system_debug_DebugMessage = {
    /** Continuously (even over reset) incrementing Id number Native uint32. */
    readonly "Id"?: number;
    /** Local timestamp in seconds since epoch 1.1.1970 (UTC). Native uint32. Unit: millisecond. */
    readonly "Timestamp": number;
    /**  */
    readonly "Level": MovesenseExpected_movesense_api_system_debug_DebugLevel;
    /** Tag of the message. */
    readonly "Tag": string;
    /** Debug message. */
    readonly "Message": string;
};
/**  Source: resources/movesense-api/system/debug.yaml#/definitions/DebugLogQuery. */
export type MovesenseExpected_movesense_api_system_debug_DebugLogQuery = {
    /** Id defining the range of debug messages (messages with Id less or equal are selected). To get all DebugMessages in the buffer, query again with smallest returned Id-1 Native uint32. */
    readonly "Id": number;
    /** (Optional) Timestamp defining the range of debug messages (messages with older timestamps are selected). Do note that timestamp resets to 0 in a sensor reset. Native uint32. Unit: millisecond. */
    readonly "Timestamp"?: number;
    /** Maximum number of messages to return. Native uint16. */
    readonly "Count"?: number;
};
/**  Source: resources/movesense-api/system/debug.yaml#/definitions/DebugLogConfig. */
export type MovesenseExpected_movesense_api_system_debug_DebugLogConfig = {
    /** Minimal level of debug messages to be saved in log. */
    readonly "MinimalLevel": MovesenseExpected_movesense_api_system_debug_DebugLevel;
};
/**  Source: resources/movesense-api/system/debug.yaml#/definitions/DebugLogResult. */
export type MovesenseExpected_movesense_api_system_debug_DebugLogResult = {
    /** List of debug messages. */
    readonly "Messages": readonly (MovesenseExpected_movesense_api_system_debug_DebugMessage)[];
};
/**  Source: resources/movesense-api/system/debug.yaml#/definitions/ResetReason. */
export type MovesenseExpected_movesense_api_system_debug_ResetReason = {
    /**  Native uint32. */
    readonly "RawValue": number;
    /**  */
    readonly "EnumValue": MovesenseExpected_movesense_api_types_ResetReasonEnum;
    /**  */
    readonly "StrValue"?: string;
};
/**  Source: resources/movesense-api/system/debug.yaml#/definitions/FaultInfo. */
export type MovesenseExpected_movesense_api_system_debug_FaultInfo = {
    /**  Native uint32. */
    readonly "HFSR": number;
    /**  Native uint32. */
    readonly "CFSR": number;
    /**  Native uint32. */
    readonly "MMFAR": number;
    /**  Native uint32. */
    readonly "BFAR": number;
    /**  Native uint32. */
    readonly "R0": number;
    /**  Native uint32. */
    readonly "R1": number;
    /**  Native uint32. */
    readonly "R2": number;
    /**  Native uint32. */
    readonly "R3": number;
    /**  Native uint32. */
    readonly "R12": number;
    /**  Native uint32. */
    readonly "LR": number;
    /**  Native uint32. */
    readonly "PC": number;
    /**  Native uint32. */
    readonly "PSR": number;
};
/**  Source: resources/movesense-api/system/energy.yaml#/definitions/Energy. */
export type MovesenseExpected_movesense_api_system_energy_Energy = {
    /** Available charge level in percent 0...100% Native uint8. Unit: percent. */
    readonly "Percent": number;
    /** Battery charge level in millivolts. Native uint16. Unit: mV. */
    readonly "MilliVoltages"?: number;
    /** Battery internal resistance in ohms. Native uint8. */
    readonly "InternalResistance"?: number;
};
/**  Source: resources/movesense-api/system/memory.yaml#/definitions/Memory. */
export type MovesenseExpected_movesense_api_system_memory_Memory = {
    /** Available memory size in bytes Native uint64. */
    readonly "Size": bigint;
    /** Free memory in bytes Native uint64. */
    readonly "Free": bigint;
    /** Used memory in bytes Native uint64. */
    readonly "Used"?: bigint;
    /** Lowest memory observed in bytes during current run, if applicable Native uint64. */
    readonly "LowestFree"?: bigint;
    /** Results of an internal memory sufficiency test, if applicable */
    readonly "SufficiencyTestResult"?: MovesenseExpected_movesense_api_system_memory_MemorySufficiencyTestResult;
};
/**  Source: resources/movesense-api/system/memory.yaml#/definitions/MemorySufficiencyTestResult. */
export type MovesenseExpected_movesense_api_system_memory_MemorySufficiencyTestResult = 0 | 1 | 2;
/**  Source: resources/movesense-api/system/mode.yaml#/definitions/SystemMode. */
export type MovesenseExpected_movesense_api_system_mode_SystemMode = 0 | 1 | 2 | 3 | 4 | 5 | 10 | 11 | 12;
/**  Source: resources/movesense-api/system/mode.yaml#/definitions/SystemModeStatus. */
export type MovesenseExpected_movesense_api_system_mode_SystemModeStatus = {
    /**  */
    readonly "current": MovesenseExpected_movesense_api_system_mode_SystemMode;
    /**  */
    readonly "next"?: MovesenseExpected_movesense_api_system_mode_SystemMode;
};
/**  Source: resources/movesense-api/system/states.yaml#/definitions/StateId. */
export type MovesenseExpected_movesense_api_system_states_StateId = 0 | 1 | 2 | 3 | 4 | 5;
/**  Source: resources/movesense-api/system/states.yaml#/definitions/State. */
export type MovesenseExpected_movesense_api_system_states_State = number;
/**  Source: resources/movesense-api/system/states.yaml#/definitions/StateChange. */
export type MovesenseExpected_movesense_api_system_states_StateChange = {
    /**  */
    readonly "Timestamp": MovesenseExpected_movesense_api_types_TimestampFromStartup;
    /**  */
    readonly "StateId": MovesenseExpected_movesense_api_system_states_StateId;
    /**  */
    readonly "NewState": MovesenseExpected_movesense_api_system_states_State;
};
/**  Source: resources/movesense-api/time.yaml#/definitions/DetailedTime. */
export type MovesenseExpected_movesense_api_time_DetailedTime = {
    /** UTC time of the device, number of microseconds since epoch 1.1.1970 (UTC). Native int64. */
    readonly "utcTime": bigint;
    /** Local time of the device, milliseconds since device reset. Native uint32. Unit: millisecond. */
    readonly "relativeTime": number;
    /** Tick rate of the device clock in ticks per second (Hz). This specifies the real resolution of the device clock. Native uint32. Unit: hertz. */
    readonly "tickRate": number;
    /** The nominal accuracy of the device clock in parts per million (ppm). The actual accuracy depends on many things (device temperature, vibration environment etc.). Native uint32. */
    readonly "accuracy"?: number;
};
/**  Source: resources/movesense-api/time.yaml#/definitions/TimeSync. */
export type MovesenseExpected_movesense_api_time_TimeSync = {
    /** UTC time of the device, number of microseconds since epoch 1.1.1970 (UTC). Native int64. */
    readonly "utcTime": bigint;
    /** Local time of the device, milliseconds since device reset. Native uint32. Unit: millisecond. */
    readonly "relativeTime": number;
};
/**  Source: resources/movesense-api/types.yaml#/definitions/VersionInfoArray. */
export type MovesenseExpected_movesense_api_types_VersionInfoArray = {
    /**  */
    readonly "versionInfo": readonly (MovesenseExpected_movesense_api_types_VersionInfo)[];
};
/**  Source: resources/movesense-api/types.yaml#/definitions/VersionInfo. */
export type MovesenseExpected_movesense_api_types_VersionInfo = {
    /**  */
    readonly "name": string;
    /**  */
    readonly "version": string;
};
/**  Source: resources/movesense-api/types.yaml#/definitions/AddressInfo. */
export type MovesenseExpected_movesense_api_types_AddressInfo = {
    /** Address type (BLE, WIFI) */
    readonly "name": string;
    /** Address value */
    readonly "address": string;
};
/**  Source: resources/movesense-api/types.yaml#/definitions/HRData. */
export type MovesenseExpected_movesense_api_types_HRData = {
    /** Heart rate value that is averaged and filtered and presented in bpm. Invalid heart rate is presented by 0.0f. Native float. Unit: bpm. */
    readonly "average": number;
    /** RR-interval returns all the intervals in milliseconds. By default, single rr-interval value is returned after each heart beat. */
    readonly "rrData": readonly (number)[];
};
/** Milliseconds since the startup (e.g. like reset or so). Source: resources/movesense-api/types.yaml#/definitions/TimestampFromStartup. */
export type MovesenseExpected_movesense_api_types_TimestampFromStartup = bigint;
/** IEEE 802 48-bit device MAC address Source: resources/movesense-api/types.yaml#/definitions/MacAddress48. */
export type MovesenseExpected_movesense_api_types_MacAddress48 = string;
/**  Source: resources/movesense-api/types.yaml#/definitions/ResetReasonEnum. */
export type MovesenseExpected_movesense_api_types_ResetReasonEnum = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
/**  Source: resources/movesense-api/ui/ind.yaml#/definitions/VisualIndState. */
export type MovesenseExpected_movesense_api_ui_ind_VisualIndState = {
    /**  */
    readonly "state": MovesenseExpected_movesense_api_ui_ind_VisualIndType;
};
/**  Source: resources/movesense-api/ui/ind.yaml#/definitions/VisualIndType. */
export type MovesenseExpected_movesense_api_ui_ind_VisualIndType = 0 | 1 | 2;
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/ByteStream. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_ByteStream = unknown;
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/Date. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_Date = {
    /**  Native uint16. */
    readonly "year": number;
    /**  Native uint8. */
    readonly "month": number;
    /**  Native uint8. */
    readonly "day": number;
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/DateTime. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_DateTime = {
    /**  */
    readonly "date": MovesenseExpected_whiteboard_builtinTypes_builtinTypes_Date;
    /**  */
    readonly "time": MovesenseExpected_whiteboard_builtinTypes_builtinTypes_Time;
    /**  Native int8. */
    readonly "timeZone": number;
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/Time. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_Time = {
    /**  Native uint8. */
    readonly "hour": number;
    /**  Native uint8. */
    readonly "minute": number;
    /**  Native uint8. */
    readonly "second": number;
    /**  Native uint16. */
    readonly "us100": number;
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/Timestamp. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_Timestamp = {
    /**  Native int64. */
    readonly "value": bigint;
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/IntVector2D. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_IntVector2D = {
    /**  Native int32. */
    readonly "x": number;
    /**  Native int32. */
    readonly "y": number;
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/FloatVector2D. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector2D = {
    /**  Native float. */
    readonly "x": number;
    /**  Native float. */
    readonly "y": number;
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/IntVector3D. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_IntVector3D = {
    /**  Native int32. */
    readonly "x": number;
    /**  Native int32. */
    readonly "y": number;
    /**  Native int32. */
    readonly "z": number;
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/FloatVector3D. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_FloatVector3D = {
    /**  Native float. */
    readonly "x": number;
    /**  Native float. */
    readonly "y": number;
    /**  Native float. */
    readonly "z": number;
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/ListOfBytes. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_ListOfBytes = {
    /**  */
    readonly "items": readonly (number)[];
};
/**  Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/ListOfStrings. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_ListOfStrings = {
    /**  */
    readonly "items": readonly (string)[];
};
/** Type for elastic binary transport parameters and return values (do not use in any other purpose) Source: resources/whiteboard/builtinTypes/builtinTypes.yaml#/definitions/BinaryData. */
export type MovesenseExpected_whiteboard_builtinTypes_builtinTypes_BinaryData = {
    /**  */
    readonly "items": readonly (number)[];
    /** Reserved for internal use Native uint32. */
    readonly "totalLength"?: number;
};
/** Published response contracts. These are resource-specification types, not arbitrary executable HTTP endpoints. */
export interface MovesenseExpectedResponses {
    /** Subscribe to reserve the 1-wire bus. If you need to send commands that are composed of many write-read pairs the bus must be reserved so that the bus is not powered down between commands. */
    readonly "POST /Comm/1Wire/Subscription": {
        readonly status: "x-notification";
        readonly data: bigint;
    };
    /** Unsubscribe to free the the 1-wire bus. */
    readonly "DELETE /Comm/1Wire/Subscription": unknown;
    /** Read the list of connected 1-Wire devices */
    readonly "GET /Comm/1Wire/Peers": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_1wire_OWPeerList;
    };
    /** Send a command to 1-wire device indicated by ConnHandle. Returns the data */
    readonly "PUT /Comm/1Wire/Peers/{ConnHandle}": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_1wire_OWCommandResult;
    };
    /** Read the local BLE MAC address. */
    readonly "GET /Comm/Ble/Addr": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_types_MacAddress48;
    };
    /** Read the device BLE configuration */
    readonly "GET /Comm/Ble/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_BleConfig;
    };
    /** Set new BLE configuration */
    readonly "PUT /Comm/Ble/Config": unknown;
    /** Start advertising. */
    readonly "POST /Comm/Ble/Adv": unknown;
    /** Get the advertising state. */
    readonly "GET /Comm/Ble/Adv": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_AdvState;
    };
    /** Stop advertising. */
    readonly "DELETE /Comm/Ble/Adv": unknown;
    /** Read the current advertisement settings. MAY return the AdvSettings without the AdvPacket & ScanRespPacket properties. */
    readonly "GET /Comm/Ble/Adv/Settings": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_AdvSettings;
    };
    /** Define new advertisement settings. Can be changed while advertising which resets the timeout. Note: these settings are restored to default after reset Note: if AdvPacket or ScanRespPacket are not set, uses previously set or default */
    readonly "PUT /Comm/Ble/Adv/Settings": unknown;
    /** Request a change in preferred connection parameters for any new connections */
    readonly "PUT /Comm/Ble/ConnParams": unknown;
    /** Read the list of connected BLE peers */
    readonly "GET /Comm/Ble/Peers": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_PeerList;
    };
    /** Subscribe to changes in the connected BLE peers. */
    readonly "POST /Comm/Ble/Peers/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_comm_ble_PeerChange;
    };
    /** Unsubscribe from changes in the connected BLE peers. */
    readonly "DELETE /Comm/Ble/Peers/Subscription": unknown;
    /** Disconnect the connection specified by "ConnHandle" */
    readonly "DELETE /Comm/Ble/Peers/{ConnHandle}": unknown;
    /** Get the current connection parameters. Note: min & max_conn_interval will be the same value */
    readonly "GET /Comm/Ble/Peers/{ConnHandle}/Params": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_ConnParams;
    };
    /** Request a change in connection parameters. Actual parameters can be later checked with the GET */
    readonly "PUT /Comm/Ble/Peers/{ConnHandle}/Params": unknown;
    /** Get the current BLE configuration. */
    readonly "GET /Comm/Ble/Peers/{ConnHandle}/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_ConnConfig;
    };
    /** Request a change in BLE configuration. Actual parameters can be later checked with the GET. If a value is not set, that configuration stays the same. Actual values may differ from those requested. */
    readonly "PUT /Comm/Ble/Peers/{ConnHandle}/Config": unknown;
    /** Read the list of bonded BLE devices */
    readonly "GET /Comm/Ble/Security/Bonds": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_BondList;
    };
    /**  */
    readonly "DELETE /Comm/Ble/Security/Bonds": unknown;
    /** Sets new pincode to authorise new bondings */
    readonly "PUT /Comm/Ble/Security/Pin": unknown;
    /** Turns of pin validation and enable just works pairing */
    readonly "DELETE /Comm/Ble/Security/Pin": unknown;
    /** Request a change bonding policy */
    readonly "PUT /Comm/Ble/Security/Settings": unknown;
    /** Read the current bonding settings */
    readonly "GET /Comm/Ble/Security/Settings": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_BondingSettings;
    };
    /** Subscribe to receive scan results */
    readonly "POST /Comm/Ble/Scan/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_comm_ble_ScanResult;
    };
    /** Unsubscribe from changes in the connected BLE peers. */
    readonly "DELETE /Comm/Ble/Scan/Subscription": unknown;
    /** Read the list of enabled GATT services. */
    readonly "GET /Comm/Ble/GattSvc": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_gattsvc_GattSvcList;
    };
    /** Add & enable a new GATT service */
    readonly "POST /Comm/Ble/GattSvc": {
        readonly status: 201;
        readonly data: MovesenseExpected_movesense_api_comm_ble_gattsvc_GattSvcHandle;
    };
    /** Get information of the gatt service */
    readonly "GET /Comm/Ble/GattSvc/{SvcHandle}": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_gattsvc_GattSvc;
    };
    /** Remove given GATT service */
    readonly "DELETE /Comm/Ble/GattSvc/{SvcHandle}": unknown;
    /** Get the current value of the characteristic. */
    readonly "GET /Comm/Ble/GattSvc/{SvcHandle}/{CharHandle}": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_comm_ble_gattsvc_Characteristic;
    };
    /** Write a new value to characteristic. */
    readonly "PUT /Comm/Ble/GattSvc/{SvcHandle}/{CharHandle}": unknown;
    /** Subscribe to characteristic changes. */
    readonly "POST /Comm/Ble/GattSvc/{SvcHandle}/{CharHandle}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_comm_ble_gattsvc_Characteristic;
    };
    /** Unsubscribe from characteristic changes. */
    readonly "DELETE /Comm/Ble/GattSvc/{SvcHandle}/{CharHandle}/Subscription": unknown;
    /** Returns the DS24L65 state. */
    readonly "GET /Component/DS24L65/Active": {
        readonly status: 200;
        readonly data: boolean;
    };
    /** Activate / deactivate the DS24L65 chip. */
    readonly "PUT /Component/DS24L65/Active": unknown;
    /** Perform scan on 1-Wire bus and return number of connected devices */
    readonly "GET /Component/DS24L65/Scan": {
        readonly status: 200;
        readonly data: number;
    };
    /** Return ID of a single device */
    readonly "GET /Component/DS24L65/ReadROM": {
        readonly status: 200;
        readonly data: bigint;
    };
    /** Executes a command(s) on the DS24L65. */
    readonly "PUT /Component/DS24L65/Command": unknown;
    /** Returns the contents of the register. */
    readonly "GET /Component/DS24L65/Register": {
        readonly status: 200;
        readonly data: number;
    };
    /** Writes value to the defined register */
    readonly "PUT /Component/DS24L65/Register": unknown;
    /** Read user memory contents. */
    readonly "GET /Component/DS24L65/UserMemory": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_ds24l65_EEprom64ByteArray;
    };
    /** Means to write data to non-volatile user memory (64 bytes). */
    readonly "PUT /Component/DS24L65/UserMemory": unknown;
    /** Read data from the given EEPROM memory location */
    readonly "GET /Component/Eeprom/{EepromIndex}": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_eeprom_EepromData;
    };
    /** Means to write to the selected EEPROM. */
    readonly "PUT /Component/Eeprom/{EepromIndex}": unknown;
    /** Read the selected EEPROM chip information. EepromIndex is the # of the chip starting from 0. */
    readonly "GET /Component/Eeprom/{EepromIndex}/Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_eeprom_EepromInfo;
    };
    /** Means to change the state of the LED. TODO: DEPRECATE NOTE: Use /Component/Leds/{index} instead (has also color) */
    readonly "PUT /Component/Led": unknown;
    /** Get leds in the system and their state (on/off & possible color). */
    readonly "GET /Component/Leds": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_led_Leds;
    };
    /** Get state of the specific led (on/off & possible color). */
    readonly "GET /Component/Leds/{LedIndex}": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_led_LedState;
    };
    /** Write new state (on/off & color) for specific led. */
    readonly "PUT /Component/Leds/{LedIndex}": unknown;
    /** Get the active wake-up trigger state */
    readonly "GET /Component/LSM6DS3/WakeUp": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_lsm6ds3_WakeUpState;
    };
    /**  */
    readonly "PUT /Component/LSM6DS3/WakeUp": unknown;
    /** Get the current tap parameters */
    readonly "GET /Component/LSM6DS3/TapParams": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_lsm6ds3_TapParams;
    };
    /**  */
    readonly "PUT /Component/LSM6DS3/TapParams": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_lsm6ds3_TapParams;
    };
    /** Setting to disable / re-enable /Meas/HR resource directly from MAX3000x chip. Used by ECGRR module that wants to override with better implementation */
    readonly "PUT /Component/MAX3000x/HeartRateData": unknown;
    /** Subscription to inter-beat interval data (R-R). */
    readonly "POST /Component/MAX3000x/HeartRateData/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_types_HRData;
    };
    /** Unsubscribe heartrate / R-R data stream */
    readonly "DELETE /Component/MAX3000x/HeartRateData/Subscription": unknown;
    /** Get the active wake-up trigger state */
    readonly "GET /Component/MAX3000x/WakeUp": {
        readonly status: 200;
        readonly data: number;
    };
    /**  */
    readonly "PUT /Component/MAX3000x/WakeUp": unknown;
    /** Get available versions of the MAX chip */
    readonly "GET /Component/MAX3000x/Version": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_types_VersionInfoArray;
    };
    /** Get the defined register value */
    readonly "GET /Component/MAX3000x/Register": {
        readonly status: 200;
        readonly data: number;
    };
    /** Write to the defined register */
    readonly "PUT /Component/MAX3000x/Register": unknown;
    /** Sets the Tx power level. Needs to be done before the test. */
    readonly "PUT /Component/Nrf52/Test/TxPow": {
        readonly status: 400;
        readonly data: number;
    };
    /** Get the currently active test mode */
    readonly "GET /Component/Nrf52/Test/Mode": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_component_nrf52_TestMode;
    };
    /** Sets the desired BLE test mode */
    readonly "PUT /Component/Nrf52/Test/Mode": {
        readonly status: 400;
        readonly data: number;
    };
    /** Query for device information. */
    readonly "GET /Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_info_DeviceInfo;
    };
    /** Query for app information. */
    readonly "GET /Info/App": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_info_AppInfo;
    };
    /** Get supported sample rates and ranges. */
    readonly "GET /Meas/Acc/Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_acc_AccInfo;
    };
    /** Get current linear acceleration measurement configuration. */
    readonly "GET /Meas/Acc/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_acc_AccConfig;
    };
    /** Set linear acceleration measurement configuration. */
    readonly "PUT /Meas/Acc/Config": unknown;
    /** Subscribe to periodic linear acceleration measurements. */
    readonly "POST /Meas/Acc/{SampleRate}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_acc_AccData;
    };
    /** Unsubscribe from periodic linear acceleration values. */
    readonly "DELETE /Meas/Acc/{SampleRate}/Subscription": unknown;
    /** Get the ECG measurement settings */
    readonly "GET /Meas/ECG/Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_ecg_ECGInfo;
    };
    /** Get current ECG configuration. */
    readonly "GET /Meas/ECG/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_ecg_ECGConfig;
    };
    /** Set ECG configuration. */
    readonly "PUT /Meas/ECG/Config": unknown;
    /** Subscription to ECG data. */
    readonly "POST /Meas/ECG/{RequiredSampleRate}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_ecg_ECGData;
    };
    /** Unsubscribe ECG data stream */
    readonly "DELETE /Meas/ECG/{RequiredSampleRate}/Subscription": unknown;
    /** Subscription to ECG data. */
    readonly "POST /Meas/ECG/{RequiredSampleRate}/mV/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_ecg_ECGDataVoltage;
    };
    /** Unsubscribe ECG data stream */
    readonly "DELETE /Meas/ECG/{RequiredSampleRate}/mV/Subscription": unknown;
    /** Get supported sample rates and ranges. */
    readonly "GET /Meas/Gyro/Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_gyro_GyroInfo;
    };
    /** Get current gyroscope measurement configuration. */
    readonly "GET /Meas/Gyro/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_gyro_GyroConfig;
    };
    /** Set current gyroscope measurement configuration. */
    readonly "PUT /Meas/Gyro/Config": unknown;
    /** Subscribe to periodic gyroscope measurements. */
    readonly "POST /Meas/Gyro/{SampleRate}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_gyro_GyroData;
    };
    /** Unsubscribe from periodic gyroscope values. */
    readonly "DELETE /Meas/Gyro/{SampleRate}/Subscription": unknown;
    /** Get the supported HR range and accuracy */
    readonly "GET /Meas/HR/Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_hr_HRInfo;
    };
    /** Combined subscription to average HR and R-R data. */
    readonly "POST /Meas/HR/Subscription": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_types_HRData;
    } | {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_types_HRData;
    };
    /** Unsubscribe heartrate / R-R data stream */
    readonly "DELETE /Meas/HR/Subscription": unknown;
    /** Get supported sample rates and ranges. */
    readonly "GET /Meas/IMU/Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_imu_IMUInfo;
    };
    /** Get current IMU measurement configuration. Note: There is no PUT, individual sensors have their own /Config PUT's (/Meas/Acc/Config, /Meas/Gyro/Config, /Meas/Magn/Config) */
    readonly "GET /Meas/IMU/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_imu_IMUConfig;
    };
    /** Subscribe to periodic 9-axis IMU measurements. */
    readonly "POST /Meas/IMU9/{SampleRate}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_imu_IMU9Data;
    };
    /** Unsubscribe from periodic 9-axis IMU values. */
    readonly "DELETE /Meas/IMU9/{SampleRate}/Subscription": unknown;
    /** Subscribe to periodic 6-axis IMU measurements (Acc + Gyro). */
    readonly "POST /Meas/IMU6/{SampleRate}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_imu_IMU6Data;
    };
    /** Unsubscribe from periodic 6-axis IMU values. */
    readonly "DELETE /Meas/IMU6/{SampleRate}/Subscription": unknown;
    /** Subscribe to periodic 6-axis (with magnetometer) IMU measurements. */
    readonly "POST /Meas/IMU6m/{SampleRate}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_imu_IMU6MData;
    };
    /** Unsubscribe from periodic 6-axis (with magnetometer) values. */
    readonly "DELETE /Meas/IMU6m/{SampleRate}/Subscription": unknown;
    /** Get info about the magnetometer. */
    readonly "GET /Meas/Magn/Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_magn_MagnInfo;
    };
    /** Get magnetometer configuration. */
    readonly "GET /Meas/Magn/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_magn_MagnConfig;
    };
    /** Set magnetometer configuration. */
    readonly "PUT /Meas/Magn/Config": unknown;
    /** Subscribe to periodic magnetometer measurements. */
    readonly "POST /Meas/Magn/{SampleRate}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_magn_MagnData;
    };
    /** Unsubscribe from periodic linear acceleration values. */
    readonly "DELETE /Meas/Magn/{SampleRate}/Subscription": unknown;
    /** Get the supported temperature range and accuracy */
    readonly "GET /Meas/Temp/Info": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_temp_TempInfo;
    };
    /** Get the current temperature value in Kelvins */
    readonly "GET /Meas/Temp": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_meas_temp_TemperatureValue;
    };
    /** Subscribe to temperature readings. Notification is sent every time the temperature changes (maximally once per second). */
    readonly "POST /Meas/Temp/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_meas_temp_TemperatureValue;
    };
    /** Cancel the subscription */
    readonly "DELETE /Meas/Temp/Subscription": unknown;
    /** Reads config from DataLogger. */
    readonly "GET /Mem/DataLogger/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_mem_datalogger_DataLoggerConfig;
    };
    /** Writes new DataLogger config to device. */
    readonly "PUT /Mem/DataLogger/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_mem_datalogger_DataLoggerConfig;
    };
    /** Reads current DataLogger state. */
    readonly "GET /Mem/DataLogger/State": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_mem_datalogger_DataLoggerState;
    };
    /** Changes DataLogger to a new state. */
    readonly "PUT /Mem/DataLogger/State": unknown;
    /** Flush the DataLogger state (RAM-buffers etc.) to storage */
    readonly "POST /Mem/DataLogger/State": unknown;
    /** Returns number of current amount of subscribers. */
    readonly "GET /Mem/Logbook/Logging": {
        readonly status: 200;
        readonly data: number;
    };
    /** Subscribes the client and opens new log file if client is the first subscriber. */
    readonly "POST /Mem/Logbook/Logging/Subscription": {
        readonly status: "x-notification";
        readonly data: number;
    };
    /** Unsubscribes the client and closes open log file if amount of subscribers is zero. */
    readonly "DELETE /Mem/Logbook/Logging/Subscription": unknown;
    /** Is log open (Note: Not implemented in all devices) */
    readonly "GET /Mem/Logbook/IsOpen": {
        readonly status: 200;
        readonly data: boolean;
    };
    /** Is log open (Note: Not implemented in all devices) */
    readonly "POST /Mem/Logbook/IsOpen/Subscription": {
        readonly status: 200;
        readonly data: boolean;
    } | {
        readonly status: "x-notification";
        readonly data: boolean;
    };
    /** Unsubscribes */
    readonly "DELETE /Mem/Logbook/IsOpen/Subscription": unknown;
    /** Is periodic logging stopped because not enough log space left */
    readonly "GET /Mem/Logbook/IsFull": {
        readonly status: 200;
        readonly data: boolean;
    };
    /** Is periodic logging stopped because not enough log space left */
    readonly "POST /Mem/Logbook/IsFull/Subscription": {
        readonly status: "x-notification";
        readonly data: boolean;
    };
    /** Unsubscribes */
    readonly "DELETE /Mem/Logbook/IsFull/Subscription": unknown;
    /** List Log contents. */
    readonly "GET /Mem/Logbook/Entries": {
        readonly status: 100;
        readonly data: MovesenseExpected_movesense_api_mem_logbook_LogEntries;
    } | {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_mem_logbook_LogEntries;
    };
    /** Create a new log entry resource (increment log Id). Returns the new log Id Note: actual time that entry appears in /Logbook/Entries depends on the implementation (e.g. Movesense sensor it only happens when log has data) */
    readonly "POST /Mem/Logbook/Entries": {
        readonly status: 201;
        readonly data: number;
    };
    /** Deletes the content of the whole Logbook. */
    readonly "DELETE /Mem/Logbook/Entries": unknown;
    /** Deletes the individual log from the Logbook. (Note: Not implemented in all devices) */
    readonly "DELETE /Mem/Logbook/byId/{LogId}": unknown;
    /** Read training log descriptors and stream the descriptor file. */
    readonly "GET /Mem/Logbook/byId/{LogId}/Descriptors": {
        readonly status: 100;
        readonly data: MovesenseExpected_whiteboard_builtinTypes_builtinTypes_ByteStream;
    } | {
        readonly status: 200;
        readonly data: MovesenseExpected_whiteboard_builtinTypes_builtinTypes_ByteStream;
    };
    /** Read SBEM data from a log entry and stream it. The SBEM data may be either be uncompressed or compressed with Heatshrink. Uncompressed data can be detected by FOURCC 'SBEM' at beginning of data. */
    readonly "GET /Mem/Logbook/byId/{LogId}/Data": {
        readonly status: 100;
        readonly data: MovesenseExpected_whiteboard_builtinTypes_builtinTypes_ByteStream;
    } | {
        readonly status: 200;
        readonly data: MovesenseExpected_whiteboard_builtinTypes_builtinTypes_ByteStream;
    };
    /** Subscribe to flow of log data (improved speed). The end of log data is indicated with multiple notifications with empty array. Client SHOULD unsubscribe when empty packet is received or after small timeout without updates. If there is an error fetching the data packet, the last packet before empty datapacket contains offset 0xFFFFFFFF and error code in the first two bytes of the data (int16 little endian). */
    readonly "POST /Mem/Logbook/byId/{LogId}/Data/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_mem_logbook_LogDataNotification;
    };
    /** Unsubscribe from log data transfer. */
    readonly "DELETE /Mem/Logbook/byId/{LogId}/Data/Subscription": unknown;
    /** Set calibration mode */
    readonly "PUT /Misc/Calibration/Mode": unknown;
    /** Set the local calibration references. Initial sequence start position is (0,0,1). */
    readonly "PUT /Misc/Calibration/References": unknown;
    /** Set the calibration sequence (tilt or magnetic field depending on the set mode) */
    readonly "PUT /Misc/Calibration/Sequence": unknown;
    /** Set the calibration state. Used in modes 1 and 2 by the calibrator to tell the device. In mode 3 the device itself changes the state. Responses may take time (especially for the SEQUENCE_DONE) and hence the set timeouts may need tuning. */
    readonly "PUT /Misc/Calibration/State": unknown;
    /** Get the current calibration state */
    readonly "GET /Misc/Calibration/State": {
        readonly status: 200;
        readonly data: number;
    };
    /** Get the ID associated to the physical gear (Movesense smart connector) which the Movesense device is connected to. */
    readonly "GET /Misc/Gear/Id": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_misc_gear_GearId;
    };
    /** Subscription to Gear ID. Notification triggered when Movesense device is connected to or disconnected from an extenal gear with unique ID. On disconnection GearID returned is 0. */
    readonly "POST /Misc/Gear/Id/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_misc_gear_GearId;
    };
    /** Unsubscribe to Gear ID */
    readonly "DELETE /Misc/Gear/Id/Subscription": unknown;
    /** Writing common product data into non-volatile memory. This can only be done once. */
    readonly "POST /Misc/Manufacturing/ProductData": unknown;
    /** Read product related manufacturing data from the non-volatile memory. */
    readonly "GET /Misc/Manufacturing/ProductData": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_misc_manufacturing_ProductData;
    };
    /** Delete the existing product data. Note: this can only be done in Factory Calibration Mode */
    readonly "DELETE /Misc/Manufacturing/ProductData": unknown;
    /** Writing manufacturing time calculated calibration data. Note: this can be done in one or multiple steps (e.g. for each sensor). POST used because PATCH not yet supported. This is used in both cases: 1. Individual calibration (device measures & calculates & writes the data itself - see /Misc/Calibration ) 2. Patch calibration data (ready made data is written by the external calibrator) */
    readonly "POST /Misc/Manufacturing/CalibrationData": unknown;
    /** Read manufacturing time created calibration data from the non-volatile memory. */
    readonly "GET /Misc/Manufacturing/CalibrationData": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_misc_manufacturing_CalibrationData;
    };
    /** Delete the existing calibration data. Note: this can only be done in Factory Calibration Mode */
    readonly "DELETE /Misc/Manufacturing/CalibrationData": unknown;
    /** Compensation data for the battery effect of the magnetometer. */
    readonly "POST /Misc/Manufacturing/BatteryCorrection": unknown;
    /** Read battery effect correction data. */
    readonly "GET /Misc/Manufacturing/BatteryCorrection": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_misc_manufacturing_CalibrationMatrix;
    };
    /** Delete the existing battery effect correction data. Note: this can only be done in Factory Calibration Mode */
    readonly "DELETE /Misc/Manufacturing/BatteryCorrection": unknown;
    /** Internally kept manufacturing process related steps / state. */
    readonly "POST /Misc/Manufacturing/Step": unknown;
    /** Get the manufacturing steps that are already carried out */
    readonly "GET /Misc/Manufacturing/Step": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_misc_manufacturing_StepsDone;
    };
    /** Delete a specific step. This is needed in case certain step needs to be redo. Note: this can only be done in Factory Calibration Mode */
    readonly "DELETE /Misc/Manufacturing/Step": unknown;
    /** Get the last reset reason. */
    readonly "GET /System/ResetReason": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_debug_ResetReason;
    };
    /** Get info on last system fault. */
    readonly "GET /System/LastFault": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_debug_FaultInfo;
    };
    /** Get current messages configuration. */
    readonly "GET /System/Debug/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_debug_DebugMessageConfig;
    };
    /** Set message configuration. */
    readonly "PUT /System/Debug/Config": unknown;
    /** Subscribe device's debug output stream. */
    readonly "POST /System/Debug/{Level}/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_system_debug_DebugMessage;
    };
    /** Unsubscribe from device's debug output stream. */
    readonly "DELETE /System/Debug/{Level}/Subscription": unknown;
    /** Get debug messages from a non-volatile storage. */
    readonly "GET /System/Debug/Log": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_debug_DebugLogResult;
    };
    /** Get current log configuration. */
    readonly "GET /System/Debug/Log/Config": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_debug_DebugLogConfig;
    };
    /** Set log configuration. */
    readonly "PUT /System/Debug/Log/Config": unknown;
    /** Get estimated battery charge level. */
    readonly "GET /System/Energy/Level": {
        readonly status: 200;
        readonly data: number;
    };
    /** Subscribe to energy charge level change notifications. */
    readonly "POST /System/Energy/Level/Subscription": {
        readonly status: "x-notification";
        readonly data: number;
    };
    /** Unsubscribe from energy level change notifications. */
    readonly "DELETE /System/Energy/Level/Subscription": unknown;
    /** Get energy level. */
    readonly "GET /System/Energy": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_energy_Energy;
    };
    /** Get information about heap. */
    readonly "GET /System/Memory/Heap": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_memory_Memory;
    };
    /** Get current and optional next system mode. Next mode will be reported if a mode change request is active. */
    readonly "GET /System/Mode": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_mode_SystemModeStatus;
    };
    /** Request a system mode switch into the given mode. Mode switch (if any) will cause a controlled shutdown sequence to be run in the system before the final target mode is reached. Note that target modes cannot always be reached during the mode switch. In this case, the system will switch into the most suitable mode (which is likely to be SystemFailure). */
    readonly "PUT /System/Mode": unknown;
    /** Gets the UART state */
    readonly "GET /System/Settings/UartOn": {
        readonly status: 200;
        readonly data: boolean;
    };
    /** Sets the UART state after reset */
    readonly "PUT /System/Settings/UartOn": unknown;
    /** Orders the device to issue PowerOff after the next reset/boot-up. This setting automatically set to FALSE after the next reset/boot-up. */
    readonly "PUT /System/Settings/PowerOffAfterReset": unknown;
    /** Get the current state of specific system state. */
    readonly "GET /System/States/{StateId}": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_states_State;
    };
    /** Subscribe listening specific state changes. If 'StateId' is given as parameter, then only that specific state changes are listened. If no parameter is given, then all the system states and their changes are listened. NOTE! Device might not implement all the system states. Hence if given 'StateId' is not implemented by the device, 501 is returned. */
    readonly "POST /System/States/{StateId}/Subscription": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_system_states_StateChange;
    } | {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_system_states_StateChange;
    };
    /** Unsubscribe listening system state(s). */
    readonly "DELETE /System/States/{StateId}/Subscription": unknown;
    /** Gets current time in number of microseconds since epoch 1.1.1970 (UTC). If not explicitly set, contains time 2015-01-01 0:00 or earlier depending on the implementation. */
    readonly "GET /Time": {
        readonly status: 200;
        readonly data: bigint;
    };
    /** Sets current time in number of microseconds since epoch 1.1.1970 (UTC). */
    readonly "PUT /Time": unknown;
    /** Subscription to the device time. Notifications are given every second. */
    readonly "POST /Time/Subscription": {
        readonly status: "x-notification";
        readonly data: bigint;
    };
    /** Unsubscribes an active subscription. */
    readonly "DELETE /Time/Subscription": unknown;
    /** Gets all current time related info in one go. This enables knowledge of RelativeTime and UTC time at the same instance, which is needed in multisensor use cases. */
    readonly "GET /Time/Detailed": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_time_DetailedTime;
    };
    /** Subscription to the device and UTC time difference. Notifications are given when mapping changes (PUT /Time). */
    readonly "POST /Time/Detailed/Subscription": {
        readonly status: "x-notification";
        readonly data: MovesenseExpected_movesense_api_time_TimeSync;
    };
    /** Unsubscribes an active subscription. */
    readonly "DELETE /Time/Detailed/Subscription": unknown;
    /** Get the state of the visual indication */
    readonly "GET /Ui/Ind/Visual": {
        readonly status: 200;
        readonly data: MovesenseExpected_movesense_api_ui_ind_VisualIndState;
    };
    /** Set the state of the visual indication */
    readonly "PUT /Ui/Ind/Visual": unknown;
}
/** Published parameter contracts for native/Whiteboard implementations. GSP supports only its ten specified commands. */
export interface MovesenseExpectedRequests {
    /** Subscribe to reserve the 1-wire bus. If you need to send commands that are composed of many write-read pairs the bus must be reserved so that the bus is not powered down between commands. */
    readonly "POST /Comm/1Wire/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribe to free the the 1-wire bus. */
    readonly "DELETE /Comm/1Wire/Subscription": Readonly<Record<string, never>>;
    /** Read the list of connected 1-Wire devices */
    readonly "GET /Comm/1Wire/Peers": Readonly<Record<string, never>>;
    /** Send a command to 1-wire device indicated by ConnHandle. Returns the data */
    readonly "PUT /Comm/1Wire/Peers/{ConnHandle}": {
        readonly path: {
            readonly "ConnHandle": number;
        };
        readonly query: {
            readonly "command": MovesenseExpected_movesense_api_comm_1wire_OWCommand;
        };
    };
    /** Read the local BLE MAC address. */
    readonly "GET /Comm/Ble/Addr": Readonly<Record<string, never>>;
    /** Read the device BLE configuration */
    readonly "GET /Comm/Ble/Config": Readonly<Record<string, never>>;
    /** Set new BLE configuration */
    readonly "PUT /Comm/Ble/Config": {
        readonly body: {
            readonly "newConfig": MovesenseExpected_movesense_api_comm_ble_BleConfig;
        };
    };
    /** Start advertising. */
    readonly "POST /Comm/Ble/Adv": {
        readonly body: {
            readonly "data"?: MovesenseExpected_movesense_api_comm_ble_AdvParams;
        };
    };
    /** Get the advertising state. */
    readonly "GET /Comm/Ble/Adv": Readonly<Record<string, never>>;
    /** Stop advertising. */
    readonly "DELETE /Comm/Ble/Adv": Readonly<Record<string, never>>;
    /** Read the current advertisement settings. MAY return the AdvSettings without the AdvPacket & ScanRespPacket properties. */
    readonly "GET /Comm/Ble/Adv/Settings": Readonly<Record<string, never>>;
    /** Define new advertisement settings. Can be changed while advertising which resets the timeout. Note: these settings are restored to default after reset Note: if AdvPacket or ScanRespPacket are not set, uses previously set or default */
    readonly "PUT /Comm/Ble/Adv/Settings": {
        readonly body: {
            readonly "newSettings": MovesenseExpected_movesense_api_comm_ble_AdvSettings;
        };
    };
    /** Request a change in preferred connection parameters for any new connections */
    readonly "PUT /Comm/Ble/ConnParams": {
        readonly body: {
            readonly "params": MovesenseExpected_movesense_api_comm_ble_ConnParams;
        };
    };
    /** Read the list of connected BLE peers */
    readonly "GET /Comm/Ble/Peers": Readonly<Record<string, never>>;
    /** Subscribe to changes in the connected BLE peers. */
    readonly "POST /Comm/Ble/Peers/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribe from changes in the connected BLE peers. */
    readonly "DELETE /Comm/Ble/Peers/Subscription": Readonly<Record<string, never>>;
    /** Disconnect the connection specified by "ConnHandle" */
    readonly "DELETE /Comm/Ble/Peers/{ConnHandle}": {
        readonly path: {
            readonly "ConnHandle": number;
        };
    };
    /** Get the current connection parameters. Note: min & max_conn_interval will be the same value */
    readonly "GET /Comm/Ble/Peers/{ConnHandle}/Params": {
        readonly path: {
            readonly "ConnHandle": number;
        };
    };
    /** Request a change in connection parameters. Actual parameters can be later checked with the GET */
    readonly "PUT /Comm/Ble/Peers/{ConnHandle}/Params": {
        readonly path: {
            readonly "ConnHandle": number;
        };
        readonly body: {
            readonly "params": MovesenseExpected_movesense_api_comm_ble_ConnParams;
        };
    };
    /** Get the current BLE configuration. */
    readonly "GET /Comm/Ble/Peers/{ConnHandle}/Config": {
        readonly path: {
            readonly "ConnHandle": number;
        };
    };
    /** Request a change in BLE configuration. Actual parameters can be later checked with the GET. If a value is not set, that configuration stays the same. Actual values may differ from those requested. */
    readonly "PUT /Comm/Ble/Peers/{ConnHandle}/Config": {
        readonly path: {
            readonly "ConnHandle": number;
        };
        readonly body: {
            readonly "config": MovesenseExpected_movesense_api_comm_ble_ConnConfig;
        };
    };
    /** Read the list of bonded BLE devices */
    readonly "GET /Comm/Ble/Security/Bonds": Readonly<Record<string, never>>;
    /**  */
    readonly "DELETE /Comm/Ble/Security/Bonds": {
        readonly body: {
            readonly "macAddr"?: MovesenseExpected_movesense_api_types_MacAddress48;
        };
    };
    /** Sets new pincode to authorise new bondings */
    readonly "PUT /Comm/Ble/Security/Pin": {
        readonly body: {
            readonly "pincode": string;
        };
    };
    /** Turns of pin validation and enable just works pairing */
    readonly "DELETE /Comm/Ble/Security/Pin": Readonly<Record<string, never>>;
    /** Request a change bonding policy */
    readonly "PUT /Comm/Ble/Security/Settings": {
        readonly body: {
            readonly "newSettings": MovesenseExpected_movesense_api_comm_ble_BondingSettings;
        };
    };
    /** Read the current bonding settings */
    readonly "GET /Comm/Ble/Security/Settings": Readonly<Record<string, never>>;
    /** Subscribe to receive scan results */
    readonly "POST /Comm/Ble/Scan/Subscription": {
        readonly body: {
            readonly "Params"?: MovesenseExpected_movesense_api_comm_ble_ScanParams;
        };
    };
    /** Unsubscribe from changes in the connected BLE peers. */
    readonly "DELETE /Comm/Ble/Scan/Subscription": Readonly<Record<string, never>>;
    /** Read the list of enabled GATT services. */
    readonly "GET /Comm/Ble/GattSvc": Readonly<Record<string, never>>;
    /** Add & enable a new GATT service */
    readonly "POST /Comm/Ble/GattSvc": {
        readonly body: {
            readonly "data": MovesenseExpected_movesense_api_comm_ble_gattsvc_GattSvc;
        };
    };
    /** Get information of the gatt service */
    readonly "GET /Comm/Ble/GattSvc/{SvcHandle}": {
        readonly path: {
            readonly "SvcHandle": number;
        };
    };
    /** Remove given GATT service */
    readonly "DELETE /Comm/Ble/GattSvc/{SvcHandle}": {
        readonly path: {
            readonly "SvcHandle": number;
        };
    };
    /** Get the current value of the characteristic. */
    readonly "GET /Comm/Ble/GattSvc/{SvcHandle}/{CharHandle}": Readonly<Record<string, never>>;
    /** Write a new value to characteristic. */
    readonly "PUT /Comm/Ble/GattSvc/{SvcHandle}/{CharHandle}": {
        readonly query: {
            readonly "value": MovesenseExpected_movesense_api_comm_ble_gattsvc_Characteristic;
        };
    };
    /** Subscribe to characteristic changes. */
    readonly "POST /Comm/Ble/GattSvc/{SvcHandle}/{CharHandle}/Subscription": {
        readonly path: {
            readonly "SvcHandle": number; /**  */
            readonly "CharHandle": number;
        };
    };
    /** Unsubscribe from characteristic changes. */
    readonly "DELETE /Comm/Ble/GattSvc/{SvcHandle}/{CharHandle}/Subscription": {
        readonly path: {
            readonly "SvcHandle": number; /**  */
            readonly "CharHandle": number;
        };
    };
    /** Returns the DS24L65 state. */
    readonly "GET /Component/DS24L65/Active": Readonly<Record<string, never>>;
    /** Activate / deactivate the DS24L65 chip. */
    readonly "PUT /Component/DS24L65/Active": {
        readonly query: {
            readonly "isActive": boolean;
        };
    };
    /** Perform scan on 1-Wire bus and return number of connected devices */
    readonly "GET /Component/DS24L65/Scan": Readonly<Record<string, never>>;
    /** Return ID of a single device */
    readonly "GET /Component/DS24L65/ReadROM": Readonly<Record<string, never>>;
    /** Executes a command(s) on the DS24L65. */
    readonly "PUT /Component/DS24L65/Command": {
        readonly body: {
            readonly "body": MovesenseExpected_movesense_api_component_ds24l65_CommandsObject;
        };
    };
    /** Returns the contents of the register. */
    readonly "GET /Component/DS24L65/Register": {
        readonly query: {
            readonly "address": number;
        };
    };
    /** Writes value to the defined register */
    readonly "PUT /Component/DS24L65/Register": {
        readonly query: {
            readonly "address": number; /**  */
            readonly "value": number;
        };
    };
    /** Read user memory contents. */
    readonly "GET /Component/DS24L65/UserMemory": Readonly<Record<string, never>>;
    /** Means to write data to non-volatile user memory (64 bytes). */
    readonly "PUT /Component/DS24L65/UserMemory": {
        readonly body: {
            readonly "body": MovesenseExpected_movesense_api_component_ds24l65_EEprom64ByteArray;
        };
    };
    /** Read data from the given EEPROM memory location */
    readonly "GET /Component/Eeprom/{EepromIndex}": {
        readonly path: {
            readonly "EepromIndex": number;
        };
        readonly query: {
            readonly "Addr": number; /** Number of bytes to be requested */
            readonly "Len": number;
        };
    };
    /** Means to write to the selected EEPROM. */
    readonly "PUT /Component/Eeprom/{EepromIndex}": {
        readonly path: {
            readonly "EepromIndex": number;
        };
        readonly query: {
            readonly "Addr": number; /** Data array to be stored in the memory */
            readonly "Data": MovesenseExpected_movesense_api_component_eeprom_EepromData;
        };
    };
    /** Read the selected EEPROM chip information. EepromIndex is the # of the chip starting from 0. */
    readonly "GET /Component/Eeprom/{EepromIndex}/Info": {
        readonly path: {
            readonly "EepromIndex": number;
        };
    };
    /** Means to change the state of the LED. TODO: DEPRECATE NOTE: Use /Component/Leds/{index} instead (has also color) */
    readonly "PUT /Component/Led": {
        readonly query: {
            readonly "isOn": boolean;
        };
    };
    /** Get leds in the system and their state (on/off & possible color). */
    readonly "GET /Component/Leds": Readonly<Record<string, never>>;
    /** Get state of the specific led (on/off & possible color). */
    readonly "GET /Component/Leds/{LedIndex}": {
        readonly path: {
            readonly "LedIndex": number;
        };
    };
    /** Write new state (on/off & color) for specific led. */
    readonly "PUT /Component/Leds/{LedIndex}": {
        readonly path: {
            readonly "LedIndex": number;
        };
        readonly body: {
            readonly "LedState": MovesenseExpected_movesense_api_component_led_LedState;
        };
    };
    /** Get the active wake-up trigger state */
    readonly "GET /Component/LSM6DS3/WakeUp": Readonly<Record<string, never>>;
    /**  */
    readonly "PUT /Component/LSM6DS3/WakeUp": {
        readonly body: {
            readonly "newState": MovesenseExpected_movesense_api_component_lsm6ds3_WakeUpState;
        };
    };
    /** Get the current tap parameters */
    readonly "GET /Component/LSM6DS3/TapParams": Readonly<Record<string, never>>;
    /**  */
    readonly "PUT /Component/LSM6DS3/TapParams": {
        readonly body: {
            readonly "newParams": MovesenseExpected_movesense_api_component_lsm6ds3_TapParams;
        };
    };
    /** Setting to disable / re-enable /Meas/HR resource directly from MAX3000x chip. Used by ECGRR module that wants to override with better implementation */
    readonly "PUT /Component/MAX3000x/HeartRateData": {
        readonly body: {
            readonly "enabled": boolean;
        };
    };
    /** Subscription to inter-beat interval data (R-R). */
    readonly "POST /Component/MAX3000x/HeartRateData/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribe heartrate / R-R data stream */
    readonly "DELETE /Component/MAX3000x/HeartRateData/Subscription": Readonly<Record<string, never>>;
    /** Get the active wake-up trigger state */
    readonly "GET /Component/MAX3000x/WakeUp": Readonly<Record<string, never>>;
    /**  */
    readonly "PUT /Component/MAX3000x/WakeUp": {
        readonly body: {
            readonly "newState": number;
        };
    };
    /** Get available versions of the MAX chip */
    readonly "GET /Component/MAX3000x/Version": Readonly<Record<string, never>>;
    /** Get the defined register value */
    readonly "GET /Component/MAX3000x/Register": {
        readonly query: {
            readonly "addr": number;
        };
    };
    /** Write to the defined register */
    readonly "PUT /Component/MAX3000x/Register": {
        readonly query: {
            readonly "addr": number; /**  */
            readonly "value": number;
        };
    };
    /** Sets the Tx power level. Needs to be done before the test. */
    readonly "PUT /Component/Nrf52/Test/TxPow": {
        readonly body: {
            readonly "Level": MovesenseExpected_movesense_api_component_nrf52_TxPow;
        };
    };
    /** Get the currently active test mode */
    readonly "GET /Component/Nrf52/Test/Mode": Readonly<Record<string, never>>;
    /** Sets the desired BLE test mode */
    readonly "PUT /Component/Nrf52/Test/Mode": {
        readonly body: {
            readonly "mode": MovesenseExpected_movesense_api_component_nrf52_TestMode;
        };
    };
    /** Query for device information. */
    readonly "GET /Info": Readonly<Record<string, never>>;
    /** Query for app information. */
    readonly "GET /Info/App": Readonly<Record<string, never>>;
    /** Get supported sample rates and ranges. */
    readonly "GET /Meas/Acc/Info": Readonly<Record<string, never>>;
    /** Get current linear acceleration measurement configuration. */
    readonly "GET /Meas/Acc/Config": Readonly<Record<string, never>>;
    /** Set linear acceleration measurement configuration. */
    readonly "PUT /Meas/Acc/Config": {
        readonly body: {
            readonly "config": MovesenseExpected_movesense_api_meas_acc_AccConfig;
        };
    };
    /** Subscribe to periodic linear acceleration measurements. */
    readonly "POST /Meas/Acc/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Unsubscribe from periodic linear acceleration values. */
    readonly "DELETE /Meas/Acc/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Get the ECG measurement settings */
    readonly "GET /Meas/ECG/Info": Readonly<Record<string, never>>;
    /** Get current ECG configuration. */
    readonly "GET /Meas/ECG/Config": Readonly<Record<string, never>>;
    /** Set ECG configuration. */
    readonly "PUT /Meas/ECG/Config": {
        readonly body: {
            readonly "config": MovesenseExpected_movesense_api_meas_ecg_ECGConfig;
        };
    };
    /** Subscription to ECG data. */
    readonly "POST /Meas/ECG/{RequiredSampleRate}/Subscription": {
        readonly path: {
            readonly "RequiredSampleRate": number;
        };
    };
    /** Unsubscribe ECG data stream */
    readonly "DELETE /Meas/ECG/{RequiredSampleRate}/Subscription": {
        readonly path: {
            readonly "RequiredSampleRate": number;
        };
    };
    /** Subscription to ECG data. */
    readonly "POST /Meas/ECG/{RequiredSampleRate}/mV/Subscription": {
        readonly path: {
            readonly "RequiredSampleRate": number;
        };
    };
    /** Unsubscribe ECG data stream */
    readonly "DELETE /Meas/ECG/{RequiredSampleRate}/mV/Subscription": {
        readonly path: {
            readonly "RequiredSampleRate": number;
        };
    };
    /** Get supported sample rates and ranges. */
    readonly "GET /Meas/Gyro/Info": Readonly<Record<string, never>>;
    /** Get current gyroscope measurement configuration. */
    readonly "GET /Meas/Gyro/Config": Readonly<Record<string, never>>;
    /** Set current gyroscope measurement configuration. */
    readonly "PUT /Meas/Gyro/Config": {
        readonly body: {
            readonly "config": MovesenseExpected_movesense_api_meas_gyro_GyroConfig;
        };
    };
    /** Subscribe to periodic gyroscope measurements. */
    readonly "POST /Meas/Gyro/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Unsubscribe from periodic gyroscope values. */
    readonly "DELETE /Meas/Gyro/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Get the supported HR range and accuracy */
    readonly "GET /Meas/HR/Info": Readonly<Record<string, never>>;
    /** Combined subscription to average HR and R-R data. */
    readonly "POST /Meas/HR/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribe heartrate / R-R data stream */
    readonly "DELETE /Meas/HR/Subscription": Readonly<Record<string, never>>;
    /** Get supported sample rates and ranges. */
    readonly "GET /Meas/IMU/Info": Readonly<Record<string, never>>;
    /** Get current IMU measurement configuration. Note: There is no PUT, individual sensors have their own /Config PUT's (/Meas/Acc/Config, /Meas/Gyro/Config, /Meas/Magn/Config) */
    readonly "GET /Meas/IMU/Config": Readonly<Record<string, never>>;
    /** Subscribe to periodic 9-axis IMU measurements. */
    readonly "POST /Meas/IMU9/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Unsubscribe from periodic 9-axis IMU values. */
    readonly "DELETE /Meas/IMU9/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Subscribe to periodic 6-axis IMU measurements (Acc + Gyro). */
    readonly "POST /Meas/IMU6/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Unsubscribe from periodic 6-axis IMU values. */
    readonly "DELETE /Meas/IMU6/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Subscribe to periodic 6-axis (with magnetometer) IMU measurements. */
    readonly "POST /Meas/IMU6m/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Unsubscribe from periodic 6-axis (with magnetometer) values. */
    readonly "DELETE /Meas/IMU6m/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Get info about the magnetometer. */
    readonly "GET /Meas/Magn/Info": Readonly<Record<string, never>>;
    /** Get magnetometer configuration. */
    readonly "GET /Meas/Magn/Config": Readonly<Record<string, never>>;
    /** Set magnetometer configuration. */
    readonly "PUT /Meas/Magn/Config": {
        readonly body: {
            readonly "config": MovesenseExpected_movesense_api_meas_magn_MagnConfig;
        };
    };
    /** Subscribe to periodic magnetometer measurements. */
    readonly "POST /Meas/Magn/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Unsubscribe from periodic linear acceleration values. */
    readonly "DELETE /Meas/Magn/{SampleRate}/Subscription": {
        readonly path: {
            readonly "SampleRate": number;
        };
    };
    /** Get the supported temperature range and accuracy */
    readonly "GET /Meas/Temp/Info": Readonly<Record<string, never>>;
    /** Get the current temperature value in Kelvins */
    readonly "GET /Meas/Temp": Readonly<Record<string, never>>;
    /** Subscribe to temperature readings. Notification is sent every time the temperature changes (maximally once per second). */
    readonly "POST /Meas/Temp/Subscription": Readonly<Record<string, never>>;
    /** Cancel the subscription */
    readonly "DELETE /Meas/Temp/Subscription": Readonly<Record<string, never>>;
    /** Reads config from DataLogger. */
    readonly "GET /Mem/DataLogger/Config": Readonly<Record<string, never>>;
    /** Writes new DataLogger config to device. */
    readonly "PUT /Mem/DataLogger/Config": {
        readonly body: {
            readonly "config": MovesenseExpected_movesense_api_mem_datalogger_DataLoggerConfig;
        };
    };
    /** Reads current DataLogger state. */
    readonly "GET /Mem/DataLogger/State": Readonly<Record<string, never>>;
    /** Changes DataLogger to a new state. */
    readonly "PUT /Mem/DataLogger/State": {
        readonly body: {
            readonly "newState": MovesenseExpected_movesense_api_mem_datalogger_DataLoggerState;
        };
    };
    /** Flush the DataLogger state (RAM-buffers etc.) to storage */
    readonly "POST /Mem/DataLogger/State": Readonly<Record<string, never>>;
    /** Returns number of current amount of subscribers. */
    readonly "GET /Mem/Logbook/Logging": Readonly<Record<string, never>>;
    /** Subscribes the client and opens new log file if client is the first subscriber. */
    readonly "POST /Mem/Logbook/Logging/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribes the client and closes open log file if amount of subscribers is zero. */
    readonly "DELETE /Mem/Logbook/Logging/Subscription": Readonly<Record<string, never>>;
    /** Is log open (Note: Not implemented in all devices) */
    readonly "GET /Mem/Logbook/IsOpen": Readonly<Record<string, never>>;
    /** Is log open (Note: Not implemented in all devices) */
    readonly "POST /Mem/Logbook/IsOpen/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribes */
    readonly "DELETE /Mem/Logbook/IsOpen/Subscription": Readonly<Record<string, never>>;
    /** Is periodic logging stopped because not enough log space left */
    readonly "GET /Mem/Logbook/IsFull": Readonly<Record<string, never>>;
    /** Is periodic logging stopped because not enough log space left */
    readonly "POST /Mem/Logbook/IsFull/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribes */
    readonly "DELETE /Mem/Logbook/IsFull/Subscription": Readonly<Record<string, never>>;
    /** List Log contents. */
    readonly "GET /Mem/Logbook/Entries": {
        readonly query: {
            readonly "StartAfterId"?: number;
        };
    };
    /** Create a new log entry resource (increment log Id). Returns the new log Id Note: actual time that entry appears in /Logbook/Entries depends on the implementation (e.g. Movesense sensor it only happens when log has data) */
    readonly "POST /Mem/Logbook/Entries": Readonly<Record<string, never>>;
    /** Deletes the content of the whole Logbook. */
    readonly "DELETE /Mem/Logbook/Entries": Readonly<Record<string, never>>;
    /** Deletes the individual log from the Logbook. (Note: Not implemented in all devices) */
    readonly "DELETE /Mem/Logbook/byId/{LogId}": Readonly<Record<string, never>>;
    /** Read training log descriptors and stream the descriptor file. */
    readonly "GET /Mem/Logbook/byId/{LogId}/Descriptors": {
        readonly path: {
            readonly "LogId": number;
        };
        readonly query: {
            readonly "offset"?: number;
        };
    };
    /** Read SBEM data from a log entry and stream it. The SBEM data may be either be uncompressed or compressed with Heatshrink. Uncompressed data can be detected by FOURCC 'SBEM' at beginning of data. */
    readonly "GET /Mem/Logbook/byId/{LogId}/Data": {
        readonly path: {
            readonly "LogId": number;
        };
        readonly query: {
            readonly "offset"?: number;
        };
    };
    /** Subscribe to flow of log data (improved speed). The end of log data is indicated with multiple notifications with empty array. Client SHOULD unsubscribe when empty packet is received or after small timeout without updates. If there is an error fetching the data packet, the last packet before empty datapacket contains offset 0xFFFFFFFF and error code in the first two bytes of the data (int16 little endian). */
    readonly "POST /Mem/Logbook/byId/{LogId}/Data/Subscription": {
        readonly path: {
            readonly "LogId": number;
        };
    };
    /** Unsubscribe from log data transfer. */
    readonly "DELETE /Mem/Logbook/byId/{LogId}/Data/Subscription": {
        readonly path: {
            readonly "LogId": number;
        };
    };
    /** Set calibration mode */
    readonly "PUT /Misc/Calibration/Mode": {
        readonly query: {
            readonly "mode": number;
        };
    };
    /** Set the local calibration references. Initial sequence start position is (0,0,1). */
    readonly "PUT /Misc/Calibration/References": {
        readonly query: {
            readonly "gravity": number; /** Reference magnetic field during the sequence. Sequence steps are relative to this. */
            readonly "magneticField": number; /**  */
            readonly "aveSamplesAcceleration": number; /**  */
            readonly "aveSamplesMagneticField": number;
        };
    };
    /** Set the calibration sequence (tilt or magnetic field depending on the set mode) */
    readonly "PUT /Misc/Calibration/Sequence": {
        readonly body: {
            readonly "sequence": MovesenseExpected_movesense_api_misc_calibration_CalibrationSequence;
        };
    };
    /** Set the calibration state. Used in modes 1 and 2 by the calibrator to tell the device. In mode 3 the device itself changes the state. Responses may take time (especially for the SEQUENCE_DONE) and hence the set timeouts may need tuning. */
    readonly "PUT /Misc/Calibration/State": {
        readonly query: {
            readonly "state": number;
        };
    };
    /** Get the current calibration state */
    readonly "GET /Misc/Calibration/State": Readonly<Record<string, never>>;
    /** Get the ID associated to the physical gear (Movesense smart connector) which the Movesense device is connected to. */
    readonly "GET /Misc/Gear/Id": Readonly<Record<string, never>>;
    /** Subscription to Gear ID. Notification triggered when Movesense device is connected to or disconnected from an extenal gear with unique ID. On disconnection GearID returned is 0. */
    readonly "POST /Misc/Gear/Id/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribe to Gear ID */
    readonly "DELETE /Misc/Gear/Id/Subscription": Readonly<Record<string, never>>;
    /** Writing common product data into non-volatile memory. This can only be done once. */
    readonly "POST /Misc/Manufacturing/ProductData": {
        readonly body: {
            readonly "data": MovesenseExpected_movesense_api_misc_manufacturing_ProductData;
        };
    };
    /** Read product related manufacturing data from the non-volatile memory. */
    readonly "GET /Misc/Manufacturing/ProductData": Readonly<Record<string, never>>;
    /** Delete the existing product data. Note: this can only be done in Factory Calibration Mode */
    readonly "DELETE /Misc/Manufacturing/ProductData": Readonly<Record<string, never>>;
    /** Writing manufacturing time calculated calibration data. Note: this can be done in one or multiple steps (e.g. for each sensor). POST used because PATCH not yet supported. This is used in both cases: 1. Individual calibration (device measures & calculates & writes the data itself - see /Misc/Calibration ) 2. Patch calibration data (ready made data is written by the external calibrator) */
    readonly "POST /Misc/Manufacturing/CalibrationData": {
        readonly body: {
            readonly "data": MovesenseExpected_movesense_api_misc_manufacturing_CalibrationData;
        };
    };
    /** Read manufacturing time created calibration data from the non-volatile memory. */
    readonly "GET /Misc/Manufacturing/CalibrationData": Readonly<Record<string, never>>;
    /** Delete the existing calibration data. Note: this can only be done in Factory Calibration Mode */
    readonly "DELETE /Misc/Manufacturing/CalibrationData": Readonly<Record<string, never>>;
    /** Compensation data for the battery effect of the magnetometer. */
    readonly "POST /Misc/Manufacturing/BatteryCorrection": {
        readonly body: {
            readonly "data": MovesenseExpected_movesense_api_misc_manufacturing_CalibrationMatrix;
        };
    };
    /** Read battery effect correction data. */
    readonly "GET /Misc/Manufacturing/BatteryCorrection": Readonly<Record<string, never>>;
    /** Delete the existing battery effect correction data. Note: this can only be done in Factory Calibration Mode */
    readonly "DELETE /Misc/Manufacturing/BatteryCorrection": Readonly<Record<string, never>>;
    /** Internally kept manufacturing process related steps / state. */
    readonly "POST /Misc/Manufacturing/Step": {
        readonly body: {
            readonly "step": number;
        };
    };
    /** Get the manufacturing steps that are already carried out */
    readonly "GET /Misc/Manufacturing/Step": Readonly<Record<string, never>>;
    /** Delete a specific step. This is needed in case certain step needs to be redo. Note: this can only be done in Factory Calibration Mode */
    readonly "DELETE /Misc/Manufacturing/Step": {
        readonly body: {
            readonly "step": number;
        };
    };
    /** Get the last reset reason. */
    readonly "GET /System/ResetReason": Readonly<Record<string, never>>;
    /** Get info on last system fault. */
    readonly "GET /System/LastFault": Readonly<Record<string, never>>;
    /** Get current messages configuration. */
    readonly "GET /System/Debug/Config": Readonly<Record<string, never>>;
    /** Set message configuration. */
    readonly "PUT /System/Debug/Config": {
        readonly body: {
            readonly "config": MovesenseExpected_movesense_api_system_debug_DebugMessageConfig;
        };
    };
    /** Subscribe device's debug output stream. */
    readonly "POST /System/Debug/{Level}/Subscription": {
        readonly path: {
            readonly "Level": MovesenseExpected_movesense_api_system_debug_DebugLevel;
        };
    };
    /** Unsubscribe from device's debug output stream. */
    readonly "DELETE /System/Debug/{Level}/Subscription": {
        readonly path: {
            readonly "Level": MovesenseExpected_movesense_api_system_debug_DebugLevel;
        };
    };
    /** Get debug messages from a non-volatile storage. */
    readonly "GET /System/Debug/Log": {
        readonly body: {
            readonly "params": MovesenseExpected_movesense_api_system_debug_DebugLogQuery;
        };
    };
    /** Get current log configuration. */
    readonly "GET /System/Debug/Log/Config": Readonly<Record<string, never>>;
    /** Set log configuration. */
    readonly "PUT /System/Debug/Log/Config": {
        readonly body: {
            readonly "config": MovesenseExpected_movesense_api_system_debug_DebugLogConfig;
        };
    };
    /** Get estimated battery charge level. */
    readonly "GET /System/Energy/Level": Readonly<Record<string, never>>;
    /** Subscribe to energy charge level change notifications. */
    readonly "POST /System/Energy/Level/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribe from energy level change notifications. */
    readonly "DELETE /System/Energy/Level/Subscription": Readonly<Record<string, never>>;
    /** Get energy level. */
    readonly "GET /System/Energy": Readonly<Record<string, never>>;
    /** Get information about heap. */
    readonly "GET /System/Memory/Heap": Readonly<Record<string, never>>;
    /** Get current and optional next system mode. Next mode will be reported if a mode change request is active. */
    readonly "GET /System/Mode": Readonly<Record<string, never>>;
    /** Request a system mode switch into the given mode. Mode switch (if any) will cause a controlled shutdown sequence to be run in the system before the final target mode is reached. Note that target modes cannot always be reached during the mode switch. In this case, the system will switch into the most suitable mode (which is likely to be SystemFailure). */
    readonly "PUT /System/Mode": {
        readonly body: {
            readonly "NewState": MovesenseExpected_movesense_api_system_mode_SystemMode;
        };
    };
    /** Gets the UART state */
    readonly "GET /System/Settings/UartOn": Readonly<Record<string, never>>;
    /** Sets the UART state after reset */
    readonly "PUT /System/Settings/UartOn": {
        readonly query: {
            readonly "State": boolean;
        };
    };
    /** Orders the device to issue PowerOff after the next reset/boot-up. This setting automatically set to FALSE after the next reset/boot-up. */
    readonly "PUT /System/Settings/PowerOffAfterReset": {
        readonly query: {
            readonly "State": boolean;
        };
    };
    /** Get the current state of specific system state. */
    readonly "GET /System/States/{StateId}": {
        readonly path: {
            readonly "StateId": number;
        };
    };
    /** Subscribe listening specific state changes. If 'StateId' is given as parameter, then only that specific state changes are listened. If no parameter is given, then all the system states and their changes are listened. NOTE! Device might not implement all the system states. Hence if given 'StateId' is not implemented by the device, 501 is returned. */
    readonly "POST /System/States/{StateId}/Subscription": {
        readonly path: {
            readonly "StateId": number;
        };
    };
    /** Unsubscribe listening system state(s). */
    readonly "DELETE /System/States/{StateId}/Subscription": {
        readonly path: {
            readonly "StateId": number;
        };
    };
    /** Gets current time in number of microseconds since epoch 1.1.1970 (UTC). If not explicitly set, contains time 2015-01-01 0:00 or earlier depending on the implementation. */
    readonly "GET /Time": Readonly<Record<string, never>>;
    /** Sets current time in number of microseconds since epoch 1.1.1970 (UTC). */
    readonly "PUT /Time": {
        readonly query: {
            readonly "value": bigint;
        };
    };
    /** Subscription to the device time. Notifications are given every second. */
    readonly "POST /Time/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribes an active subscription. */
    readonly "DELETE /Time/Subscription": Readonly<Record<string, never>>;
    /** Gets all current time related info in one go. This enables knowledge of RelativeTime and UTC time at the same instance, which is needed in multisensor use cases. */
    readonly "GET /Time/Detailed": Readonly<Record<string, never>>;
    /** Subscription to the device and UTC time difference. Notifications are given when mapping changes (PUT /Time). */
    readonly "POST /Time/Detailed/Subscription": Readonly<Record<string, never>>;
    /** Unsubscribes an active subscription. */
    readonly "DELETE /Time/Detailed/Subscription": Readonly<Record<string, never>>;
    /** Get the state of the visual indication */
    readonly "GET /Ui/Ind/Visual": Readonly<Record<string, never>>;
    /** Set the state of the visual indication */
    readonly "PUT /Ui/Ind/Visual": {
        readonly body: {
            readonly "newState": MovesenseExpected_movesense_api_ui_ind_VisualIndType;
        };
    };
}
