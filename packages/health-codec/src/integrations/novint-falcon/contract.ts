// Generated reviewed facts only;not a C++ ABI binding or hardware executor.
const freeze=<T>(value:T):T=>{if(value&&typeof value==='object'){for(const v of Object.values(value))freeze(v);Object.freeze(value);}return value;};
export const novintFalconContract=/* @__PURE__ */freeze({
  "profile": "libnifalcon-f7c727aa-novint-sdk",
  "commit": "f7c727aa24403ea10dc1507d7d396eeb7d55564a",
  "declaredVersion": [
    1,
    0,
    2
  ],
  "wire": {
    "packetBytes": 16,
    "start": 60,
    "end": 62,
    "nibbleOffset": 65,
    "nibbleOrder": "least-significant-first",
    "encoderCount": 3,
    "encoderBits": 16,
    "signed": true,
    "statusIndex": 13,
    "gripMask": 15,
    "homingMask": 7,
    "unknownIndex": 14,
    "commandHomingBit": 1,
    "commandLedMask": 14,
    "commandReservedByte14": 65
  },
  "usb": {
    "vendorId": 1027,
    "productId": 52040,
    "interface": 0,
    "inputEndpoint": 129,
    "outputEndpoint": 2,
    "selectedReadPacketBytes": 64,
    "statusBytes": 2,
    "ftd2xxNormalBaud": 1456312,
    "libusbNormalDivisor": 2
  },
  "enums": {
    "FalconDevice": {
      "FALCON_DEVICE_NO_COMM_SET": 1000,
      "FALCON_DEVICE_NO_FIRMWARE_SET": 1001,
      "FALCON_DEVICE_NO_KINEMATIC_SET": 1002,
      "FALCON_DEVICE_NO_GRIP_SET": 1003,
      "FALCON_DEVICE_NO_FIRMWARE_LOADED": 1004,
      "FALCON_DEVICE_FIRMWARE_NOT_VALID": 1005,
      "FALCON_DEVICE_FIRMWARE_CHECKSUM_MISMATCH": 1006,
      "FALCON_LOOP_FIRMWARE": 1,
      "FALCON_LOOP_KINEMATIC": 2,
      "FALCON_LOOP_GRIP": 4
    },
    "FalconComm": {
      "FALCON_COMM_DEVICE_ERROR": 2000,
      "FALCON_COMM_NOT_INITIALIZED": 2001,
      "FALCON_COMM_DEVICE_NOT_FOUND_ERROR": 2002,
      "FALCON_COMM_DEVICE_NOT_VALID_ERROR": 2003,
      "FALCON_COMM_DEVICE_INDEX_OUT_OF_RANGE_ERROR": 2004,
      "FALCON_COMM_FIRMWARE_NOT_FOUND_ERROR": 2005,
      "FALCON_COMM_WRITE_ERROR": 2006,
      "FALCON_COMM_READ_ERROR": 2007
    },
    "FalconFirmware": {
      "GREEN_LED": 2,
      "BLUE_LED": 4,
      "RED_LED": 8,
      "ENCODER_1_HOMED": 1,
      "ENCODER_2_HOMED": 2,
      "ENCODER_3_HOMED": 4,
      "FALCON_FIRMWARE_NO_COMM_SET": 3000,
      "FALCON_FIRMWARE_NO_FIRMWARE_SET": 3001,
      "FALCON_FIRMWARE_NO_FIRMWARE_LOADED": 3002,
      "FALCON_FIRMWARE_FILE_NOT_VALID": 3003,
      "FALCON_FIRMWARE_CHECKSUM_MISMATCH": 3004
    },
    "FalconGripFourButton": {
      "BUTTON_1": 1,
      "BUTTON_2": 2,
      "BUTTON_3": 4,
      "BUTTON_4": 8,
      "PLUS_BUTTON": 1,
      "FORWARD_BUTTON": 2,
      "CENTER_BUTTON": 4,
      "MINUS_BUTTON": 8
    }
  },
  "effects": {
    "FalconFirmware.constructor": {
      "returns": "constructor",
      "effect": "Initializes forces/encoders to zero and homing mode false,but does not explicitly initialize LED or reported-homing members. Set outgoing state explicitly and do not publish pre-reply observations.",
      "source": "src/core/FalconFirmware.cpp"
    },
    "FalconDevice.open": {
      "returns": "bool",
      "effect": "Opens/resets selected native USB/FTDI device and firmware request state;index is not a stable identity.",
      "source": "src/core/FalconDevice.cpp"
    },
    "FalconDevice.close": {
      "returns": "void",
      "effect": "Delegates comm close and resets request state;does not acknowledge motor zero or check delegated bool.",
      "source": "src/core/FalconDevice.cpp"
    },
    "FalconCommFTD2XX.close": {
      "returns": "bool",
      "effect": "Clears its open flag and calls FT_Close without inspecting the returned driver status;bool alone is not a checked native release acknowledgement.",
      "source": "src/comm/FalconCommFTD2XX.cpp"
    },
    "FalconDevice.runIOLoop": {
      "returns": "bool",
      "effect": "May compute/set force commands before I/O. Firmware runIOLoop is evaluated even when FALCON_LOOP_FIRMWARE flag is absent.",
      "source": "src/core/FalconDevice.cpp"
    },
    "FalconFirmware.isFirmwareLoaded": {
      "returns": "bool",
      "effect": "Active probe:up to10 groups of100 I/O attempts,not a read-only cached property.",
      "source": "src/core/FalconFirmware.cpp"
    },
    "FalconFirmware.resetFirmwareState": {
      "returns": "void",
      "effect": "Only clears m_hasWritten;does not zero forces,LEDs,homing or all cached measurements.",
      "source": "include/falcon/core/FalconFirmware.h"
    },
    "FalconFirmware.loadFirmware": {
      "returns": "bool",
      "effect": "Changes firmware/normal communication modes and writes firmware blocks;external firmware and deployment terms required.",
      "source": "src/core/FalconFirmware.cpp"
    },
    "FalconFirmwareNovintSDK.runIOLoop": {
      "returns": "bool",
      "effect": "Polls,reads pending responses and writes a next16-byte motor/LED/homing command;false may mean no fresh reply yet.",
      "source": "src/firmware/FalconFirmwareNovintSDK.cpp"
    },
    "FalconFirmwareNovintSDK.getRawReturn": {
      "returns": "std::string",
      "effect": "C-string conversion truncates at embedded NUL,including unknown byte14;not always the full raw16 bytes.",
      "source": "src/firmware/FalconFirmwareNovintSDK.cpp"
    },
    "FalconDevice.getPosition": {
      "returns": "std::array<double,3>",
      "effect": "Cached kinematic state,initially zero;not an acquisition/freshness acknowledgement.",
      "source": "include/falcon/core/FalconDevice.h"
    },
    "FalconKinematicStamper.getPosition": {
      "returns": "bool",
      "effect": "Software-derived Cartesian meters;requires explicit geometry/origin/homing validity,not a direct wire field.",
      "source": "include/falcon/kinematic/FalconKinematicStamper.h"
    },
    "FalconDeviceThread.startThread": {
      "returns": "void",
      "effect": "Example runs an unpaced native loop;shared bool/position accesses have no observed mutex/atomic synchronization.",
      "source": "src/util/FalconDeviceThread.cpp"
    }
  }
} as const);
