export declare const novintFalconContract: {
    readonly profile: "libnifalcon-f7c727aa-novint-sdk";
    readonly commit: "f7c727aa24403ea10dc1507d7d396eeb7d55564a";
    readonly declaredVersion: readonly [1, 0, 2];
    readonly wire: {
        readonly packetBytes: 16;
        readonly start: 60;
        readonly end: 62;
        readonly nibbleOffset: 65;
        readonly nibbleOrder: "least-significant-first";
        readonly encoderCount: 3;
        readonly encoderBits: 16;
        readonly signed: true;
        readonly statusIndex: 13;
        readonly gripMask: 15;
        readonly homingMask: 7;
        readonly unknownIndex: 14;
        readonly commandHomingBit: 1;
        readonly commandLedMask: 14;
        readonly commandReservedByte14: 65;
    };
    readonly usb: {
        readonly vendorId: 1027;
        readonly productId: 52040;
        readonly interface: 0;
        readonly inputEndpoint: 129;
        readonly outputEndpoint: 2;
        readonly selectedReadPacketBytes: 64;
        readonly statusBytes: 2;
        readonly ftd2xxNormalBaud: 1456312;
        readonly libusbNormalDivisor: 2;
    };
    readonly enums: {
        readonly FalconDevice: {
            readonly FALCON_DEVICE_NO_COMM_SET: 1000;
            readonly FALCON_DEVICE_NO_FIRMWARE_SET: 1001;
            readonly FALCON_DEVICE_NO_KINEMATIC_SET: 1002;
            readonly FALCON_DEVICE_NO_GRIP_SET: 1003;
            readonly FALCON_DEVICE_NO_FIRMWARE_LOADED: 1004;
            readonly FALCON_DEVICE_FIRMWARE_NOT_VALID: 1005;
            readonly FALCON_DEVICE_FIRMWARE_CHECKSUM_MISMATCH: 1006;
            readonly FALCON_LOOP_FIRMWARE: 1;
            readonly FALCON_LOOP_KINEMATIC: 2;
            readonly FALCON_LOOP_GRIP: 4;
        };
        readonly FalconComm: {
            readonly FALCON_COMM_DEVICE_ERROR: 2000;
            readonly FALCON_COMM_NOT_INITIALIZED: 2001;
            readonly FALCON_COMM_DEVICE_NOT_FOUND_ERROR: 2002;
            readonly FALCON_COMM_DEVICE_NOT_VALID_ERROR: 2003;
            readonly FALCON_COMM_DEVICE_INDEX_OUT_OF_RANGE_ERROR: 2004;
            readonly FALCON_COMM_FIRMWARE_NOT_FOUND_ERROR: 2005;
            readonly FALCON_COMM_WRITE_ERROR: 2006;
            readonly FALCON_COMM_READ_ERROR: 2007;
        };
        readonly FalconFirmware: {
            readonly GREEN_LED: 2;
            readonly BLUE_LED: 4;
            readonly RED_LED: 8;
            readonly ENCODER_1_HOMED: 1;
            readonly ENCODER_2_HOMED: 2;
            readonly ENCODER_3_HOMED: 4;
            readonly FALCON_FIRMWARE_NO_COMM_SET: 3000;
            readonly FALCON_FIRMWARE_NO_FIRMWARE_SET: 3001;
            readonly FALCON_FIRMWARE_NO_FIRMWARE_LOADED: 3002;
            readonly FALCON_FIRMWARE_FILE_NOT_VALID: 3003;
            readonly FALCON_FIRMWARE_CHECKSUM_MISMATCH: 3004;
        };
        readonly FalconGripFourButton: {
            readonly BUTTON_1: 1;
            readonly BUTTON_2: 2;
            readonly BUTTON_3: 4;
            readonly BUTTON_4: 8;
            readonly PLUS_BUTTON: 1;
            readonly FORWARD_BUTTON: 2;
            readonly CENTER_BUTTON: 4;
            readonly MINUS_BUTTON: 8;
        };
    };
    readonly effects: {
        readonly "FalconFirmware.constructor": {
            readonly returns: "constructor";
            readonly effect: "Initializes forces/encoders to zero and homing mode false,but does not explicitly initialize LED or reported-homing members. Set outgoing state explicitly and do not publish pre-reply observations.";
            readonly source: "src/core/FalconFirmware.cpp";
        };
        readonly "FalconDevice.open": {
            readonly returns: "bool";
            readonly effect: "Opens/resets selected native USB/FTDI device and firmware request state;index is not a stable identity.";
            readonly source: "src/core/FalconDevice.cpp";
        };
        readonly "FalconDevice.close": {
            readonly returns: "void";
            readonly effect: "Delegates comm close and resets request state;does not acknowledge motor zero or check delegated bool.";
            readonly source: "src/core/FalconDevice.cpp";
        };
        readonly "FalconCommFTD2XX.close": {
            readonly returns: "bool";
            readonly effect: "Clears its open flag and calls FT_Close without inspecting the returned driver status;bool alone is not a checked native release acknowledgement.";
            readonly source: "src/comm/FalconCommFTD2XX.cpp";
        };
        readonly "FalconDevice.runIOLoop": {
            readonly returns: "bool";
            readonly effect: "May compute/set force commands before I/O. Firmware runIOLoop is evaluated even when FALCON_LOOP_FIRMWARE flag is absent.";
            readonly source: "src/core/FalconDevice.cpp";
        };
        readonly "FalconFirmware.isFirmwareLoaded": {
            readonly returns: "bool";
            readonly effect: "Active probe:up to10 groups of100 I/O attempts,not a read-only cached property.";
            readonly source: "src/core/FalconFirmware.cpp";
        };
        readonly "FalconFirmware.resetFirmwareState": {
            readonly returns: "void";
            readonly effect: "Only clears m_hasWritten;does not zero forces,LEDs,homing or all cached measurements.";
            readonly source: "include/falcon/core/FalconFirmware.h";
        };
        readonly "FalconFirmware.loadFirmware": {
            readonly returns: "bool";
            readonly effect: "Changes firmware/normal communication modes and writes firmware blocks;external firmware and deployment terms required.";
            readonly source: "src/core/FalconFirmware.cpp";
        };
        readonly "FalconFirmwareNovintSDK.runIOLoop": {
            readonly returns: "bool";
            readonly effect: "Polls,reads pending responses and writes a next16-byte motor/LED/homing command;false may mean no fresh reply yet.";
            readonly source: "src/firmware/FalconFirmwareNovintSDK.cpp";
        };
        readonly "FalconFirmwareNovintSDK.getRawReturn": {
            readonly returns: "std::string";
            readonly effect: "C-string conversion truncates at embedded NUL,including unknown byte14;not always the full raw16 bytes.";
            readonly source: "src/firmware/FalconFirmwareNovintSDK.cpp";
        };
        readonly "FalconDevice.getPosition": {
            readonly returns: "std::array<double,3>";
            readonly effect: "Cached kinematic state,initially zero;not an acquisition/freshness acknowledgement.";
            readonly source: "include/falcon/core/FalconDevice.h";
        };
        readonly "FalconKinematicStamper.getPosition": {
            readonly returns: "bool";
            readonly effect: "Software-derived Cartesian meters;requires explicit geometry/origin/homing validity,not a direct wire field.";
            readonly source: "include/falcon/kinematic/FalconKinematicStamper.h";
        };
        readonly "FalconDeviceThread.startThread": {
            readonly returns: "void";
            readonly effect: "Example runs an unpaced native loop;shared bool/position accesses have no observed mutex/atomic synchronization.";
            readonly source: "src/util/FalconDeviceThread.cpp";
        };
    };
};
