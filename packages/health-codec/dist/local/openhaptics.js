// src/integrations/openhaptics/native-catalog.ts
var openHapticsCatalogs = {
  "windows-3.5.0-x64": {
    "functions": {
      "hdInitDevice": {
        "library": "HD",
        "returnType": "HHD",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDstring pConfigName"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdMakeCurrentDevice": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdDisableDevice": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetCurrentDevice": {
        "library": "HD",
        "returnType": "HHD",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "include/HD/hdDevice.h"
      },
      "hdBeginFrame": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdEndFrame": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetError": {
        "library": "HD",
        "returnType": "HDErrorInfo",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetErrorString": {
        "library": "HD",
        "returnType": "HDstring",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDerror errorCode"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdEnable": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum cap"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdDisable": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum cap"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdIsEnabled": {
        "library": "HD",
        "returnType": "HDboolean",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum cap"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetBooleanv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDboolean *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetIntegerv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDint *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetFloatv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDfloat *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetDoublev": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDdouble *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetLongv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDlong *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdGetString": {
        "library": "HD",
        "returnType": "HDstring",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdSetBooleanv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDboolean *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdSetIntegerv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDint *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdSetFloatv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDfloat *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdSetDoublev": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDdouble *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdSetLongv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDlong *params"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdCheckCalibration": {
        "library": "HD",
        "returnType": "HDenum",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "include/HD/hdDevice.h"
      },
      "hdCheckCalibrationStyle": {
        "library": "HD",
        "returnType": "HDenum",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "include/HD/hdDevice.h"
      },
      "hdUpdateCalibrationMessage": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum style"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdUpdateCalibration": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum style"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdScaleGimbalAngles": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDdouble scaleX",
          "HDdouble scaleY",
          "HDdouble scaleZ",
          "HDdouble nT[16]"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdDeploymentLicense": {
        "library": "HD",
        "returnType": "HDboolean",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "const char* vendorName",
          "const char* applicationName",
          "const char* password"
        ],
        "header": "include/HD/hdDevice.h"
      },
      "hdStartScheduler": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "include/HD/hdScheduler.h"
      },
      "hdStopScheduler": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "include/HD/hdScheduler.h"
      },
      "hdSetSchedulerRate": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDulong nRate"
        ],
        "header": "include/HD/hdScheduler.h"
      },
      "hdScheduleSynchronous": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDSchedulerCallback pCallback",
          "void *pUserData",
          "HDushort nPriority"
        ],
        "header": "include/HD/hdScheduler.h"
      },
      "hdScheduleAsynchronous": {
        "library": "HD",
        "returnType": "HDSchedulerHandle",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDSchedulerCallback pCallback",
          "void *pUserData",
          "HDushort nPriority"
        ],
        "header": "include/HD/hdScheduler.h"
      },
      "hdUnschedule": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDSchedulerHandle hHandle"
        ],
        "header": "include/HD/hdScheduler.h"
      },
      "hdWaitForCompletion": {
        "library": "HD",
        "returnType": "HDboolean",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDSchedulerHandle hHandle",
          "HDWaitCode param"
        ],
        "header": "include/HD/hdScheduler.h"
      },
      "hdGetSchedulerTimeStamp": {
        "library": "HD",
        "returnType": "HDdouble",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "include/HD/hdScheduler.h"
      },
      "hlCreateContext": {
        "library": "HL",
        "returnType": "HHLRC",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "include/HL/hl.h"
      },
      "hlDeleteContext": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HHLRC hHLRC"
        ],
        "header": "include/HL/hl.h"
      },
      "hlMakeCurrent": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HHLRC hHLRC"
        ],
        "header": "include/HL/hl.h"
      },
      "hlContextDevice": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetCurrentContext": {
        "library": "HL",
        "returnType": "HHLRC",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlGetCurrentDevice": {
        "library": "HL",
        "returnType": "HHD",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlBeginFrame": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlEndFrame": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlEnable": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum cap"
        ],
        "header": "include/HL/hl.h"
      },
      "hlDisable": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum cap"
        ],
        "header": "include/HL/hl.h"
      },
      "hlIsEnabled": {
        "library": "HL",
        "returnType": "HLboolean",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum cap"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetBooleanv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLboolean *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetDoublev": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLdouble *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetIntegerv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLint *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetError": {
        "library": "HL",
        "returnType": "HLerror",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlGetString": {
        "library": "HL",
        "returnType": "const HLubyte *",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum name"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetShapeBooleanv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shapeId",
          "HLenum pname",
          "HLboolean *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetShapeDoublev": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shapeId",
          "HLenum pname",
          "HLdouble *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlHinti": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum target",
          "HLint value"
        ],
        "header": "include/HL/hl.h"
      },
      "hlHintb": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum target",
          "HLboolean value"
        ],
        "header": "include/HL/hl.h"
      },
      "hlCacheGetBooleanv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLcache *cache",
          "HLenum pname",
          "HLboolean *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlCacheGetDoublev": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLcache *cache",
          "HLenum pname",
          "HLdouble *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGenShapes": {
        "library": "HL",
        "returnType": "HLuint",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLsizei range"
        ],
        "header": "include/HL/hl.h"
      },
      "hlDeleteShapes": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shape",
          "HLsizei range"
        ],
        "header": "include/HL/hl.h"
      },
      "hlIsShape": {
        "library": "HL",
        "returnType": "HLboolean",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shape"
        ],
        "header": "include/HL/hl.h"
      },
      "hlBeginShape": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum type",
          "HLuint shape"
        ],
        "header": "include/HL/hl.h"
      },
      "hlEndShape": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlCallShape": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shape"
        ],
        "header": "include/HL/hl.h"
      },
      "hlMaterialf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum face",
          "HLenum pname",
          "HLfloat param"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetMaterialfv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum face",
          "HLenum pname",
          "HLfloat *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlTouchableFace": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum mode"
        ],
        "header": "include/HL/hl.h"
      },
      "hlTouchModel": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum mode"
        ],
        "header": "include/HL/hl.h"
      },
      "hlTouchModelf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLfloat param"
        ],
        "header": "include/HL/hl.h"
      },
      "hlPushAttrib": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLbitfield mask"
        ],
        "header": "include/HL/hl.h"
      },
      "hlPopAttrib": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlGenEffects": {
        "library": "HL",
        "returnType": "HLuint",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLsizei range"
        ],
        "header": "include/HL/hl.h"
      },
      "hlDeleteEffects": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect",
          "HLsizei range"
        ],
        "header": "include/HL/hl.h"
      },
      "hlIsEffect": {
        "library": "HL",
        "returnType": "HLboolean",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect"
        ],
        "header": "include/HL/hl.h"
      },
      "hlTriggerEffect": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum type"
        ],
        "header": "include/HL/hl.h"
      },
      "hlStartEffect": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum type",
          "HLuint effect"
        ],
        "header": "include/HL/hl.h"
      },
      "hlStopEffect": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect"
        ],
        "header": "include/HL/hl.h"
      },
      "hlUpdateEffect": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect"
        ],
        "header": "include/HL/hl.h"
      },
      "hlEffectd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLdouble param"
        ],
        "header": "include/HL/hl.h"
      },
      "hlEffecti": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLint param"
        ],
        "header": "include/HL/hl.h"
      },
      "hlEffectdv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "const HLdouble *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlEffectiv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "const HLint *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetEffectdv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect",
          "HLenum pname",
          "HLdouble *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetEffectiv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect",
          "HLenum pname",
          "HLint *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlGetEffectbv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect",
          "HLenum pname",
          "HLboolean *param"
        ],
        "header": "include/HL/hl.h"
      },
      "hlProxydv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "const HLdouble *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlProxyf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLfloat param"
        ],
        "header": "include/HL/hl.h"
      },
      "hlMatrixMode": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum mode"
        ],
        "header": "include/HL/hl.h"
      },
      "hlPushMatrix": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlPopMatrix": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlTranslated": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble x",
          "HLdouble y",
          "HLdouble z"
        ],
        "header": "include/HL/hl.h"
      },
      "hlTranslatef": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLfloat x",
          "HLfloat y",
          "HLfloat z"
        ],
        "header": "include/HL/hl.h"
      },
      "hlRotated": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble angle",
          "HLdouble x",
          "HLdouble y",
          "HLdouble z"
        ],
        "header": "include/HL/hl.h"
      },
      "hlRotatef": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLfloat angle",
          "HLfloat x",
          "HLfloat y",
          "HLfloat z"
        ],
        "header": "include/HL/hl.h"
      },
      "hlScaled": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble x",
          "HLdouble y",
          "HLdouble z"
        ],
        "header": "include/HL/hl.h"
      },
      "hlScalef": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLfloat x",
          "HLfloat y",
          "HLfloat z"
        ],
        "header": "include/HL/hl.h"
      },
      "hlLoadIdentity": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlLoadMatrixd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLdouble *m"
        ],
        "header": "include/HL/hl.h"
      },
      "hlLoadMatrixf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLfloat *m"
        ],
        "header": "include/HL/hl.h"
      },
      "hlMultMatrixd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLdouble *m"
        ],
        "header": "include/HL/hl.h"
      },
      "hlMultMatrixf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLfloat *m"
        ],
        "header": "include/HL/hl.h"
      },
      "hlOrtho": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble left",
          "HLdouble right",
          "HLdouble bottom",
          "HLdouble top",
          "HLdouble zNear",
          "HLdouble zFar"
        ],
        "header": "include/HL/hl.h"
      },
      "hlWorkspace": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble left",
          "HLdouble bottom",
          "HLdouble back",
          "HLdouble right",
          "HLdouble top",
          "HLdouble front"
        ],
        "header": "include/HL/hl.h"
      },
      "hlLocalFeature1fv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLgeom *geom",
          "HLenum type",
          "const HLfloat *v"
        ],
        "header": "include/HL/hl.h"
      },
      "hlLocalFeature1dv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLgeom *geom",
          "HLenum type",
          "const HLdouble *v"
        ],
        "header": "include/HL/hl.h"
      },
      "hlLocalFeature2fv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLgeom *geom",
          "HLenum type",
          "const HLfloat *v1",
          "const HLfloat *v2"
        ],
        "header": "include/HL/hl.h"
      },
      "hlLocalFeature2dv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLgeom *geom",
          "HLenum type",
          "const HLdouble *v1",
          "const HLdouble *v2"
        ],
        "header": "include/HL/hl.h"
      },
      "hlCallback": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum type",
          "HLcallbackProc fn",
          "void *userdata"
        ],
        "header": "include/HL/hl.h"
      },
      "hlAddEventCallback": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum event",
          "HLuint object",
          "HLenum thread",
          "HLeventProc fn",
          "void *userdata"
        ],
        "header": "include/HL/hl.h"
      },
      "hlRemoveEventCallback": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum event",
          "HLuint object",
          "HLenum thread",
          "HLeventProc fn"
        ],
        "header": "include/HL/hl.h"
      },
      "hlCheckEvents": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlEventd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLdouble param"
        ],
        "header": "include/HL/hl.h"
      },
      "hlUpdateCalibration": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlDeploymentLicense": {
        "library": "HL",
        "returnType": "HLboolean",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const char* vendorName",
          "const char* applicationName",
          "const char* password"
        ],
        "header": "include/HL/hl.h"
      },
      "hlDumpScene": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const char* filename"
        ],
        "header": "include/HL/hl.h"
      },
      "hlBegin": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum mode"
        ],
        "header": "include/HL/hl.h"
      },
      "hlEnd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "include/HL/hl.h"
      },
      "hlVertex3f": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLfloat x",
          "HLfloat y",
          "HLfloat z"
        ],
        "header": "include/HL/hl.h"
      },
      "hlVertex3fv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLfloat *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlVertex3d": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble x",
          "HLdouble y",
          "HLdouble z"
        ],
        "header": "include/HL/hl.h"
      },
      "hlVertex3dv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLdouble *params"
        ],
        "header": "include/HL/hl.h"
      },
      "hlFrontFace": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum face"
        ],
        "header": "include/HL/hl.h"
      }
    },
    "macros": {
      "HD_TRUE": {
        "expression": "1",
        "literalValue": 1
      },
      "HD_FALSE": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_VERSION_MAJOR_NUMBER": {
        "expression": "3",
        "literalValue": 3
      },
      "HD_VERSION_MINOR_NUMBER": {
        "expression": "30",
        "literalValue": 30
      },
      "HD_VERSION_BUILD_NUMBER": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_SUCCESS": {
        "expression": "0x0000",
        "literalValue": 0
      },
      "HD_INVALID_ENUM": {
        "expression": "0x0100",
        "literalValue": 256
      },
      "HD_INVALID_VALUE": {
        "expression": "0x0101",
        "literalValue": 257
      },
      "HD_INVALID_OPERATION": {
        "expression": "0x0102",
        "literalValue": 258
      },
      "HD_INVALID_INPUT_TYPE": {
        "expression": "0x0103",
        "literalValue": 259
      },
      "HD_BAD_HANDLE": {
        "expression": "0x0104",
        "literalValue": 260
      },
      "HD_WARM_MOTORS": {
        "expression": "0x0200",
        "literalValue": 512
      },
      "HD_EXCEEDED_MAX_FORCE": {
        "expression": "0x0201",
        "literalValue": 513
      },
      "HD_EXCEEDED_MAX_FORCE_IMPULSE": {
        "expression": "0x0202",
        "literalValue": 514
      },
      "HD_EXCEEDED_MAX_VELOCITY": {
        "expression": "0x0203",
        "literalValue": 515
      },
      "HD_FORCE_ERROR": {
        "expression": "0x0204",
        "literalValue": 516
      },
      "HD_DEVICE_FAULT": {
        "expression": "0x0300",
        "literalValue": 768
      },
      "HD_DEVICE_ALREADY_INITIATED": {
        "expression": "0x0301",
        "literalValue": 769
      },
      "HD_COMM_ERROR": {
        "expression": "0x0302",
        "literalValue": 770
      },
      "HD_COMM_CONFIG_ERROR": {
        "expression": "0x0303",
        "literalValue": 771
      },
      "HD_TIMER_ERROR": {
        "expression": "0x0304",
        "literalValue": 772
      },
      "HD_ILLEGAL_BEGIN": {
        "expression": "0x0400",
        "literalValue": 1024
      },
      "HD_ILLEGAL_END": {
        "expression": "0x0401",
        "literalValue": 1025
      },
      "HD_FRAME_ERROR": {
        "expression": "0x0402",
        "literalValue": 1026
      },
      "HD_INVALID_PRIORITY": {
        "expression": "0x0500",
        "literalValue": 1280
      },
      "HD_SCHEDULER_FULL": {
        "expression": "0x0501",
        "literalValue": 1281
      },
      "HD_INVALID_LICENSE": {
        "expression": "0x0600",
        "literalValue": 1536
      },
      "HD_CURRENT_BUTTONS": {
        "expression": "0x2000",
        "literalValue": 8192
      },
      "HD_CURRENT_SAFETY_SWITCH": {
        "expression": "0x2001",
        "literalValue": 8193
      },
      "HD_CURRENT_INKWELL_SWITCH": {
        "expression": "0x2002",
        "literalValue": 8194
      },
      "HD_CURRENT_ENCODER_VALUES": {
        "expression": "0x2010",
        "literalValue": 8208
      },
      "HD_CURRENT_PINCH_VALUE": {
        "expression": "0x2011",
        "literalValue": 8209
      },
      "HD_LAST_PINCH_VALUE": {
        "expression": "0x2012",
        "literalValue": 8210
      },
      "HD_CURRENT_POSITION": {
        "expression": "0x2050",
        "literalValue": 8272
      },
      "HD_CURRENT_VELOCITY": {
        "expression": "0x2051",
        "literalValue": 8273
      },
      "HD_CURRENT_TRANSFORM": {
        "expression": "0x2052",
        "literalValue": 8274
      },
      "HD_CURRENT_ANGULAR_VELOCITY": {
        "expression": "0x2053",
        "literalValue": 8275
      },
      "HD_CURRENT_JACOBIAN": {
        "expression": "0x2054",
        "literalValue": 8276
      },
      "HD_CURRENT_JOINT_ANGLES": {
        "expression": "0x2100",
        "literalValue": 8448
      },
      "HD_CURRENT_GIMBAL_ANGLES": {
        "expression": "0x2150",
        "literalValue": 8528
      },
      "HD_LAST_BUTTONS": {
        "expression": "0x2200",
        "literalValue": 8704
      },
      "HD_LAST_SAFETY_SWITCH": {
        "expression": "0x2201",
        "literalValue": 8705
      },
      "HD_LAST_INKWELL_SWITCH": {
        "expression": "0x2202",
        "literalValue": 8706
      },
      "HD_LAST_ENCODER_VALUES": {
        "expression": "0x2210",
        "literalValue": 8720
      },
      "HD_LAST_POSITION": {
        "expression": "0x2250",
        "literalValue": 8784
      },
      "HD_LAST_VELOCITY": {
        "expression": "0x2251",
        "literalValue": 8785
      },
      "HD_LAST_TRANSFORM": {
        "expression": "0x2252",
        "literalValue": 8786
      },
      "HD_LAST_ANGULAR_VELOCITY": {
        "expression": "0x2253",
        "literalValue": 8787
      },
      "HD_LAST_JACOBIAN": {
        "expression": "0x2254",
        "literalValue": 8788
      },
      "HD_LAST_JOINT_ANGLES": {
        "expression": "0x2300",
        "literalValue": 8960
      },
      "HD_LAST_GIMBAL_ANGLES": {
        "expression": "0x2350",
        "literalValue": 9040
      },
      "HD_VERSION": {
        "expression": "0x2500",
        "literalValue": 9472
      },
      "HD_DEVICE_MODEL_TYPE": {
        "expression": "0x2501",
        "literalValue": 9473
      },
      "HD_DEVICE_DRIVER_VERSION": {
        "expression": "0x2502",
        "literalValue": 9474
      },
      "HD_DEVICE_VENDOR": {
        "expression": "0x2503",
        "literalValue": 9475
      },
      "HD_DEVICE_SERIAL_NUMBER": {
        "expression": "0x2504",
        "literalValue": 9476
      },
      "HD_DEVICE_FIRMWARE_VERSION": {
        "expression": "0x2505",
        "literalValue": 9477
      },
      "HD_MAX_WORKSPACE_DIMENSIONS": {
        "expression": "0x2550",
        "literalValue": 9552
      },
      "HD_USABLE_WORKSPACE_DIMENSIONS": {
        "expression": "0x2551",
        "literalValue": 9553
      },
      "HD_TABLETOP_OFFSET": {
        "expression": "0x2552",
        "literalValue": 9554
      },
      "HD_INPUT_DOF": {
        "expression": "0x2553",
        "literalValue": 9555
      },
      "HD_OUTPUT_DOF": {
        "expression": "0x2554",
        "literalValue": 9556
      },
      "HD_CALIBRATION_STYLE": {
        "expression": "0x2555",
        "literalValue": 9557
      },
      "HD_UPDATE_RATE": {
        "expression": "0x2600",
        "literalValue": 9728
      },
      "HD_INSTANTANEOUS_UPDATE_RATE": {
        "expression": "0x2601",
        "literalValue": 9729
      },
      "HD_NOMINAL_MAX_STIFFNESS": {
        "expression": "0x2602",
        "literalValue": 9730
      },
      "HD_NOMINAL_MAX_DAMPING": {
        "expression": "0x2609",
        "literalValue": 9737
      },
      "HD_NOMINAL_MAX_FORCE": {
        "expression": "0x2603",
        "literalValue": 9731
      },
      "HD_NOMINAL_MAX_CONTINUOUS_FORCE": {
        "expression": "0x2604",
        "literalValue": 9732
      },
      "HD_MOTOR_TEMPERATURE": {
        "expression": "0x2605",
        "literalValue": 9733
      },
      "HD_SOFTWARE_VELOCITY_LIMIT": {
        "expression": "0x2606",
        "literalValue": 9734
      },
      "HD_SOFTWARE_FORCE_IMPULSE_LIMIT": {
        "expression": "0x2607",
        "literalValue": 9735
      },
      "HD_FORCE_RAMPING_RATE": {
        "expression": "0x2608",
        "literalValue": 9736
      },
      "HD_NOMINAL_MAX_TORQUE_STIFFNESS": {
        "expression": "0x2620",
        "literalValue": 9760
      },
      "HD_NOMINAL_MAX_TORQUE_DAMPING": {
        "expression": "0x2621",
        "literalValue": 9761
      },
      "HD_NOMINAL_MAX_TORQUE_FORCE": {
        "expression": "0x2622",
        "literalValue": 9762
      },
      "HD_NOMINAL_MAX_TORQUE_CONTINUOUS_FORCE": {
        "expression": "0x2623",
        "literalValue": 9763
      },
      "HD_CURRENT_FORCE": {
        "expression": "0x2700",
        "literalValue": 9984
      },
      "HD_CURRENT_TORQUE": {
        "expression": "0x2701",
        "literalValue": 9985
      },
      "HD_JOINT_ANGLE_REFERENCES": {
        "expression": "0x2702",
        "literalValue": 9986
      },
      "HD_CURRENT_JOINT_TORQUE": {
        "expression": "0x2703",
        "literalValue": 9987
      },
      "HD_CURRENT_GIMBAL_TORQUE": {
        "expression": "0x2704",
        "literalValue": 9988
      },
      "HD_CURRENT_MOTOR_DAC_VALUES": {
        "expression": "0x2750",
        "literalValue": 10064
      },
      "HD_LAST_FORCE": {
        "expression": "0x2800",
        "literalValue": 10240
      },
      "HD_LAST_TORQUE": {
        "expression": "0x2801",
        "literalValue": 10241
      },
      "HD_LAST_JOINT_TORQUE": {
        "expression": "0x2802",
        "literalValue": 10242
      },
      "HD_LAST_GIMBAL_TORQUE": {
        "expression": "0x2803",
        "literalValue": 10243
      },
      "HD_LAST_MOTOR_DAC_VALUES": {
        "expression": "0x2850",
        "literalValue": 10320
      },
      "HD_USER_STATUS_LIGHT": {
        "expression": "0x2900",
        "literalValue": 10496
      },
      "HD_FORCE_OUTPUT": {
        "expression": "0x4000",
        "literalValue": 16384
      },
      "HD_MAX_FORCE_CLAMPING": {
        "expression": "0x4001",
        "literalValue": 16385
      },
      "HD_FORCE_RAMPING": {
        "expression": "0x4002",
        "literalValue": 16386
      },
      "HD_SOFTWARE_FORCE_LIMIT": {
        "expression": "0x4003",
        "literalValue": 16387
      },
      "HD_ONE_FRAME_LIMIT": {
        "expression": "0x4004",
        "literalValue": 16388
      },
      "HD_MAX_SCHEDULER_PRIORITY": {
        "expression": "USHRT_MAX"
      },
      "HD_MIN_SCHEDULER_PRIORITY": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_DEFAULT_SCHEDULER_PRIORITY": {
        "expression": "((HD_MAX_SCHEDULER_PRIORITY + HD_MIN_SCHEDULER_PRIORITY)/2)"
      },
      "HD_CALIBRATION_OK": {
        "expression": "0x5000",
        "literalValue": 20480
      },
      "HD_CALIBRATION_NEEDS_UPDATE": {
        "expression": "0x5001",
        "literalValue": 20481
      },
      "HD_CALIBRATION_NEEDS_MANUAL_INPUT": {
        "expression": "0x5002",
        "literalValue": 20482
      },
      "HD_CALIBRATION_ENCODER_RESET": {
        "expression": "(1 << 0)"
      },
      "HD_CALIBRATION_AUTO": {
        "expression": "(1 << 1)"
      },
      "HD_CALIBRATION_INKWELL": {
        "expression": "(1 << 2)"
      },
      "HD_DEVICE_BUTTON_1": {
        "expression": "(1 << 0)"
      },
      "HD_DEVICE_BUTTON_2": {
        "expression": "(1 << 1)"
      },
      "HD_DEVICE_BUTTON_3": {
        "expression": "(1 << 2)"
      },
      "HD_DEVICE_BUTTON_4": {
        "expression": "(1 << 3)"
      },
      "HD_INVALID_HANDLE": {
        "expression": "0xFFFFFFFF",
        "literalValue": 4294967295
      },
      "HD_DEFAULT_DEVICE": {
        "expression": "NULL"
      },
      "LED_MASK": {
        "expression": "0x07",
        "literalValue": 7
      },
      "LED_STATUS_FAST_GRNYEL": {
        "expression": "0x00",
        "literalValue": 0
      },
      "LED_STATUS_SLOW_YEL": {
        "expression": "0x01",
        "literalValue": 1
      },
      "LED_STATUS_SLOW_GRN": {
        "expression": "0x02",
        "literalValue": 2
      },
      "LED_STATUS_FAST_GRN": {
        "expression": "0x03",
        "literalValue": 3
      },
      "LED_STATUS_SOLID_GRNYEL": {
        "expression": "0x04",
        "literalValue": 4
      },
      "LED_STATUS_SOLID_YEL": {
        "expression": "0x05",
        "literalValue": 5
      },
      "LED_STATUS_SOLID_GRN": {
        "expression": "0x06",
        "literalValue": 6
      },
      "LED_STATUS_FAST_YEL": {
        "expression": "0x07",
        "literalValue": 7
      },
      "HD_CALLBACK_DONE": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_CALLBACK_CONTINUE": {
        "expression": "1",
        "literalValue": 1
      },
      "HD_WAIT_CHECK_STATUS": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_WAIT_INFINITE": {
        "expression": "1",
        "literalValue": 1
      },
      "HL_VERSION_MAJOR_NUMBER": {
        "expression": "3",
        "literalValue": 3
      },
      "HL_VERSION_MINOR_NUMBER": {
        "expression": "30",
        "literalValue": 30
      },
      "HL_TRUE": {
        "expression": "1",
        "literalValue": 1
      },
      "HL_FALSE": {
        "expression": "0",
        "literalValue": 0
      }
    },
    "variables": {
      "HL_NO_ERROR": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_INVALID_ENUM": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_INVALID_VALUE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_INVALID_OPERATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_STACK_OVERFLOW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_STACK_UNDERFLOW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_OUT_OF_MEMORY": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DEVICE_ERROR": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_INVALID_LICENSE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_STIFFNESS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DAMPING": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_STATIC_FRICTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DYNAMIC_FRICTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_TOUCHABLE_FACE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_POPTHROUGH": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_FRONT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_BACK": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_FRONT_AND_BACK": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_TOUCH_MODEL": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_CONTACT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_CONSTRAINT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SNAP_DISTANCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_PROXY_RESOLUTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_HAPTIC_CAMERA_VIEW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_ADAPTIVE_VIEWPORT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_FEEDBACK_BUFFER": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_DEPTH_BUFFER": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_CALLBACK": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_PRIMITIVE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_PROXY_IS_TOUCHING": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_PROXY_TOUCH_NORMAL": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_REACTION_FORCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_FEEDBACK_BUFFER_VERTICES": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_DYNAMIC_SURFACE_CHANGE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_VIEWTOUCH": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_TOUCHWORKSPACE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_MODELVIEW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_USE_GL_MODELVIEW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_VIEWTOUCH_MATRIX": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_TOUCHWORKSPACE_MATRIX": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_MODELVIEW_MATRIX": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_WORKSPACE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_MAX_WORKSPACE_DIMS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_PROXY_POSITION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_PROXY_ROTATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_PROXY_TRANSFORM": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DEVICE_POSITION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DEVICE_ROTATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DEVICE_TRANSFORM": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DEVICE_FORCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DEVICE_TORQUE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_BUTTON1_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_BUTTON2_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_BUTTON3_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SAFETY_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_INKWELL_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_DEPTH_OF_PENETRATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_GOLDEN_POSITION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_GOLDEN_RADIUS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_MOTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_1BUTTONDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_1BUTTONUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_2BUTTONDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_2BUTTONUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_3BUTTONDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_3BUTTONUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_SAFETYDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_SAFETYUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_INKWELLDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_INKWELLUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_TOUCH": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_UNTOUCH": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_CALIBRATION_UPDATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_CALIBRATION_INPUT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_MOTION_LINEAR_TOLERANCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENT_MOTION_ANGULAR_TOLERANCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_OBJECT_ANY": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_INTERSECT_LS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_CLOSEST_FEATURES": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_LOCAL_FEATURE_POINT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_LOCAL_FEATURE_LINE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_LOCAL_FEATURE_PLANE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_CLIENT_THREAD": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_COLLISION_THREAD": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_HINT_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_MATERIAL_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_TOUCH_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_TRANSFORM_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EVENTS_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_CALLBACK": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_CONSTANT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_SPRING": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_VISCOUS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_FRICTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_TYPE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_GAIN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_MAGNITUDE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_FREQUENCY": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_DURATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_POSITION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_DIRECTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_ACTIVE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_COMPUTE_FORCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_START": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_EFFECT_STOP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_VERSION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_VENDOR": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_SHAPE_PERSISTENCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_TRIANGLES": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_TRIANGLE_STRIP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_QUADS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_QUAD_STRIP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_POLYGON": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_LINES": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_LINE_STRIP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_LINE_LOOP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_POINTS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_CW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      },
      "HL_CCW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "include/HL/hlDefines.h"
      }
    },
    "types": {
      "HDuint": [
        "unsigned int"
      ],
      "HDboolean": [
        "unsigned char"
      ],
      "HDulong": [
        "unsigned long"
      ],
      "HDushort": [
        "unsigned short"
      ],
      "HDint": [
        "int"
      ],
      "HDfloat": [
        "float"
      ],
      "HDdouble": [
        "double"
      ],
      "HDlong": [
        "long"
      ],
      "HDchar": [
        "char"
      ],
      "HDerror": [
        "unsigned int"
      ],
      "HDenum": [
        "unsigned int"
      ],
      "HHD": [
        "unsigned int"
      ],
      "HDCallbackCode": [
        "unsigned int"
      ],
      "HDSchedulerHandle": [
        "unsigned long"
      ],
      "HDWaitCode": [
        "unsigned int"
      ],
      "HLboolean": [
        "unsigned char",
        "unsigned int"
      ],
      "HLenum": [
        "const char*"
      ],
      "HLbitfield": [
        "unsigned int"
      ],
      "HLbyte": [
        "signed char"
      ],
      "HLshort": [
        "short"
      ],
      "HLint": [
        "int"
      ],
      "HLsizei": [
        "int"
      ],
      "HLubyte": [
        "unsigned char"
      ],
      "HLushort": [
        "unsigned short"
      ],
      "HLulong": [
        "unsigned long"
      ],
      "HLuint": [
        "unsigned int"
      ],
      "HLid": [
        "unsigned long"
      ],
      "HLfloat": [
        "float"
      ],
      "HLclampf": [
        "float"
      ],
      "HLdouble": [
        "double"
      ],
      "HLclampd": [
        "double"
      ],
      "HLvoid": [
        "void"
      ],
      "HHLRC": [
        "void*"
      ],
      "HLcache": [
        "void"
      ],
      "HLgeom": [
        "void"
      ]
    },
    "callbacks": {
      "HDSchedulerCallback": {
        "returnType": "HDCallbackCode",
        "callingConvention": "HDCALLBACK",
        "parameters": "void *pUserData",
        "header": "include/HD/hdScheduler.h"
      },
      "HLcallbackProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "",
        "header": "include/HL/hlTypes.h"
      },
      "HLeventProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "HLenum event, HLuint object, HLenum thread, HLcache *cache, void *userdata",
        "header": "include/HL/hlTypes.h"
      },
      "HLintersectLSProc": {
        "returnType": "HLboolean",
        "callingConvention": "HLCALLBACK",
        "parameters": "const HLdouble startPt[3], const HLdouble endPt[3], HLdouble intersectionPt[3], HLdouble intersectionNormal[3], HLenum *face, void *userdata",
        "header": "include/HL/hlTypes.h"
      },
      "HLclosestFeaturesProc": {
        "returnType": "HLboolean",
        "callingConvention": "HLCALLBACK",
        "parameters": "const HLdouble queryPt[3], const HLdouble targetPt[3], HLgeom *geom, HLdouble closestPt[3], void *userdata",
        "header": "include/HL/hlTypes.h"
      },
      "HLcomputeForceProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "HLdouble force[3], HLcache *cache, void *userdata",
        "header": "include/HL/hlTypes.h"
      },
      "HLstartForceProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "HLcache *cache, void *userdata",
        "header": "include/HL/hlTypes.h"
      },
      "HLstopForceProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "HLcache *cache, void *userdata",
        "header": "include/HL/hlTypes.h"
      }
    },
    "structFields": {
      "HDErrorInfo": [
        [
          "HDerror",
          "errorCode"
        ],
        [
          "int",
          "internalErrorCode"
        ],
        [
          "HHD",
          "hHD"
        ]
      ],
      "HLerror": [
        [
          "HLenum",
          "errorCode"
        ],
        [
          "HDErrorInfo",
          "errorInfo"
        ]
      ]
    }
  },
  "linux-3.4-0-amd64": {
    "functions": {
      "hdInitDevice": {
        "library": "HD",
        "returnType": "HHD",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDstring pConfigName"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdMakeCurrentDevice": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdDisableDevice": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetCurrentDevice": {
        "library": "HD",
        "returnType": "HHD",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdBeginFrame": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdEndFrame": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetError": {
        "library": "HD",
        "returnType": "HDErrorInfo",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetErrorString": {
        "library": "HD",
        "returnType": "HDstring",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDerror errorCode"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdEnable": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum cap"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdDisable": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum cap"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdIsEnabled": {
        "library": "HD",
        "returnType": "HDboolean",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum cap"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetBooleanv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDboolean *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetIntegerv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDint *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetFloatv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDfloat *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetDoublev": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDdouble *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetLongv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "HDlong *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdGetString": {
        "library": "HD",
        "returnType": "HDstring",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdSetBooleanv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDboolean *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdSetIntegerv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDint *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdSetFloatv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDfloat *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdSetDoublev": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDdouble *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdSetLongv": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum pname",
          "const HDlong *params"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdCheckCalibration": {
        "library": "HD",
        "returnType": "HDenum",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdCheckCalibrationStyle": {
        "library": "HD",
        "returnType": "HDenum",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdUpdateCalibrationMessage": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum style"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdUpdateCalibration": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDenum style"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdScaleGimbalAngles": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDdouble scaleX",
          "HDdouble scaleY",
          "HDdouble scaleZ",
          "HDdouble nT[16]"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdDeploymentLicense": {
        "library": "HD",
        "returnType": "HDboolean",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "const char* vendorName",
          "const char* applicationName",
          "const char* password"
        ],
        "header": "usr/include/HD/hdDevice.h"
      },
      "hdStartScheduler": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "usr/include/HD/hdScheduler.h"
      },
      "hdStopScheduler": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "usr/include/HD/hdScheduler.h"
      },
      "hdSetSchedulerRate": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDulong nRate"
        ],
        "header": "usr/include/HD/hdScheduler.h"
      },
      "hdScheduleSynchronous": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDSchedulerCallback pCallback",
          "void *pUserData",
          "HDushort nPriority"
        ],
        "header": "usr/include/HD/hdScheduler.h"
      },
      "hdScheduleAsynchronous": {
        "library": "HD",
        "returnType": "HDSchedulerHandle",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDSchedulerCallback pCallback",
          "void *pUserData",
          "HDushort nPriority"
        ],
        "header": "usr/include/HD/hdScheduler.h"
      },
      "hdUnschedule": {
        "library": "HD",
        "returnType": "void",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDSchedulerHandle hHandle"
        ],
        "header": "usr/include/HD/hdScheduler.h"
      },
      "hdWaitForCompletion": {
        "library": "HD",
        "returnType": "HDboolean",
        "callingConvention": "HDAPIENTRY",
        "parameters": [
          "HDSchedulerHandle hHandle",
          "HDWaitCode param"
        ],
        "header": "usr/include/HD/hdScheduler.h"
      },
      "hdGetSchedulerTimeStamp": {
        "library": "HD",
        "returnType": "HDdouble",
        "callingConvention": "HDAPIENTRY",
        "parameters": [],
        "header": "usr/include/HD/hdScheduler.h"
      },
      "hlCreateContext": {
        "library": "HL",
        "returnType": "HHLRC",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlDeleteContext": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HHLRC hHLRC"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlMakeCurrent": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HHLRC hHLRC"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlContextDevice": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HHD hHD"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetCurrentContext": {
        "library": "HL",
        "returnType": "HHLRC",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetCurrentDevice": {
        "library": "HL",
        "returnType": "HHD",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlBeginFrame": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlEndFrame": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlEnable": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum cap"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlDisable": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum cap"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlIsEnabled": {
        "library": "HL",
        "returnType": "HLboolean",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum cap"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetBooleanv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLboolean *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetDoublev": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLdouble *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetIntegerv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLint *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetError": {
        "library": "HL",
        "returnType": "HLerror",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetString": {
        "library": "HL",
        "returnType": "const HLubyte *",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum name"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetShapeBooleanv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shapeId",
          "HLenum pname",
          "HLboolean *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetShapeDoublev": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shapeId",
          "HLenum pname",
          "HLdouble *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlHinti": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum target",
          "HLint value"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlHintb": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum target",
          "HLboolean value"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlCacheGetBooleanv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLcache *cache",
          "HLenum pname",
          "HLboolean *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlCacheGetDoublev": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLcache *cache",
          "HLenum pname",
          "HLdouble *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGenShapes": {
        "library": "HL",
        "returnType": "HLuint",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLsizei range"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlDeleteShapes": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shape",
          "HLsizei range"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlIsShape": {
        "library": "HL",
        "returnType": "HLboolean",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shape"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlBeginShape": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum type",
          "HLuint shape"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlEndShape": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlCallShape": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint shape"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlMaterialf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum face",
          "HLenum pname",
          "HLfloat param"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetMaterialfv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum face",
          "HLenum pname",
          "HLfloat *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlTouchableFace": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum mode"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlTouchModel": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum mode"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlTouchModelf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLfloat param"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlPushAttrib": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLbitfield mask"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlPopAttrib": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlGenEffects": {
        "library": "HL",
        "returnType": "HLuint",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLsizei range"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlDeleteEffects": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect",
          "HLsizei range"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlIsEffect": {
        "library": "HL",
        "returnType": "HLboolean",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlTriggerEffect": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum type"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlStartEffect": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum type",
          "HLuint effect"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlStopEffect": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlUpdateEffect": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlEffectd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLdouble param"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlEffecti": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLint param"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlEffectdv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "const HLdouble *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlEffectiv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "const HLint *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetEffectdv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect",
          "HLenum pname",
          "HLdouble *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetEffectiv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect",
          "HLenum pname",
          "HLint *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlGetEffectbv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLuint effect",
          "HLenum pname",
          "HLboolean *param"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlProxydv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "const HLdouble *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlProxyf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLfloat param"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlMatrixMode": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum mode"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlPushMatrix": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlPopMatrix": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlTranslated": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble x",
          "HLdouble y",
          "HLdouble z"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlTranslatef": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLfloat x",
          "HLfloat y",
          "HLfloat z"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlRotated": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble angle",
          "HLdouble x",
          "HLdouble y",
          "HLdouble z"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlRotatef": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLfloat angle",
          "HLfloat x",
          "HLfloat y",
          "HLfloat z"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlScaled": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble x",
          "HLdouble y",
          "HLdouble z"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlScalef": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLfloat x",
          "HLfloat y",
          "HLfloat z"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlLoadIdentity": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlLoadMatrixd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLdouble *m"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlLoadMatrixf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLfloat *m"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlMultMatrixd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLdouble *m"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlMultMatrixf": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLfloat *m"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlOrtho": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble left",
          "HLdouble right",
          "HLdouble bottom",
          "HLdouble top",
          "HLdouble zNear",
          "HLdouble zFar"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlWorkspace": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble left",
          "HLdouble bottom",
          "HLdouble back",
          "HLdouble right",
          "HLdouble top",
          "HLdouble front"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlLocalFeature1fv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLgeom *geom",
          "HLenum type",
          "const HLfloat *v"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlLocalFeature1dv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLgeom *geom",
          "HLenum type",
          "const HLdouble *v"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlLocalFeature2fv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLgeom *geom",
          "HLenum type",
          "const HLfloat *v1",
          "const HLfloat *v2"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlLocalFeature2dv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLgeom *geom",
          "HLenum type",
          "const HLdouble *v1",
          "const HLdouble *v2"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlCallback": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum type",
          "HLcallbackProc fn",
          "void *userdata"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlAddEventCallback": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum event",
          "HLuint object",
          "HLenum thread",
          "HLeventProc fn",
          "void *userdata"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlRemoveEventCallback": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum event",
          "HLuint object",
          "HLenum thread",
          "HLeventProc fn"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlCheckEvents": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlEventd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum pname",
          "HLdouble param"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlUpdateCalibration": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlDeploymentLicense": {
        "library": "HL",
        "returnType": "HLboolean",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const char* vendorName",
          "const char* applicationName",
          "const char* password"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlDumpScene": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const char* filename"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlBegin": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum mode"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlEnd": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [],
        "header": "usr/include/HL/hl.h"
      },
      "hlVertex3f": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLfloat x",
          "HLfloat y",
          "HLfloat z"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlVertex3fv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLfloat *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlVertex3d": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLdouble x",
          "HLdouble y",
          "HLdouble z"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlVertex3dv": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "const HLdouble *params"
        ],
        "header": "usr/include/HL/hl.h"
      },
      "hlFrontFace": {
        "library": "HL",
        "returnType": "void",
        "callingConvention": "HLAPIENTRY",
        "parameters": [
          "HLenum face"
        ],
        "header": "usr/include/HL/hl.h"
      }
    },
    "macros": {
      "HD_TRUE": {
        "expression": "1",
        "literalValue": 1
      },
      "HD_FALSE": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_VERSION_MAJOR_NUMBER": {
        "expression": "3",
        "literalValue": 3
      },
      "HD_VERSION_MINOR_NUMBER": {
        "expression": "30",
        "literalValue": 30
      },
      "HD_VERSION_BUILD_NUMBER": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_SUCCESS": {
        "expression": "0x0000",
        "literalValue": 0
      },
      "HD_INVALID_ENUM": {
        "expression": "0x0100",
        "literalValue": 256
      },
      "HD_INVALID_VALUE": {
        "expression": "0x0101",
        "literalValue": 257
      },
      "HD_INVALID_OPERATION": {
        "expression": "0x0102",
        "literalValue": 258
      },
      "HD_INVALID_INPUT_TYPE": {
        "expression": "0x0103",
        "literalValue": 259
      },
      "HD_BAD_HANDLE": {
        "expression": "0x0104",
        "literalValue": 260
      },
      "HD_WARM_MOTORS": {
        "expression": "0x0200",
        "literalValue": 512
      },
      "HD_EXCEEDED_MAX_FORCE": {
        "expression": "0x0201",
        "literalValue": 513
      },
      "HD_EXCEEDED_MAX_FORCE_IMPULSE": {
        "expression": "0x0202",
        "literalValue": 514
      },
      "HD_EXCEEDED_MAX_VELOCITY": {
        "expression": "0x0203",
        "literalValue": 515
      },
      "HD_FORCE_ERROR": {
        "expression": "0x0204",
        "literalValue": 516
      },
      "HD_DEVICE_FAULT": {
        "expression": "0x0300",
        "literalValue": 768
      },
      "HD_DEVICE_ALREADY_INITIATED": {
        "expression": "0x0301",
        "literalValue": 769
      },
      "HD_COMM_ERROR": {
        "expression": "0x0302",
        "literalValue": 770
      },
      "HD_COMM_CONFIG_ERROR": {
        "expression": "0x0303",
        "literalValue": 771
      },
      "HD_TIMER_ERROR": {
        "expression": "0x0304",
        "literalValue": 772
      },
      "HD_ILLEGAL_BEGIN": {
        "expression": "0x0400",
        "literalValue": 1024
      },
      "HD_ILLEGAL_END": {
        "expression": "0x0401",
        "literalValue": 1025
      },
      "HD_FRAME_ERROR": {
        "expression": "0x0402",
        "literalValue": 1026
      },
      "HD_INVALID_PRIORITY": {
        "expression": "0x0500",
        "literalValue": 1280
      },
      "HD_SCHEDULER_FULL": {
        "expression": "0x0501",
        "literalValue": 1281
      },
      "HD_INVALID_LICENSE": {
        "expression": "0x0600",
        "literalValue": 1536
      },
      "HD_CURRENT_BUTTONS": {
        "expression": "0x2000",
        "literalValue": 8192
      },
      "HD_CURRENT_SAFETY_SWITCH": {
        "expression": "0x2001",
        "literalValue": 8193
      },
      "HD_CURRENT_INKWELL_SWITCH": {
        "expression": "0x2002",
        "literalValue": 8194
      },
      "HD_CURRENT_ENCODER_VALUES": {
        "expression": "0x2010",
        "literalValue": 8208
      },
      "HD_CURRENT_PINCH_VALUE": {
        "expression": "0x2011",
        "literalValue": 8209
      },
      "HD_LAST_PINCH_VALUE": {
        "expression": "0x2012",
        "literalValue": 8210
      },
      "HD_CURRENT_POSITION": {
        "expression": "0x2050",
        "literalValue": 8272
      },
      "HD_CURRENT_VELOCITY": {
        "expression": "0x2051",
        "literalValue": 8273
      },
      "HD_CURRENT_TRANSFORM": {
        "expression": "0x2052",
        "literalValue": 8274
      },
      "HD_CURRENT_ANGULAR_VELOCITY": {
        "expression": "0x2053",
        "literalValue": 8275
      },
      "HD_CURRENT_JACOBIAN": {
        "expression": "0x2054",
        "literalValue": 8276
      },
      "HD_CURRENT_JOINT_ANGLES": {
        "expression": "0x2100",
        "literalValue": 8448
      },
      "HD_CURRENT_GIMBAL_ANGLES": {
        "expression": "0x2150",
        "literalValue": 8528
      },
      "HD_LAST_BUTTONS": {
        "expression": "0x2200",
        "literalValue": 8704
      },
      "HD_LAST_SAFETY_SWITCH": {
        "expression": "0x2201",
        "literalValue": 8705
      },
      "HD_LAST_INKWELL_SWITCH": {
        "expression": "0x2202",
        "literalValue": 8706
      },
      "HD_LAST_ENCODER_VALUES": {
        "expression": "0x2210",
        "literalValue": 8720
      },
      "HD_LAST_POSITION": {
        "expression": "0x2250",
        "literalValue": 8784
      },
      "HD_LAST_VELOCITY": {
        "expression": "0x2251",
        "literalValue": 8785
      },
      "HD_LAST_TRANSFORM": {
        "expression": "0x2252",
        "literalValue": 8786
      },
      "HD_LAST_ANGULAR_VELOCITY": {
        "expression": "0x2253",
        "literalValue": 8787
      },
      "HD_LAST_JACOBIAN": {
        "expression": "0x2254",
        "literalValue": 8788
      },
      "HD_LAST_JOINT_ANGLES": {
        "expression": "0x2300",
        "literalValue": 8960
      },
      "HD_LAST_GIMBAL_ANGLES": {
        "expression": "0x2350",
        "literalValue": 9040
      },
      "HD_VERSION": {
        "expression": "0x2500",
        "literalValue": 9472
      },
      "HD_DEVICE_MODEL_TYPE": {
        "expression": "0x2501",
        "literalValue": 9473
      },
      "HD_DEVICE_DRIVER_VERSION": {
        "expression": "0x2502",
        "literalValue": 9474
      },
      "HD_DEVICE_VENDOR": {
        "expression": "0x2503",
        "literalValue": 9475
      },
      "HD_DEVICE_SERIAL_NUMBER": {
        "expression": "0x2504",
        "literalValue": 9476
      },
      "HD_DEVICE_FIRMWARE_VERSION": {
        "expression": "0x2505",
        "literalValue": 9477
      },
      "HD_MAX_WORKSPACE_DIMENSIONS": {
        "expression": "0x2550",
        "literalValue": 9552
      },
      "HD_USABLE_WORKSPACE_DIMENSIONS": {
        "expression": "0x2551",
        "literalValue": 9553
      },
      "HD_TABLETOP_OFFSET": {
        "expression": "0x2552",
        "literalValue": 9554
      },
      "HD_INPUT_DOF": {
        "expression": "0x2553",
        "literalValue": 9555
      },
      "HD_OUTPUT_DOF": {
        "expression": "0x2554",
        "literalValue": 9556
      },
      "HD_CALIBRATION_STYLE": {
        "expression": "0x2555",
        "literalValue": 9557
      },
      "HD_UPDATE_RATE": {
        "expression": "0x2600",
        "literalValue": 9728
      },
      "HD_INSTANTANEOUS_UPDATE_RATE": {
        "expression": "0x2601",
        "literalValue": 9729
      },
      "HD_NOMINAL_MAX_STIFFNESS": {
        "expression": "0x2602",
        "literalValue": 9730
      },
      "HD_NOMINAL_MAX_DAMPING": {
        "expression": "0x2609",
        "literalValue": 9737
      },
      "HD_NOMINAL_MAX_FORCE": {
        "expression": "0x2603",
        "literalValue": 9731
      },
      "HD_NOMINAL_MAX_CONTINUOUS_FORCE": {
        "expression": "0x2604",
        "literalValue": 9732
      },
      "HD_MOTOR_TEMPERATURE": {
        "expression": "0x2605",
        "literalValue": 9733
      },
      "HD_SOFTWARE_VELOCITY_LIMIT": {
        "expression": "0x2606",
        "literalValue": 9734
      },
      "HD_SOFTWARE_FORCE_IMPULSE_LIMIT": {
        "expression": "0x2607",
        "literalValue": 9735
      },
      "HD_FORCE_RAMPING_RATE": {
        "expression": "0x2608",
        "literalValue": 9736
      },
      "HD_NOMINAL_MAX_TORQUE_STIFFNESS": {
        "expression": "0x2620",
        "literalValue": 9760
      },
      "HD_NOMINAL_MAX_TORQUE_DAMPING": {
        "expression": "0x2621",
        "literalValue": 9761
      },
      "HD_NOMINAL_MAX_TORQUE_FORCE": {
        "expression": "0x2622",
        "literalValue": 9762
      },
      "HD_NOMINAL_MAX_TORQUE_CONTINUOUS_FORCE": {
        "expression": "0x2623",
        "literalValue": 9763
      },
      "HD_CURRENT_FORCE": {
        "expression": "0x2700",
        "literalValue": 9984
      },
      "HD_CURRENT_TORQUE": {
        "expression": "0x2701",
        "literalValue": 9985
      },
      "HD_JOINT_ANGLE_REFERENCES": {
        "expression": "0x2702",
        "literalValue": 9986
      },
      "HD_CURRENT_JOINT_TORQUE": {
        "expression": "0x2703",
        "literalValue": 9987
      },
      "HD_CURRENT_GIMBAL_TORQUE": {
        "expression": "0x2704",
        "literalValue": 9988
      },
      "HD_CURRENT_MOTOR_DAC_VALUES": {
        "expression": "0x2750",
        "literalValue": 10064
      },
      "HD_LAST_FORCE": {
        "expression": "0x2800",
        "literalValue": 10240
      },
      "HD_LAST_TORQUE": {
        "expression": "0x2801",
        "literalValue": 10241
      },
      "HD_LAST_JOINT_TORQUE": {
        "expression": "0x2802",
        "literalValue": 10242
      },
      "HD_LAST_GIMBAL_TORQUE": {
        "expression": "0x2803",
        "literalValue": 10243
      },
      "HD_LAST_MOTOR_DAC_VALUES": {
        "expression": "0x2850",
        "literalValue": 10320
      },
      "HD_USER_STATUS_LIGHT": {
        "expression": "0x2900",
        "literalValue": 10496
      },
      "HD_FORCE_OUTPUT": {
        "expression": "0x4000",
        "literalValue": 16384
      },
      "HD_MAX_FORCE_CLAMPING": {
        "expression": "0x4001",
        "literalValue": 16385
      },
      "HD_FORCE_RAMPING": {
        "expression": "0x4002",
        "literalValue": 16386
      },
      "HD_SOFTWARE_FORCE_LIMIT": {
        "expression": "0x4003",
        "literalValue": 16387
      },
      "HD_ONE_FRAME_LIMIT": {
        "expression": "0x4004",
        "literalValue": 16388
      },
      "HD_MAX_SCHEDULER_PRIORITY": {
        "expression": "USHRT_MAX"
      },
      "HD_MIN_SCHEDULER_PRIORITY": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_DEFAULT_SCHEDULER_PRIORITY": {
        "expression": "((HD_MAX_SCHEDULER_PRIORITY + HD_MIN_SCHEDULER_PRIORITY)/2)"
      },
      "HD_CALIBRATION_OK": {
        "expression": "0x5000",
        "literalValue": 20480
      },
      "HD_CALIBRATION_NEEDS_UPDATE": {
        "expression": "0x5001",
        "literalValue": 20481
      },
      "HD_CALIBRATION_NEEDS_MANUAL_INPUT": {
        "expression": "0x5002",
        "literalValue": 20482
      },
      "HD_CALIBRATION_ENCODER_RESET": {
        "expression": "(1 << 0)"
      },
      "HD_CALIBRATION_AUTO": {
        "expression": "(1 << 1)"
      },
      "HD_CALIBRATION_INKWELL": {
        "expression": "(1 << 2)"
      },
      "HD_DEVICE_BUTTON_1": {
        "expression": "(1 << 0)"
      },
      "HD_DEVICE_BUTTON_2": {
        "expression": "(1 << 1)"
      },
      "HD_DEVICE_BUTTON_3": {
        "expression": "(1 << 2)"
      },
      "HD_DEVICE_BUTTON_4": {
        "expression": "(1 << 3)"
      },
      "HD_INVALID_HANDLE": {
        "expression": "0xFFFFFFFF",
        "literalValue": 4294967295
      },
      "HD_DEFAULT_DEVICE": {
        "expression": "NULL"
      },
      "LED_MASK": {
        "expression": "0x07",
        "literalValue": 7
      },
      "LED_STATUS_FAST_GRNYEL": {
        "expression": "0x00",
        "literalValue": 0
      },
      "LED_STATUS_SLOW_YEL": {
        "expression": "0x01",
        "literalValue": 1
      },
      "LED_STATUS_SLOW_GRN": {
        "expression": "0x02",
        "literalValue": 2
      },
      "LED_STATUS_FAST_GRN": {
        "expression": "0x03",
        "literalValue": 3
      },
      "LED_STATUS_SOLID_GRNYEL": {
        "expression": "0x04",
        "literalValue": 4
      },
      "LED_STATUS_SOLID_YEL": {
        "expression": "0x05",
        "literalValue": 5
      },
      "LED_STATUS_SOLID_GRN": {
        "expression": "0x06",
        "literalValue": 6
      },
      "LED_STATUS_FAST_YEL": {
        "expression": "0x07",
        "literalValue": 7
      },
      "HD_CALLBACK_DONE": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_CALLBACK_CONTINUE": {
        "expression": "1",
        "literalValue": 1
      },
      "HD_WAIT_CHECK_STATUS": {
        "expression": "0",
        "literalValue": 0
      },
      "HD_WAIT_INFINITE": {
        "expression": "1",
        "literalValue": 1
      },
      "HL_VERSION_MAJOR_NUMBER": {
        "expression": "3",
        "literalValue": 3
      },
      "HL_VERSION_MINOR_NUMBER": {
        "expression": "30",
        "literalValue": 30
      },
      "HL_TRUE": {
        "expression": "1",
        "literalValue": 1
      },
      "HL_FALSE": {
        "expression": "0",
        "literalValue": 0
      }
    },
    "variables": {
      "HL_NO_ERROR": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_INVALID_ENUM": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_INVALID_VALUE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_INVALID_OPERATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_STACK_OVERFLOW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_STACK_UNDERFLOW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_OUT_OF_MEMORY": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DEVICE_ERROR": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_INVALID_LICENSE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_STIFFNESS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DAMPING": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_STATIC_FRICTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DYNAMIC_FRICTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_TOUCHABLE_FACE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_POPTHROUGH": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_FRONT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_BACK": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_FRONT_AND_BACK": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_TOUCH_MODEL": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_CONTACT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_CONSTRAINT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SNAP_DISTANCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_PROXY_RESOLUTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_HAPTIC_CAMERA_VIEW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_ADAPTIVE_VIEWPORT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_FEEDBACK_BUFFER": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_DEPTH_BUFFER": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_CALLBACK": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_PRIMITIVE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_PROXY_IS_TOUCHING": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_PROXY_TOUCH_NORMAL": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_REACTION_FORCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_FEEDBACK_BUFFER_VERTICES": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_DYNAMIC_SURFACE_CHANGE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_VIEWTOUCH": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_TOUCHWORKSPACE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_MODELVIEW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_USE_GL_MODELVIEW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_VIEWTOUCH_MATRIX": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_TOUCHWORKSPACE_MATRIX": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_MODELVIEW_MATRIX": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_WORKSPACE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_MAX_WORKSPACE_DIMS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_PROXY_POSITION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_PROXY_ROTATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_PROXY_TRANSFORM": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DEVICE_POSITION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DEVICE_ROTATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DEVICE_TRANSFORM": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DEVICE_FORCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DEVICE_TORQUE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_BUTTON1_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_BUTTON2_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_BUTTON3_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SAFETY_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_INKWELL_STATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_DEPTH_OF_PENETRATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_GOLDEN_POSITION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_GOLDEN_RADIUS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_MOTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_1BUTTONDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_1BUTTONUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_2BUTTONDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_2BUTTONUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_3BUTTONDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_3BUTTONUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_SAFETYDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_SAFETYUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_INKWELLDOWN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_INKWELLUP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_TOUCH": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_UNTOUCH": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_CALIBRATION_UPDATE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_CALIBRATION_INPUT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_MOTION_LINEAR_TOLERANCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENT_MOTION_ANGULAR_TOLERANCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_OBJECT_ANY": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_INTERSECT_LS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_CLOSEST_FEATURES": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_LOCAL_FEATURE_POINT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_LOCAL_FEATURE_LINE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_LOCAL_FEATURE_PLANE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_CLIENT_THREAD": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_COLLISION_THREAD": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_HINT_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_MATERIAL_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_TOUCH_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_TRANSFORM_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EVENTS_BIT": {
        "cType": "HLint",
        "kind": "exported-integer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_CALLBACK": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_CONSTANT": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_SPRING": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_VISCOUS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_FRICTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_TYPE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_GAIN": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_MAGNITUDE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_FREQUENCY": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_DURATION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_POSITION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_DIRECTION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_PROPERTY_ACTIVE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_COMPUTE_FORCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_START": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_EFFECT_STOP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_VERSION": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_VENDOR": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_SHAPE_PERSISTENCE": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_TRIANGLES": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_TRIANGLE_STRIP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_QUADS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_QUAD_STRIP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_POLYGON": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_LINES": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_LINE_STRIP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_LINE_LOOP": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_POINTS": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_CW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      },
      "HL_CCW": {
        "cType": "HLenum",
        "kind": "exported-pointer",
        "header": "usr/include/HL/hlDefines.h"
      }
    },
    "types": {
      "HDuint": [
        "unsigned int"
      ],
      "HDboolean": [
        "unsigned char"
      ],
      "HDulong": [
        "unsigned long"
      ],
      "HDushort": [
        "unsigned short"
      ],
      "HDint": [
        "int"
      ],
      "HDfloat": [
        "float"
      ],
      "HDdouble": [
        "double"
      ],
      "HDlong": [
        "long"
      ],
      "HDchar": [
        "char"
      ],
      "HDerror": [
        "unsigned int"
      ],
      "HDenum": [
        "unsigned int"
      ],
      "HHD": [
        "unsigned int"
      ],
      "HDCallbackCode": [
        "unsigned int"
      ],
      "HDSchedulerHandle": [
        "unsigned long"
      ],
      "HDWaitCode": [
        "unsigned int"
      ],
      "HLboolean": [
        "unsigned char",
        "unsigned int"
      ],
      "HLenum": [
        "const char*"
      ],
      "HLbitfield": [
        "unsigned int"
      ],
      "HLbyte": [
        "signed char"
      ],
      "HLshort": [
        "short"
      ],
      "HLint": [
        "int"
      ],
      "HLsizei": [
        "int"
      ],
      "HLubyte": [
        "unsigned char"
      ],
      "HLushort": [
        "unsigned short"
      ],
      "HLulong": [
        "unsigned long"
      ],
      "HLuint": [
        "unsigned int"
      ],
      "HLid": [
        "unsigned long"
      ],
      "HLfloat": [
        "float"
      ],
      "HLclampf": [
        "float"
      ],
      "HLdouble": [
        "double"
      ],
      "HLclampd": [
        "double"
      ],
      "HLvoid": [
        "void"
      ],
      "HHLRC": [
        "void*"
      ],
      "HLcache": [
        "void"
      ],
      "HLgeom": [
        "void"
      ]
    },
    "callbacks": {
      "HDSchedulerCallback": {
        "returnType": "HDCallbackCode",
        "callingConvention": "HDCALLBACK",
        "parameters": "void *pUserData",
        "header": "usr/include/HD/hdScheduler.h"
      },
      "HLcallbackProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "",
        "header": "usr/include/HL/hlTypes.h"
      },
      "HLeventProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "HLenum event, HLuint object, HLenum thread, HLcache *cache, void *userdata",
        "header": "usr/include/HL/hlTypes.h"
      },
      "HLintersectLSProc": {
        "returnType": "HLboolean",
        "callingConvention": "HLCALLBACK",
        "parameters": "const HLdouble startPt[3], const HLdouble endPt[3], HLdouble intersectionPt[3], HLdouble intersectionNormal[3], HLenum *face, void *userdata",
        "header": "usr/include/HL/hlTypes.h"
      },
      "HLclosestFeaturesProc": {
        "returnType": "HLboolean",
        "callingConvention": "HLCALLBACK",
        "parameters": "const HLdouble queryPt[3], const HLdouble targetPt[3], HLgeom *geom, HLdouble closestPt[3], void *userdata",
        "header": "usr/include/HL/hlTypes.h"
      },
      "HLcomputeForceProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "HLdouble force[3], HLcache *cache, void *userdata",
        "header": "usr/include/HL/hlTypes.h"
      },
      "HLstartForceProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "HLcache *cache, void *userdata",
        "header": "usr/include/HL/hlTypes.h"
      },
      "HLstopForceProc": {
        "returnType": "void",
        "callingConvention": "HLCALLBACK",
        "parameters": "HLcache *cache, void *userdata",
        "header": "usr/include/HL/hlTypes.h"
      }
    },
    "structFields": {
      "HDErrorInfo": [
        [
          "HDerror",
          "errorCode"
        ],
        [
          "int",
          "internalErrorCode"
        ],
        [
          "HHD",
          "hHD"
        ]
      ],
      "HLerror": [
        [
          "HLenum",
          "errorCode"
        ],
        [
          "HDErrorInfo",
          "errorInfo"
        ]
      ]
    }
  }
};

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text2) {
  let length = 0;
  for (const c of text2) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/local/native-record.ts
var typed = Object.getPrototypeOf(Uint8Array.prototype);
var get = (key) => Object.getOwnPropertyDescriptor(typed, key).get;
var lengthOf = get("length");
var bufferOf = get("buffer");
var bytesOf = get("byteLength");
var constructors = [
  Int8Array,
  Uint8Array,
  Uint8ClampedArray,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
  Float32Array,
  Float64Array,
  BigInt64Array,
  BigUint64Array
];
var arrays = new Map(
  constructors.map((Type) => [Type.prototype, Type])
);
function snapshotNativeRecord(input, limits, fail2) {
  const { maxBytes, maxValues, maxDepth, maxArray } = limits;
  let bytes = 0, values = 0;
  const active = /* @__PURE__ */ new Set();
  const charge = (n) => {
    bytes += n;
    if (bytes > maxBytes) fail2("capacity");
  };
  const textBytes = (s) => {
    try {
      return utf8Length(s);
    } catch {
      return fail2("format");
    }
  };
  function copy(v, depth) {
    if (++values > maxValues || depth > maxDepth) return fail2("capacity");
    if (v === null || v === void 0 || typeof v === "boolean" || typeof v === "number") {
      charge(8);
      return v;
    }
    if (typeof v === "string") {
      charge(16 + textBytes(v));
      return v;
    }
    if (typeof v === "bigint") {
      const s = String(v);
      charge(16 + s.length);
      return v;
    }
    if (typeof v !== "object" || active.has(v)) return fail2("format");
    const proto = Object.getPrototypeOf(v), Type = arrays.get(proto);
    if (Type && ArrayBuffer.isView(v)) {
      const buffer = bufferOf.call(v), length = lengthOf.call(v);
      if (!(buffer instanceof ArrayBuffer)) return fail2("format");
      if (length > maxArray || values + length > maxValues)
        return fail2("capacity");
      values += length;
      charge(32 + bytesOf.call(v));
      const out2 = new Type(length);
      new Uint8Array(out2.buffer).set(
        new Uint8Array(
          buffer,
          Object.getOwnPropertyDescriptor(typed, "byteOffset").get.call(v),
          bytesOf.call(v)
        )
      );
      if (Reflect.ownKeys(v).some(
        (k) => typeof k !== "string" || !/^(0|[1-9][0-9]*)$/.test(k)
      ))
        return fail2("format");
      return out2;
    }
    const array = Array.isArray(v);
    if (!array && proto !== Object.prototype && proto !== null)
      return fail2("format");
    const keys = Reflect.ownKeys(v);
    if (array && v.length > maxArray) return fail2("capacity");
    if (array && keys.length !== v.length + 1) return fail2("format");
    if (keys.length > maxValues - values) return fail2("capacity");
    charge(32);
    active.add(v);
    const out = array ? [] : /* @__PURE__ */ Object.create(null);
    for (const k of keys) {
      if (array && k === "length") continue;
      if (typeof k !== "string" || ["__proto__", "prototype", "constructor"].includes(k))
        return fail2("format");
      if (array && !/^(0|[1-9][0-9]*)$/.test(k)) return fail2("format");
      const d = Object.getOwnPropertyDescriptor(v, k);
      if (!d.enumerable || !("value" in d)) return fail2("format");
      charge(16 + textBytes(k));
      out[k] = copy(d.value, depth + 1);
    }
    active.delete(v);
    return Object.freeze(out);
  }
  return { value: copy(input, 0), bytes, values };
}

// src/integrations/openhaptics/reads.ts
function real(lengths, phase, reportedUnit, note) {
  return { kind: "real", accessors: ["hdGetDoublev", "hdGetFloatv"], lengths, phase, reportedUnit, note };
}
function integer(lengths, phase, note) {
  return { kind: "int32", accessors: ["hdGetIntegerv"], lengths, phase, reportedUnit: null, note };
}
function flag(phase) {
  return { kind: "boolean-byte", accessors: ["hdGetBooleanv"], lengths: [1], phase, reportedUnit: null, note: "Native unsigned-char value;not coerced into a JS boolean." };
}
function longs(lengths, phase, note) {
  return { kind: "long", accessors: ["hdGetLongv"], lengths, phase, reportedUnit: null, note };
}
var text = { kind: "bytes", accessors: ["hdGetString"], lengths: [], phase: "descriptor", reportedUnit: null, note: "Owned native string bytes;no UTF-8 coercion or pointer crosses this boundary." };
var openHapticsReads = {
  HD_CURRENT_BUTTONS: integer([1], "current", "Native bit mask. The duplicate force-table label in the3.5 manual does not change its integer shape."),
  HD_CURRENT_SAFETY_SWITCH: flag("current"),
  HD_CURRENT_INKWELL_SWITCH: flag("current"),
  HD_CURRENT_ENCODER_VALUES: longs([6], "current", "Selected documented six-count layout only. Do not assume seven-channel raw encoders from a marketed7DOF capability."),
  HD_CURRENT_POSITION: real([3], "current", "mm", "Native device coordinates;not meters or a world-frame projection."),
  HD_CURRENT_VELOCITY: real([3], "current", "mm/s", "SDK-smoothed velocity,not raw accelerometer samples."),
  HD_CURRENT_TRANSFORM: { ...real([16], "current", null, "Flat native4x4 transform;the current table says column-major. No transpose or normalization."), reportedLayout: "column-major" },
  HD_CURRENT_ANGULAR_VELOCITY: real([3], "current", "rad/s", "Native gimbal angular velocity."),
  HD_CURRENT_JOINT_ANGLES: real([3], "current", "rad", "Native armature joint angles,not generic Euler angles."),
  HD_CURRENT_GIMBAL_ANGLES: real([3], "current", "rad", "Native gimbal angles with model-specific axes/signs."),
  HD_USER_STATUS_LIGHT: integer([1], "descriptor", "Native LED mask;no measurement or event is inferred."),
  HD_CURRENT_PINCH_VALUE: { ...real([1], "current", null, "Documented Windows-only normalized pinch encoder;not pressure or calibrated force."), profiles: ["windows-3.5.0-x64"] },
  HD_LAST_PINCH_VALUE: { ...real([1], "last", null, "Documented Windows-only last-frame normalized pinch encoder."), profiles: ["windows-3.5.0-x64"] },
  HD_CURRENT_FORCE: real([3], "current", "N", "Force commanded in this frame;may be zero before a command. Not measured contact force."),
  HD_CURRENT_TORQUE: real([3], "current", "mNm", "Read table says mNm;write table says Nm. Preserve read facts;no managed conversion or torque dispatch."),
  HD_CURRENT_MOTOR_DAC_VALUES: longs([3, 6], "current", "Vendor-deprecated native command counts,not physical force. Native identifier retained as ABI data;no wrapper alias."),
  HD_CURRENT_JOINT_TORQUE: real([3], "current", "mNm", "Native first-three-joint command values,not measured joint load."),
  HD_CURRENT_GIMBAL_TORQUE: real([3], "current", "mNm", "Native gimbal-joint command values,not measured contact load."),
  HD_VERSION: text,
  HD_DEVICE_MODEL_TYPE: text,
  HD_DEVICE_DRIVER_VERSION: text,
  HD_DEVICE_VENDOR: text,
  HD_DEVICE_SERIAL_NUMBER: text,
  HD_MAX_WORKSPACE_DIMENSIONS: real([6], "descriptor", "mm", "Native minX,minY,minZ,maxX,maxY,maxZ order."),
  HD_USABLE_WORKSPACE_DIMENSIONS: real([6], "descriptor", "mm", "Native minX,minY,minZ,maxX,maxY,maxZ order;not recentered."),
  HD_TABLETOP_OFFSET: { kind: "real", accessors: ["hdGetFloatv"], lengths: [1], phase: "descriptor", reportedUnit: "mm", note: "Read table misspells the symbol as HD_TABLETOP_OFFSE;use the actual header spelling." },
  HD_INPUT_DOF: integer([1], "descriptor", "Native sensing DOF;does not prove every parameter is available."),
  HD_OUTPUT_DOF: integer([1], "descriptor", "Native actuation DOF,not sensing channel count."),
  HD_CALIBRATION_STYLE: integer([1], "descriptor", "Bit mask of supported styles;does not perform calibration."),
  HD_LAST_BUTTONS: integer([1], "last", "Previous-frame button mask;not a new event timestamp."),
  HD_LAST_SAFETY_SWITCH: flag("last"),
  HD_LAST_INKWELL_SWITCH: flag("last"),
  HD_LAST_ENCODER_VALUES: longs([6], "last", "Selected documented previous-frame six-count layout."),
  HD_LAST_POSITION: real([3], "last", "mm", "Previous-frame native position."),
  HD_LAST_VELOCITY: real([3], "last", "mm/s", "Previous-frame SDK velocity."),
  HD_LAST_TRANSFORM: { ...real([16], "last", null, "Last-value table says row-major versus column-major for current transform. Preserve flat values;layout equivalence requires native confirmation."), reportedLayout: "row-major" },
  HD_LAST_ANGULAR_VELOCITY: real([3], "last", "rad", "Manual prints rad here versus rad/s for the current variant. Reported text is retained,not treated as a verified physical unit."),
  HD_LAST_JOINT_ANGLES: real([3], "last", "rad", "Previous-frame native armature joint angles."),
  HD_LAST_GIMBAL_ANGLES: real([3], "last", "rad/s", "Manual prints rad/s here versus rad for current gimbal angles. No derivative or conversion is inferred."),
  HD_NOMINAL_MAX_STIFFNESS: real([1], "descriptor", "0 to 1", "Manual reports0..1 rather than a physical stiffness unit. No N/mm interpretation or clamping is invented."),
  HD_NOMINAL_MAX_DAMPING: real([1], "descriptor", "0 to 1", "Manual reports0..1;no damping coefficient units inferred."),
  HD_NOMINAL_MAX_FORCE: real([1], "descriptor", "N", "Native recommended force characteristic,not a live measurement."),
  HD_NOMINAL_MAX_CONTINUOUS_FORCE: real([1], "descriptor", "N", "Native continuous-force characteristic."),
  HD_MOTOR_TEMPERATURE: real([3, 6], "descriptor", "0 to 1", "SDK-predicted normalized motor state,not degrees Celsius. Values are not clamped."),
  HD_SOFTWARE_VELOCITY_LIMIT: real([1], "descriptor", "mm/s", "Configured software limit,not the hardware limit."),
  HD_SOFTWARE_FORCE_IMPULSE_LIMIT: { kind: "real", accessors: ["hdGetFloatv"], lengths: [1], phase: "descriptor", reportedUnit: "N", note: "Read table says N;write table says N/ms. No verified physical unit/conversion is inferred." },
  HD_FORCE_RAMPING_RATE: real([1], "descriptor", "N/s", "Native configured rate;not a control setter."),
  HD_UPDATE_RATE: integer([1], "scheduler", "Reported scheduler update rate in Hz,not a guaranteed application sampling rate."),
  HD_INSTANTANEOUS_UPDATE_RATE: integer([1], "scheduler", "Reported instantaneous native update rate in Hz.")
};
for (const spec of Object.values(openHapticsReads)) {
  Object.freeze(spec.accessors);
  Object.freeze(spec.lengths);
  if ("profiles" in spec) Object.freeze(spec.profiles);
  Object.freeze(spec);
}
Object.freeze(openHapticsReads);
var OpenHapticsError = class extends Error {
  constructor(code, message = `Invalid OpenHaptics ${code}`) {
    super(message);
    this.code = code;
    this.name = "OpenHapticsError";
  }
  code;
};
var own = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
function fail(code) {
  throw new OpenHapticsError(code);
}
function record(v) {
  return !!v && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v);
}
var inRange = (v, min, max) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
var vector = (v) => Array.isArray(v) || v instanceof Float32Array || v instanceof Float64Array || v instanceof Int32Array || v instanceof Uint32Array || v instanceof Uint8Array || v instanceof BigInt64Array;
function decodeOpenHapticsRead(parameter, input) {
  if (typeof parameter !== "string" || !own(openHapticsReads, parameter)) return fail("parameter");
  const { value: raw } = snapshotNativeRecord(input, { maxBytes: 65536, maxValues: 4096, maxDepth: 16, maxArray: 1024 }, fail);
  if (!record(raw)) return fail("format");
  if (raw.profile !== "windows-3.5.0-x64" && raw.profile !== "linux-3.4-0-amd64") return fail("profile");
  const spec = openHapticsReads[parameter];
  if ("profiles" in spec && !spec.profiles.includes(raw.profile)) return fail("profile");
  if (typeof raw.accessor !== "string" || !spec.accessors.includes(raw.accessor)) return fail("accessor");
  if (!inRange(raw.deviceHandle, 0, 4294967294) || typeof raw.errorsComplete !== "boolean" || !Array.isArray(raw.errors)) return fail("format");
  if (raw.errors.length > 64) return fail("capacity");
  const errors = [];
  for (const e of raw.errors) {
    if (!record(e) || !inRange(e.errorCode, 1, 4294967295) || !inRange(e.internalErrorCode, -2147483648, 2147483647) || !inRange(e.hHD, 0, 4294967295)) return fail("format");
    errors.push({ errorCode: e.errorCode, internalErrorCode: e.internalErrorCode, hHD: e.hHD });
  }
  const base = { parameter, profile: raw.profile, deviceHandle: raw.deviceHandle, accessor: raw.accessor, errors, errorsComplete: raw.errorsComplete, raw };
  if (!raw.errorsComplete || errors.length) return { ...base, kind: raw.errorsComplete ? "error" : "incomplete" };
  const values = raw.values;
  if (spec.kind === "bytes") {
    if (!(values instanceof Uint8Array)) return fail("format");
    if (values.length > 1024) return fail("capacity");
    return { ...base, kind: "success", values };
  }
  if (!vector(values) || !spec.lengths.includes(values.length)) return fail("format");
  const normalized = [];
  for (let i = 0; i < values.length; i++) {
    if (!own(values, i)) return fail("format");
    const v = values[i];
    if (spec.kind === "long") {
      if (typeof v !== "bigint" && !(typeof v === "number" && Number.isSafeInteger(v))) return fail("format");
      const n = BigInt(v), bits = raw.profile === "windows-3.5.0-x64" ? 32n : 64n;
      if (n < -(1n << bits - 1n) || n > (1n << bits - 1n) - 1n) return fail("format");
      normalized.push(n);
    } else {
      if (typeof v !== "number" || !Number.isFinite(v)) return fail("format");
      if (spec.kind === "int32" && !inRange(v, -2147483648, 2147483647) || spec.kind === "boolean-byte" && !inRange(v, 0, 255) || raw.accessor === "hdGetFloatv" && !Number.isFinite(Math.fround(v))) return fail("format");
      normalized.push(v);
    }
  }
  return { ...base, kind: "success", values: normalized };
}
export {
  OpenHapticsError,
  decodeOpenHapticsRead,
  openHapticsCatalogs,
  openHapticsReads
};
