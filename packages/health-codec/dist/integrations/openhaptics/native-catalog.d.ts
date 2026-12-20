export declare const openHapticsCatalogs: {
    readonly "windows-3.5.0-x64": {
        readonly functions: {
            readonly hdInitDevice: {
                readonly library: "HD";
                readonly returnType: "HHD";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDstring pConfigName"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdMakeCurrentDevice: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdDisableDevice: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetCurrentDevice: {
                readonly library: "HD";
                readonly returnType: "HHD";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdBeginFrame: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdEndFrame: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetError: {
                readonly library: "HD";
                readonly returnType: "HDErrorInfo";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetErrorString: {
                readonly library: "HD";
                readonly returnType: "HDstring";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDerror errorCode"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdEnable: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum cap"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdDisable: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum cap"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdIsEnabled: {
                readonly library: "HD";
                readonly returnType: "HDboolean";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum cap"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetBooleanv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDboolean *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetIntegerv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDint *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetFloatv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDfloat *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetDoublev: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDdouble *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetLongv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDlong *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdGetString: {
                readonly library: "HD";
                readonly returnType: "HDstring";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdSetBooleanv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDboolean *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdSetIntegerv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDint *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdSetFloatv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDfloat *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdSetDoublev: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDdouble *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdSetLongv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDlong *params"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdCheckCalibration: {
                readonly library: "HD";
                readonly returnType: "HDenum";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdCheckCalibrationStyle: {
                readonly library: "HD";
                readonly returnType: "HDenum";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdUpdateCalibrationMessage: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum style"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdUpdateCalibration: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum style"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdScaleGimbalAngles: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDdouble scaleX", "HDdouble scaleY", "HDdouble scaleZ", "HDdouble nT[16]"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdDeploymentLicense: {
                readonly library: "HD";
                readonly returnType: "HDboolean";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["const char* vendorName", "const char* applicationName", "const char* password"];
                readonly header: "include/HD/hdDevice.h";
            };
            readonly hdStartScheduler: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly hdStopScheduler: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly hdSetSchedulerRate: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDulong nRate"];
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly hdScheduleSynchronous: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDSchedulerCallback pCallback", "void *pUserData", "HDushort nPriority"];
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly hdScheduleAsynchronous: {
                readonly library: "HD";
                readonly returnType: "HDSchedulerHandle";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDSchedulerCallback pCallback", "void *pUserData", "HDushort nPriority"];
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly hdUnschedule: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDSchedulerHandle hHandle"];
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly hdWaitForCompletion: {
                readonly library: "HD";
                readonly returnType: "HDboolean";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDSchedulerHandle hHandle", "HDWaitCode param"];
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly hdGetSchedulerTimeStamp: {
                readonly library: "HD";
                readonly returnType: "HDdouble";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly hlCreateContext: {
                readonly library: "HL";
                readonly returnType: "HHLRC";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlDeleteContext: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HHLRC hHLRC"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlMakeCurrent: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HHLRC hHLRC"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlContextDevice: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetCurrentContext: {
                readonly library: "HL";
                readonly returnType: "HHLRC";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetCurrentDevice: {
                readonly library: "HL";
                readonly returnType: "HHD";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlBeginFrame: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEndFrame: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEnable: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum cap"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlDisable: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum cap"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlIsEnabled: {
                readonly library: "HL";
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum cap"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetBooleanv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLboolean *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetDoublev: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLdouble *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetIntegerv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLint *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetError: {
                readonly library: "HL";
                readonly returnType: "HLerror";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetString: {
                readonly library: "HL";
                readonly returnType: "const HLubyte *";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum name"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetShapeBooleanv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shapeId", "HLenum pname", "HLboolean *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetShapeDoublev: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shapeId", "HLenum pname", "HLdouble *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlHinti: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum target", "HLint value"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlHintb: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum target", "HLboolean value"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlCacheGetBooleanv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLcache *cache", "HLenum pname", "HLboolean *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlCacheGetDoublev: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLcache *cache", "HLenum pname", "HLdouble *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGenShapes: {
                readonly library: "HL";
                readonly returnType: "HLuint";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLsizei range"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlDeleteShapes: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shape", "HLsizei range"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlIsShape: {
                readonly library: "HL";
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shape"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlBeginShape: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum type", "HLuint shape"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEndShape: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlCallShape: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shape"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlMaterialf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum face", "HLenum pname", "HLfloat param"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetMaterialfv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum face", "HLenum pname", "HLfloat *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlTouchableFace: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum mode"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlTouchModel: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum mode"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlTouchModelf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLfloat param"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlPushAttrib: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLbitfield mask"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlPopAttrib: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGenEffects: {
                readonly library: "HL";
                readonly returnType: "HLuint";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLsizei range"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlDeleteEffects: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect", "HLsizei range"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlIsEffect: {
                readonly library: "HL";
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlTriggerEffect: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum type"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlStartEffect: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum type", "HLuint effect"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlStopEffect: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlUpdateEffect: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEffectd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLdouble param"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEffecti: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLint param"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEffectdv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "const HLdouble *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEffectiv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "const HLint *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetEffectdv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect", "HLenum pname", "HLdouble *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetEffectiv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect", "HLenum pname", "HLint *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlGetEffectbv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect", "HLenum pname", "HLboolean *param"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlProxydv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "const HLdouble *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlProxyf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLfloat param"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlMatrixMode: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum mode"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlPushMatrix: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlPopMatrix: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlTranslated: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble x", "HLdouble y", "HLdouble z"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlTranslatef: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLfloat x", "HLfloat y", "HLfloat z"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlRotated: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble angle", "HLdouble x", "HLdouble y", "HLdouble z"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlRotatef: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLfloat angle", "HLfloat x", "HLfloat y", "HLfloat z"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlScaled: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble x", "HLdouble y", "HLdouble z"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlScalef: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLfloat x", "HLfloat y", "HLfloat z"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlLoadIdentity: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlLoadMatrixd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLdouble *m"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlLoadMatrixf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLfloat *m"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlMultMatrixd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLdouble *m"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlMultMatrixf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLfloat *m"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlOrtho: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble left", "HLdouble right", "HLdouble bottom", "HLdouble top", "HLdouble zNear", "HLdouble zFar"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlWorkspace: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble left", "HLdouble bottom", "HLdouble back", "HLdouble right", "HLdouble top", "HLdouble front"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlLocalFeature1fv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLgeom *geom", "HLenum type", "const HLfloat *v"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlLocalFeature1dv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLgeom *geom", "HLenum type", "const HLdouble *v"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlLocalFeature2fv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLgeom *geom", "HLenum type", "const HLfloat *v1", "const HLfloat *v2"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlLocalFeature2dv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLgeom *geom", "HLenum type", "const HLdouble *v1", "const HLdouble *v2"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlCallback: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum type", "HLcallbackProc fn", "void *userdata"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlAddEventCallback: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum event", "HLuint object", "HLenum thread", "HLeventProc fn", "void *userdata"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlRemoveEventCallback: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum event", "HLuint object", "HLenum thread", "HLeventProc fn"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlCheckEvents: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEventd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLdouble param"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlUpdateCalibration: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlDeploymentLicense: {
                readonly library: "HL";
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const char* vendorName", "const char* applicationName", "const char* password"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlDumpScene: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const char* filename"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlBegin: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum mode"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlEnd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "include/HL/hl.h";
            };
            readonly hlVertex3f: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLfloat x", "HLfloat y", "HLfloat z"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlVertex3fv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLfloat *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlVertex3d: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble x", "HLdouble y", "HLdouble z"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlVertex3dv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLdouble *params"];
                readonly header: "include/HL/hl.h";
            };
            readonly hlFrontFace: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum face"];
                readonly header: "include/HL/hl.h";
            };
        };
        readonly macros: {
            readonly HD_TRUE: {
                readonly expression: "1";
                readonly literalValue: 1;
            };
            readonly HD_FALSE: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_VERSION_MAJOR_NUMBER: {
                readonly expression: "3";
                readonly literalValue: 3;
            };
            readonly HD_VERSION_MINOR_NUMBER: {
                readonly expression: "30";
                readonly literalValue: 30;
            };
            readonly HD_VERSION_BUILD_NUMBER: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_SUCCESS: {
                readonly expression: "0x0000";
                readonly literalValue: 0;
            };
            readonly HD_INVALID_ENUM: {
                readonly expression: "0x0100";
                readonly literalValue: 256;
            };
            readonly HD_INVALID_VALUE: {
                readonly expression: "0x0101";
                readonly literalValue: 257;
            };
            readonly HD_INVALID_OPERATION: {
                readonly expression: "0x0102";
                readonly literalValue: 258;
            };
            readonly HD_INVALID_INPUT_TYPE: {
                readonly expression: "0x0103";
                readonly literalValue: 259;
            };
            readonly HD_BAD_HANDLE: {
                readonly expression: "0x0104";
                readonly literalValue: 260;
            };
            readonly HD_WARM_MOTORS: {
                readonly expression: "0x0200";
                readonly literalValue: 512;
            };
            readonly HD_EXCEEDED_MAX_FORCE: {
                readonly expression: "0x0201";
                readonly literalValue: 513;
            };
            readonly HD_EXCEEDED_MAX_FORCE_IMPULSE: {
                readonly expression: "0x0202";
                readonly literalValue: 514;
            };
            readonly HD_EXCEEDED_MAX_VELOCITY: {
                readonly expression: "0x0203";
                readonly literalValue: 515;
            };
            readonly HD_FORCE_ERROR: {
                readonly expression: "0x0204";
                readonly literalValue: 516;
            };
            readonly HD_DEVICE_FAULT: {
                readonly expression: "0x0300";
                readonly literalValue: 768;
            };
            readonly HD_DEVICE_ALREADY_INITIATED: {
                readonly expression: "0x0301";
                readonly literalValue: 769;
            };
            readonly HD_COMM_ERROR: {
                readonly expression: "0x0302";
                readonly literalValue: 770;
            };
            readonly HD_COMM_CONFIG_ERROR: {
                readonly expression: "0x0303";
                readonly literalValue: 771;
            };
            readonly HD_TIMER_ERROR: {
                readonly expression: "0x0304";
                readonly literalValue: 772;
            };
            readonly HD_ILLEGAL_BEGIN: {
                readonly expression: "0x0400";
                readonly literalValue: 1024;
            };
            readonly HD_ILLEGAL_END: {
                readonly expression: "0x0401";
                readonly literalValue: 1025;
            };
            readonly HD_FRAME_ERROR: {
                readonly expression: "0x0402";
                readonly literalValue: 1026;
            };
            readonly HD_INVALID_PRIORITY: {
                readonly expression: "0x0500";
                readonly literalValue: 1280;
            };
            readonly HD_SCHEDULER_FULL: {
                readonly expression: "0x0501";
                readonly literalValue: 1281;
            };
            readonly HD_INVALID_LICENSE: {
                readonly expression: "0x0600";
                readonly literalValue: 1536;
            };
            readonly HD_CURRENT_BUTTONS: {
                readonly expression: "0x2000";
                readonly literalValue: 8192;
            };
            readonly HD_CURRENT_SAFETY_SWITCH: {
                readonly expression: "0x2001";
                readonly literalValue: 8193;
            };
            readonly HD_CURRENT_INKWELL_SWITCH: {
                readonly expression: "0x2002";
                readonly literalValue: 8194;
            };
            readonly HD_CURRENT_ENCODER_VALUES: {
                readonly expression: "0x2010";
                readonly literalValue: 8208;
            };
            readonly HD_CURRENT_PINCH_VALUE: {
                readonly expression: "0x2011";
                readonly literalValue: 8209;
            };
            readonly HD_LAST_PINCH_VALUE: {
                readonly expression: "0x2012";
                readonly literalValue: 8210;
            };
            readonly HD_CURRENT_POSITION: {
                readonly expression: "0x2050";
                readonly literalValue: 8272;
            };
            readonly HD_CURRENT_VELOCITY: {
                readonly expression: "0x2051";
                readonly literalValue: 8273;
            };
            readonly HD_CURRENT_TRANSFORM: {
                readonly expression: "0x2052";
                readonly literalValue: 8274;
            };
            readonly HD_CURRENT_ANGULAR_VELOCITY: {
                readonly expression: "0x2053";
                readonly literalValue: 8275;
            };
            readonly HD_CURRENT_JACOBIAN: {
                readonly expression: "0x2054";
                readonly literalValue: 8276;
            };
            readonly HD_CURRENT_JOINT_ANGLES: {
                readonly expression: "0x2100";
                readonly literalValue: 8448;
            };
            readonly HD_CURRENT_GIMBAL_ANGLES: {
                readonly expression: "0x2150";
                readonly literalValue: 8528;
            };
            readonly HD_LAST_BUTTONS: {
                readonly expression: "0x2200";
                readonly literalValue: 8704;
            };
            readonly HD_LAST_SAFETY_SWITCH: {
                readonly expression: "0x2201";
                readonly literalValue: 8705;
            };
            readonly HD_LAST_INKWELL_SWITCH: {
                readonly expression: "0x2202";
                readonly literalValue: 8706;
            };
            readonly HD_LAST_ENCODER_VALUES: {
                readonly expression: "0x2210";
                readonly literalValue: 8720;
            };
            readonly HD_LAST_POSITION: {
                readonly expression: "0x2250";
                readonly literalValue: 8784;
            };
            readonly HD_LAST_VELOCITY: {
                readonly expression: "0x2251";
                readonly literalValue: 8785;
            };
            readonly HD_LAST_TRANSFORM: {
                readonly expression: "0x2252";
                readonly literalValue: 8786;
            };
            readonly HD_LAST_ANGULAR_VELOCITY: {
                readonly expression: "0x2253";
                readonly literalValue: 8787;
            };
            readonly HD_LAST_JACOBIAN: {
                readonly expression: "0x2254";
                readonly literalValue: 8788;
            };
            readonly HD_LAST_JOINT_ANGLES: {
                readonly expression: "0x2300";
                readonly literalValue: 8960;
            };
            readonly HD_LAST_GIMBAL_ANGLES: {
                readonly expression: "0x2350";
                readonly literalValue: 9040;
            };
            readonly HD_VERSION: {
                readonly expression: "0x2500";
                readonly literalValue: 9472;
            };
            readonly HD_DEVICE_MODEL_TYPE: {
                readonly expression: "0x2501";
                readonly literalValue: 9473;
            };
            readonly HD_DEVICE_DRIVER_VERSION: {
                readonly expression: "0x2502";
                readonly literalValue: 9474;
            };
            readonly HD_DEVICE_VENDOR: {
                readonly expression: "0x2503";
                readonly literalValue: 9475;
            };
            readonly HD_DEVICE_SERIAL_NUMBER: {
                readonly expression: "0x2504";
                readonly literalValue: 9476;
            };
            readonly HD_DEVICE_FIRMWARE_VERSION: {
                readonly expression: "0x2505";
                readonly literalValue: 9477;
            };
            readonly HD_MAX_WORKSPACE_DIMENSIONS: {
                readonly expression: "0x2550";
                readonly literalValue: 9552;
            };
            readonly HD_USABLE_WORKSPACE_DIMENSIONS: {
                readonly expression: "0x2551";
                readonly literalValue: 9553;
            };
            readonly HD_TABLETOP_OFFSET: {
                readonly expression: "0x2552";
                readonly literalValue: 9554;
            };
            readonly HD_INPUT_DOF: {
                readonly expression: "0x2553";
                readonly literalValue: 9555;
            };
            readonly HD_OUTPUT_DOF: {
                readonly expression: "0x2554";
                readonly literalValue: 9556;
            };
            readonly HD_CALIBRATION_STYLE: {
                readonly expression: "0x2555";
                readonly literalValue: 9557;
            };
            readonly HD_UPDATE_RATE: {
                readonly expression: "0x2600";
                readonly literalValue: 9728;
            };
            readonly HD_INSTANTANEOUS_UPDATE_RATE: {
                readonly expression: "0x2601";
                readonly literalValue: 9729;
            };
            readonly HD_NOMINAL_MAX_STIFFNESS: {
                readonly expression: "0x2602";
                readonly literalValue: 9730;
            };
            readonly HD_NOMINAL_MAX_DAMPING: {
                readonly expression: "0x2609";
                readonly literalValue: 9737;
            };
            readonly HD_NOMINAL_MAX_FORCE: {
                readonly expression: "0x2603";
                readonly literalValue: 9731;
            };
            readonly HD_NOMINAL_MAX_CONTINUOUS_FORCE: {
                readonly expression: "0x2604";
                readonly literalValue: 9732;
            };
            readonly HD_MOTOR_TEMPERATURE: {
                readonly expression: "0x2605";
                readonly literalValue: 9733;
            };
            readonly HD_SOFTWARE_VELOCITY_LIMIT: {
                readonly expression: "0x2606";
                readonly literalValue: 9734;
            };
            readonly HD_SOFTWARE_FORCE_IMPULSE_LIMIT: {
                readonly expression: "0x2607";
                readonly literalValue: 9735;
            };
            readonly HD_FORCE_RAMPING_RATE: {
                readonly expression: "0x2608";
                readonly literalValue: 9736;
            };
            readonly HD_NOMINAL_MAX_TORQUE_STIFFNESS: {
                readonly expression: "0x2620";
                readonly literalValue: 9760;
            };
            readonly HD_NOMINAL_MAX_TORQUE_DAMPING: {
                readonly expression: "0x2621";
                readonly literalValue: 9761;
            };
            readonly HD_NOMINAL_MAX_TORQUE_FORCE: {
                readonly expression: "0x2622";
                readonly literalValue: 9762;
            };
            readonly HD_NOMINAL_MAX_TORQUE_CONTINUOUS_FORCE: {
                readonly expression: "0x2623";
                readonly literalValue: 9763;
            };
            readonly HD_CURRENT_FORCE: {
                readonly expression: "0x2700";
                readonly literalValue: 9984;
            };
            readonly HD_CURRENT_TORQUE: {
                readonly expression: "0x2701";
                readonly literalValue: 9985;
            };
            readonly HD_JOINT_ANGLE_REFERENCES: {
                readonly expression: "0x2702";
                readonly literalValue: 9986;
            };
            readonly HD_CURRENT_JOINT_TORQUE: {
                readonly expression: "0x2703";
                readonly literalValue: 9987;
            };
            readonly HD_CURRENT_GIMBAL_TORQUE: {
                readonly expression: "0x2704";
                readonly literalValue: 9988;
            };
            readonly HD_CURRENT_MOTOR_DAC_VALUES: {
                readonly expression: "0x2750";
                readonly literalValue: 10064;
            };
            readonly HD_LAST_FORCE: {
                readonly expression: "0x2800";
                readonly literalValue: 10240;
            };
            readonly HD_LAST_TORQUE: {
                readonly expression: "0x2801";
                readonly literalValue: 10241;
            };
            readonly HD_LAST_JOINT_TORQUE: {
                readonly expression: "0x2802";
                readonly literalValue: 10242;
            };
            readonly HD_LAST_GIMBAL_TORQUE: {
                readonly expression: "0x2803";
                readonly literalValue: 10243;
            };
            readonly HD_LAST_MOTOR_DAC_VALUES: {
                readonly expression: "0x2850";
                readonly literalValue: 10320;
            };
            readonly HD_USER_STATUS_LIGHT: {
                readonly expression: "0x2900";
                readonly literalValue: 10496;
            };
            readonly HD_FORCE_OUTPUT: {
                readonly expression: "0x4000";
                readonly literalValue: 16384;
            };
            readonly HD_MAX_FORCE_CLAMPING: {
                readonly expression: "0x4001";
                readonly literalValue: 16385;
            };
            readonly HD_FORCE_RAMPING: {
                readonly expression: "0x4002";
                readonly literalValue: 16386;
            };
            readonly HD_SOFTWARE_FORCE_LIMIT: {
                readonly expression: "0x4003";
                readonly literalValue: 16387;
            };
            readonly HD_ONE_FRAME_LIMIT: {
                readonly expression: "0x4004";
                readonly literalValue: 16388;
            };
            readonly HD_MAX_SCHEDULER_PRIORITY: {
                readonly expression: "USHRT_MAX";
            };
            readonly HD_MIN_SCHEDULER_PRIORITY: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_DEFAULT_SCHEDULER_PRIORITY: {
                readonly expression: "((HD_MAX_SCHEDULER_PRIORITY + HD_MIN_SCHEDULER_PRIORITY)/2)";
            };
            readonly HD_CALIBRATION_OK: {
                readonly expression: "0x5000";
                readonly literalValue: 20480;
            };
            readonly HD_CALIBRATION_NEEDS_UPDATE: {
                readonly expression: "0x5001";
                readonly literalValue: 20481;
            };
            readonly HD_CALIBRATION_NEEDS_MANUAL_INPUT: {
                readonly expression: "0x5002";
                readonly literalValue: 20482;
            };
            readonly HD_CALIBRATION_ENCODER_RESET: {
                readonly expression: "(1 << 0)";
            };
            readonly HD_CALIBRATION_AUTO: {
                readonly expression: "(1 << 1)";
            };
            readonly HD_CALIBRATION_INKWELL: {
                readonly expression: "(1 << 2)";
            };
            readonly HD_DEVICE_BUTTON_1: {
                readonly expression: "(1 << 0)";
            };
            readonly HD_DEVICE_BUTTON_2: {
                readonly expression: "(1 << 1)";
            };
            readonly HD_DEVICE_BUTTON_3: {
                readonly expression: "(1 << 2)";
            };
            readonly HD_DEVICE_BUTTON_4: {
                readonly expression: "(1 << 3)";
            };
            readonly HD_INVALID_HANDLE: {
                readonly expression: "0xFFFFFFFF";
                readonly literalValue: 4294967295;
            };
            readonly HD_DEFAULT_DEVICE: {
                readonly expression: "NULL";
            };
            readonly LED_MASK: {
                readonly expression: "0x07";
                readonly literalValue: 7;
            };
            readonly LED_STATUS_FAST_GRNYEL: {
                readonly expression: "0x00";
                readonly literalValue: 0;
            };
            readonly LED_STATUS_SLOW_YEL: {
                readonly expression: "0x01";
                readonly literalValue: 1;
            };
            readonly LED_STATUS_SLOW_GRN: {
                readonly expression: "0x02";
                readonly literalValue: 2;
            };
            readonly LED_STATUS_FAST_GRN: {
                readonly expression: "0x03";
                readonly literalValue: 3;
            };
            readonly LED_STATUS_SOLID_GRNYEL: {
                readonly expression: "0x04";
                readonly literalValue: 4;
            };
            readonly LED_STATUS_SOLID_YEL: {
                readonly expression: "0x05";
                readonly literalValue: 5;
            };
            readonly LED_STATUS_SOLID_GRN: {
                readonly expression: "0x06";
                readonly literalValue: 6;
            };
            readonly LED_STATUS_FAST_YEL: {
                readonly expression: "0x07";
                readonly literalValue: 7;
            };
            readonly HD_CALLBACK_DONE: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_CALLBACK_CONTINUE: {
                readonly expression: "1";
                readonly literalValue: 1;
            };
            readonly HD_WAIT_CHECK_STATUS: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_WAIT_INFINITE: {
                readonly expression: "1";
                readonly literalValue: 1;
            };
            readonly HL_VERSION_MAJOR_NUMBER: {
                readonly expression: "3";
                readonly literalValue: 3;
            };
            readonly HL_VERSION_MINOR_NUMBER: {
                readonly expression: "30";
                readonly literalValue: 30;
            };
            readonly HL_TRUE: {
                readonly expression: "1";
                readonly literalValue: 1;
            };
            readonly HL_FALSE: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
        };
        readonly variables: {
            readonly HL_NO_ERROR: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_INVALID_ENUM: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_INVALID_VALUE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_INVALID_OPERATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_STACK_OVERFLOW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_STACK_UNDERFLOW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_OUT_OF_MEMORY: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_ERROR: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_INVALID_LICENSE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_STIFFNESS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DAMPING: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_STATIC_FRICTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DYNAMIC_FRICTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_TOUCHABLE_FACE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_POPTHROUGH: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_FRONT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_BACK: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_FRONT_AND_BACK: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_TOUCH_MODEL: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_CONTACT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_CONSTRAINT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SNAP_DISTANCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_PROXY_RESOLUTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_HAPTIC_CAMERA_VIEW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_ADAPTIVE_VIEWPORT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_FEEDBACK_BUFFER: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_DEPTH_BUFFER: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_CALLBACK: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_PRIMITIVE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_PROXY_IS_TOUCHING: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_PROXY_TOUCH_NORMAL: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_REACTION_FORCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_FEEDBACK_BUFFER_VERTICES: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_DYNAMIC_SURFACE_CHANGE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_VIEWTOUCH: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_TOUCHWORKSPACE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_MODELVIEW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_USE_GL_MODELVIEW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_VIEWTOUCH_MATRIX: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_TOUCHWORKSPACE_MATRIX: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_MODELVIEW_MATRIX: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_WORKSPACE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_MAX_WORKSPACE_DIMS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_PROXY_POSITION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_PROXY_ROTATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_PROXY_TRANSFORM: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_POSITION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_ROTATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_TRANSFORM: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_FORCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_TORQUE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_BUTTON1_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_BUTTON2_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_BUTTON3_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SAFETY_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_INKWELL_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_DEPTH_OF_PENETRATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_GOLDEN_POSITION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_GOLDEN_RADIUS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_MOTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_1BUTTONDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_1BUTTONUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_2BUTTONDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_2BUTTONUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_3BUTTONDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_3BUTTONUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_SAFETYDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_SAFETYUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_INKWELLDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_INKWELLUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_TOUCH: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_UNTOUCH: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_CALIBRATION_UPDATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_CALIBRATION_INPUT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_MOTION_LINEAR_TOLERANCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENT_MOTION_ANGULAR_TOLERANCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_OBJECT_ANY: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_INTERSECT_LS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_CLOSEST_FEATURES: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_LOCAL_FEATURE_POINT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_LOCAL_FEATURE_LINE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_LOCAL_FEATURE_PLANE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_CLIENT_THREAD: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_COLLISION_THREAD: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_HINT_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_MATERIAL_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_TOUCH_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_TRANSFORM_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EVENTS_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_CALLBACK: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_CONSTANT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_SPRING: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_VISCOUS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_FRICTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_TYPE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_GAIN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_MAGNITUDE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_FREQUENCY: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_DURATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_POSITION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_DIRECTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_ACTIVE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_COMPUTE_FORCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_START: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_STOP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_VERSION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_VENDOR: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_PERSISTENCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_TRIANGLES: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_TRIANGLE_STRIP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_QUADS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_QUAD_STRIP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_POLYGON: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_LINES: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_LINE_STRIP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_LINE_LOOP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_POINTS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_CW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
            readonly HL_CCW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "include/HL/hlDefines.h";
            };
        };
        readonly types: {
            readonly HDuint: readonly ["unsigned int"];
            readonly HDboolean: readonly ["unsigned char"];
            readonly HDulong: readonly ["unsigned long"];
            readonly HDushort: readonly ["unsigned short"];
            readonly HDint: readonly ["int"];
            readonly HDfloat: readonly ["float"];
            readonly HDdouble: readonly ["double"];
            readonly HDlong: readonly ["long"];
            readonly HDchar: readonly ["char"];
            readonly HDerror: readonly ["unsigned int"];
            readonly HDenum: readonly ["unsigned int"];
            readonly HHD: readonly ["unsigned int"];
            readonly HDCallbackCode: readonly ["unsigned int"];
            readonly HDSchedulerHandle: readonly ["unsigned long"];
            readonly HDWaitCode: readonly ["unsigned int"];
            readonly HLboolean: readonly ["unsigned char", "unsigned int"];
            readonly HLenum: readonly ["const char*"];
            readonly HLbitfield: readonly ["unsigned int"];
            readonly HLbyte: readonly ["signed char"];
            readonly HLshort: readonly ["short"];
            readonly HLint: readonly ["int"];
            readonly HLsizei: readonly ["int"];
            readonly HLubyte: readonly ["unsigned char"];
            readonly HLushort: readonly ["unsigned short"];
            readonly HLulong: readonly ["unsigned long"];
            readonly HLuint: readonly ["unsigned int"];
            readonly HLid: readonly ["unsigned long"];
            readonly HLfloat: readonly ["float"];
            readonly HLclampf: readonly ["float"];
            readonly HLdouble: readonly ["double"];
            readonly HLclampd: readonly ["double"];
            readonly HLvoid: readonly ["void"];
            readonly HHLRC: readonly ["void*"];
            readonly HLcache: readonly ["void"];
            readonly HLgeom: readonly ["void"];
        };
        readonly callbacks: {
            readonly HDSchedulerCallback: {
                readonly returnType: "HDCallbackCode";
                readonly callingConvention: "HDCALLBACK";
                readonly parameters: "void *pUserData";
                readonly header: "include/HD/hdScheduler.h";
            };
            readonly HLcallbackProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "";
                readonly header: "include/HL/hlTypes.h";
            };
            readonly HLeventProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "HLenum event, HLuint object, HLenum thread, HLcache *cache, void *userdata";
                readonly header: "include/HL/hlTypes.h";
            };
            readonly HLintersectLSProc: {
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "const HLdouble startPt[3], const HLdouble endPt[3], HLdouble intersectionPt[3], HLdouble intersectionNormal[3], HLenum *face, void *userdata";
                readonly header: "include/HL/hlTypes.h";
            };
            readonly HLclosestFeaturesProc: {
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "const HLdouble queryPt[3], const HLdouble targetPt[3], HLgeom *geom, HLdouble closestPt[3], void *userdata";
                readonly header: "include/HL/hlTypes.h";
            };
            readonly HLcomputeForceProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "HLdouble force[3], HLcache *cache, void *userdata";
                readonly header: "include/HL/hlTypes.h";
            };
            readonly HLstartForceProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "HLcache *cache, void *userdata";
                readonly header: "include/HL/hlTypes.h";
            };
            readonly HLstopForceProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "HLcache *cache, void *userdata";
                readonly header: "include/HL/hlTypes.h";
            };
        };
        readonly structFields: {
            readonly HDErrorInfo: readonly [readonly ["HDerror", "errorCode"], readonly ["int", "internalErrorCode"], readonly ["HHD", "hHD"]];
            readonly HLerror: readonly [readonly ["HLenum", "errorCode"], readonly ["HDErrorInfo", "errorInfo"]];
        };
    };
    readonly "linux-3.4-0-amd64": {
        readonly functions: {
            readonly hdInitDevice: {
                readonly library: "HD";
                readonly returnType: "HHD";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDstring pConfigName"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdMakeCurrentDevice: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdDisableDevice: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetCurrentDevice: {
                readonly library: "HD";
                readonly returnType: "HHD";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdBeginFrame: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdEndFrame: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetError: {
                readonly library: "HD";
                readonly returnType: "HDErrorInfo";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetErrorString: {
                readonly library: "HD";
                readonly returnType: "HDstring";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDerror errorCode"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdEnable: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum cap"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdDisable: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum cap"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdIsEnabled: {
                readonly library: "HD";
                readonly returnType: "HDboolean";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum cap"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetBooleanv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDboolean *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetIntegerv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDint *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetFloatv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDfloat *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetDoublev: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDdouble *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetLongv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "HDlong *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdGetString: {
                readonly library: "HD";
                readonly returnType: "HDstring";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdSetBooleanv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDboolean *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdSetIntegerv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDint *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdSetFloatv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDfloat *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdSetDoublev: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDdouble *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdSetLongv: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum pname", "const HDlong *params"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdCheckCalibration: {
                readonly library: "HD";
                readonly returnType: "HDenum";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdCheckCalibrationStyle: {
                readonly library: "HD";
                readonly returnType: "HDenum";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdUpdateCalibrationMessage: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum style"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdUpdateCalibration: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDenum style"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdScaleGimbalAngles: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDdouble scaleX", "HDdouble scaleY", "HDdouble scaleZ", "HDdouble nT[16]"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdDeploymentLicense: {
                readonly library: "HD";
                readonly returnType: "HDboolean";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["const char* vendorName", "const char* applicationName", "const char* password"];
                readonly header: "usr/include/HD/hdDevice.h";
            };
            readonly hdStartScheduler: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly hdStopScheduler: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly hdSetSchedulerRate: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDulong nRate"];
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly hdScheduleSynchronous: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDSchedulerCallback pCallback", "void *pUserData", "HDushort nPriority"];
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly hdScheduleAsynchronous: {
                readonly library: "HD";
                readonly returnType: "HDSchedulerHandle";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDSchedulerCallback pCallback", "void *pUserData", "HDushort nPriority"];
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly hdUnschedule: {
                readonly library: "HD";
                readonly returnType: "void";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDSchedulerHandle hHandle"];
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly hdWaitForCompletion: {
                readonly library: "HD";
                readonly returnType: "HDboolean";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly ["HDSchedulerHandle hHandle", "HDWaitCode param"];
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly hdGetSchedulerTimeStamp: {
                readonly library: "HD";
                readonly returnType: "HDdouble";
                readonly callingConvention: "HDAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly hlCreateContext: {
                readonly library: "HL";
                readonly returnType: "HHLRC";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlDeleteContext: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HHLRC hHLRC"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlMakeCurrent: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HHLRC hHLRC"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlContextDevice: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HHD hHD"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetCurrentContext: {
                readonly library: "HL";
                readonly returnType: "HHLRC";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetCurrentDevice: {
                readonly library: "HL";
                readonly returnType: "HHD";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlBeginFrame: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEndFrame: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEnable: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum cap"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlDisable: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum cap"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlIsEnabled: {
                readonly library: "HL";
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum cap"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetBooleanv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLboolean *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetDoublev: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLdouble *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetIntegerv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLint *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetError: {
                readonly library: "HL";
                readonly returnType: "HLerror";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetString: {
                readonly library: "HL";
                readonly returnType: "const HLubyte *";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum name"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetShapeBooleanv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shapeId", "HLenum pname", "HLboolean *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetShapeDoublev: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shapeId", "HLenum pname", "HLdouble *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlHinti: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum target", "HLint value"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlHintb: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum target", "HLboolean value"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlCacheGetBooleanv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLcache *cache", "HLenum pname", "HLboolean *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlCacheGetDoublev: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLcache *cache", "HLenum pname", "HLdouble *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGenShapes: {
                readonly library: "HL";
                readonly returnType: "HLuint";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLsizei range"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlDeleteShapes: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shape", "HLsizei range"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlIsShape: {
                readonly library: "HL";
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shape"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlBeginShape: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum type", "HLuint shape"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEndShape: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlCallShape: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint shape"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlMaterialf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum face", "HLenum pname", "HLfloat param"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetMaterialfv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum face", "HLenum pname", "HLfloat *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlTouchableFace: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum mode"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlTouchModel: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum mode"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlTouchModelf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLfloat param"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlPushAttrib: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLbitfield mask"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlPopAttrib: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGenEffects: {
                readonly library: "HL";
                readonly returnType: "HLuint";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLsizei range"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlDeleteEffects: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect", "HLsizei range"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlIsEffect: {
                readonly library: "HL";
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlTriggerEffect: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum type"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlStartEffect: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum type", "HLuint effect"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlStopEffect: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlUpdateEffect: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEffectd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLdouble param"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEffecti: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLint param"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEffectdv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "const HLdouble *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEffectiv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "const HLint *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetEffectdv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect", "HLenum pname", "HLdouble *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetEffectiv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect", "HLenum pname", "HLint *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlGetEffectbv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLuint effect", "HLenum pname", "HLboolean *param"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlProxydv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "const HLdouble *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlProxyf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLfloat param"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlMatrixMode: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum mode"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlPushMatrix: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlPopMatrix: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlTranslated: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble x", "HLdouble y", "HLdouble z"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlTranslatef: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLfloat x", "HLfloat y", "HLfloat z"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlRotated: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble angle", "HLdouble x", "HLdouble y", "HLdouble z"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlRotatef: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLfloat angle", "HLfloat x", "HLfloat y", "HLfloat z"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlScaled: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble x", "HLdouble y", "HLdouble z"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlScalef: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLfloat x", "HLfloat y", "HLfloat z"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlLoadIdentity: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlLoadMatrixd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLdouble *m"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlLoadMatrixf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLfloat *m"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlMultMatrixd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLdouble *m"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlMultMatrixf: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLfloat *m"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlOrtho: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble left", "HLdouble right", "HLdouble bottom", "HLdouble top", "HLdouble zNear", "HLdouble zFar"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlWorkspace: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble left", "HLdouble bottom", "HLdouble back", "HLdouble right", "HLdouble top", "HLdouble front"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlLocalFeature1fv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLgeom *geom", "HLenum type", "const HLfloat *v"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlLocalFeature1dv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLgeom *geom", "HLenum type", "const HLdouble *v"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlLocalFeature2fv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLgeom *geom", "HLenum type", "const HLfloat *v1", "const HLfloat *v2"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlLocalFeature2dv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLgeom *geom", "HLenum type", "const HLdouble *v1", "const HLdouble *v2"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlCallback: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum type", "HLcallbackProc fn", "void *userdata"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlAddEventCallback: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum event", "HLuint object", "HLenum thread", "HLeventProc fn", "void *userdata"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlRemoveEventCallback: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum event", "HLuint object", "HLenum thread", "HLeventProc fn"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlCheckEvents: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEventd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum pname", "HLdouble param"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlUpdateCalibration: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlDeploymentLicense: {
                readonly library: "HL";
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const char* vendorName", "const char* applicationName", "const char* password"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlDumpScene: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const char* filename"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlBegin: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum mode"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlEnd: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly [];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlVertex3f: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLfloat x", "HLfloat y", "HLfloat z"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlVertex3fv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLfloat *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlVertex3d: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLdouble x", "HLdouble y", "HLdouble z"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlVertex3dv: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["const HLdouble *params"];
                readonly header: "usr/include/HL/hl.h";
            };
            readonly hlFrontFace: {
                readonly library: "HL";
                readonly returnType: "void";
                readonly callingConvention: "HLAPIENTRY";
                readonly parameters: readonly ["HLenum face"];
                readonly header: "usr/include/HL/hl.h";
            };
        };
        readonly macros: {
            readonly HD_TRUE: {
                readonly expression: "1";
                readonly literalValue: 1;
            };
            readonly HD_FALSE: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_VERSION_MAJOR_NUMBER: {
                readonly expression: "3";
                readonly literalValue: 3;
            };
            readonly HD_VERSION_MINOR_NUMBER: {
                readonly expression: "30";
                readonly literalValue: 30;
            };
            readonly HD_VERSION_BUILD_NUMBER: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_SUCCESS: {
                readonly expression: "0x0000";
                readonly literalValue: 0;
            };
            readonly HD_INVALID_ENUM: {
                readonly expression: "0x0100";
                readonly literalValue: 256;
            };
            readonly HD_INVALID_VALUE: {
                readonly expression: "0x0101";
                readonly literalValue: 257;
            };
            readonly HD_INVALID_OPERATION: {
                readonly expression: "0x0102";
                readonly literalValue: 258;
            };
            readonly HD_INVALID_INPUT_TYPE: {
                readonly expression: "0x0103";
                readonly literalValue: 259;
            };
            readonly HD_BAD_HANDLE: {
                readonly expression: "0x0104";
                readonly literalValue: 260;
            };
            readonly HD_WARM_MOTORS: {
                readonly expression: "0x0200";
                readonly literalValue: 512;
            };
            readonly HD_EXCEEDED_MAX_FORCE: {
                readonly expression: "0x0201";
                readonly literalValue: 513;
            };
            readonly HD_EXCEEDED_MAX_FORCE_IMPULSE: {
                readonly expression: "0x0202";
                readonly literalValue: 514;
            };
            readonly HD_EXCEEDED_MAX_VELOCITY: {
                readonly expression: "0x0203";
                readonly literalValue: 515;
            };
            readonly HD_FORCE_ERROR: {
                readonly expression: "0x0204";
                readonly literalValue: 516;
            };
            readonly HD_DEVICE_FAULT: {
                readonly expression: "0x0300";
                readonly literalValue: 768;
            };
            readonly HD_DEVICE_ALREADY_INITIATED: {
                readonly expression: "0x0301";
                readonly literalValue: 769;
            };
            readonly HD_COMM_ERROR: {
                readonly expression: "0x0302";
                readonly literalValue: 770;
            };
            readonly HD_COMM_CONFIG_ERROR: {
                readonly expression: "0x0303";
                readonly literalValue: 771;
            };
            readonly HD_TIMER_ERROR: {
                readonly expression: "0x0304";
                readonly literalValue: 772;
            };
            readonly HD_ILLEGAL_BEGIN: {
                readonly expression: "0x0400";
                readonly literalValue: 1024;
            };
            readonly HD_ILLEGAL_END: {
                readonly expression: "0x0401";
                readonly literalValue: 1025;
            };
            readonly HD_FRAME_ERROR: {
                readonly expression: "0x0402";
                readonly literalValue: 1026;
            };
            readonly HD_INVALID_PRIORITY: {
                readonly expression: "0x0500";
                readonly literalValue: 1280;
            };
            readonly HD_SCHEDULER_FULL: {
                readonly expression: "0x0501";
                readonly literalValue: 1281;
            };
            readonly HD_INVALID_LICENSE: {
                readonly expression: "0x0600";
                readonly literalValue: 1536;
            };
            readonly HD_CURRENT_BUTTONS: {
                readonly expression: "0x2000";
                readonly literalValue: 8192;
            };
            readonly HD_CURRENT_SAFETY_SWITCH: {
                readonly expression: "0x2001";
                readonly literalValue: 8193;
            };
            readonly HD_CURRENT_INKWELL_SWITCH: {
                readonly expression: "0x2002";
                readonly literalValue: 8194;
            };
            readonly HD_CURRENT_ENCODER_VALUES: {
                readonly expression: "0x2010";
                readonly literalValue: 8208;
            };
            readonly HD_CURRENT_PINCH_VALUE: {
                readonly expression: "0x2011";
                readonly literalValue: 8209;
            };
            readonly HD_LAST_PINCH_VALUE: {
                readonly expression: "0x2012";
                readonly literalValue: 8210;
            };
            readonly HD_CURRENT_POSITION: {
                readonly expression: "0x2050";
                readonly literalValue: 8272;
            };
            readonly HD_CURRENT_VELOCITY: {
                readonly expression: "0x2051";
                readonly literalValue: 8273;
            };
            readonly HD_CURRENT_TRANSFORM: {
                readonly expression: "0x2052";
                readonly literalValue: 8274;
            };
            readonly HD_CURRENT_ANGULAR_VELOCITY: {
                readonly expression: "0x2053";
                readonly literalValue: 8275;
            };
            readonly HD_CURRENT_JACOBIAN: {
                readonly expression: "0x2054";
                readonly literalValue: 8276;
            };
            readonly HD_CURRENT_JOINT_ANGLES: {
                readonly expression: "0x2100";
                readonly literalValue: 8448;
            };
            readonly HD_CURRENT_GIMBAL_ANGLES: {
                readonly expression: "0x2150";
                readonly literalValue: 8528;
            };
            readonly HD_LAST_BUTTONS: {
                readonly expression: "0x2200";
                readonly literalValue: 8704;
            };
            readonly HD_LAST_SAFETY_SWITCH: {
                readonly expression: "0x2201";
                readonly literalValue: 8705;
            };
            readonly HD_LAST_INKWELL_SWITCH: {
                readonly expression: "0x2202";
                readonly literalValue: 8706;
            };
            readonly HD_LAST_ENCODER_VALUES: {
                readonly expression: "0x2210";
                readonly literalValue: 8720;
            };
            readonly HD_LAST_POSITION: {
                readonly expression: "0x2250";
                readonly literalValue: 8784;
            };
            readonly HD_LAST_VELOCITY: {
                readonly expression: "0x2251";
                readonly literalValue: 8785;
            };
            readonly HD_LAST_TRANSFORM: {
                readonly expression: "0x2252";
                readonly literalValue: 8786;
            };
            readonly HD_LAST_ANGULAR_VELOCITY: {
                readonly expression: "0x2253";
                readonly literalValue: 8787;
            };
            readonly HD_LAST_JACOBIAN: {
                readonly expression: "0x2254";
                readonly literalValue: 8788;
            };
            readonly HD_LAST_JOINT_ANGLES: {
                readonly expression: "0x2300";
                readonly literalValue: 8960;
            };
            readonly HD_LAST_GIMBAL_ANGLES: {
                readonly expression: "0x2350";
                readonly literalValue: 9040;
            };
            readonly HD_VERSION: {
                readonly expression: "0x2500";
                readonly literalValue: 9472;
            };
            readonly HD_DEVICE_MODEL_TYPE: {
                readonly expression: "0x2501";
                readonly literalValue: 9473;
            };
            readonly HD_DEVICE_DRIVER_VERSION: {
                readonly expression: "0x2502";
                readonly literalValue: 9474;
            };
            readonly HD_DEVICE_VENDOR: {
                readonly expression: "0x2503";
                readonly literalValue: 9475;
            };
            readonly HD_DEVICE_SERIAL_NUMBER: {
                readonly expression: "0x2504";
                readonly literalValue: 9476;
            };
            readonly HD_DEVICE_FIRMWARE_VERSION: {
                readonly expression: "0x2505";
                readonly literalValue: 9477;
            };
            readonly HD_MAX_WORKSPACE_DIMENSIONS: {
                readonly expression: "0x2550";
                readonly literalValue: 9552;
            };
            readonly HD_USABLE_WORKSPACE_DIMENSIONS: {
                readonly expression: "0x2551";
                readonly literalValue: 9553;
            };
            readonly HD_TABLETOP_OFFSET: {
                readonly expression: "0x2552";
                readonly literalValue: 9554;
            };
            readonly HD_INPUT_DOF: {
                readonly expression: "0x2553";
                readonly literalValue: 9555;
            };
            readonly HD_OUTPUT_DOF: {
                readonly expression: "0x2554";
                readonly literalValue: 9556;
            };
            readonly HD_CALIBRATION_STYLE: {
                readonly expression: "0x2555";
                readonly literalValue: 9557;
            };
            readonly HD_UPDATE_RATE: {
                readonly expression: "0x2600";
                readonly literalValue: 9728;
            };
            readonly HD_INSTANTANEOUS_UPDATE_RATE: {
                readonly expression: "0x2601";
                readonly literalValue: 9729;
            };
            readonly HD_NOMINAL_MAX_STIFFNESS: {
                readonly expression: "0x2602";
                readonly literalValue: 9730;
            };
            readonly HD_NOMINAL_MAX_DAMPING: {
                readonly expression: "0x2609";
                readonly literalValue: 9737;
            };
            readonly HD_NOMINAL_MAX_FORCE: {
                readonly expression: "0x2603";
                readonly literalValue: 9731;
            };
            readonly HD_NOMINAL_MAX_CONTINUOUS_FORCE: {
                readonly expression: "0x2604";
                readonly literalValue: 9732;
            };
            readonly HD_MOTOR_TEMPERATURE: {
                readonly expression: "0x2605";
                readonly literalValue: 9733;
            };
            readonly HD_SOFTWARE_VELOCITY_LIMIT: {
                readonly expression: "0x2606";
                readonly literalValue: 9734;
            };
            readonly HD_SOFTWARE_FORCE_IMPULSE_LIMIT: {
                readonly expression: "0x2607";
                readonly literalValue: 9735;
            };
            readonly HD_FORCE_RAMPING_RATE: {
                readonly expression: "0x2608";
                readonly literalValue: 9736;
            };
            readonly HD_NOMINAL_MAX_TORQUE_STIFFNESS: {
                readonly expression: "0x2620";
                readonly literalValue: 9760;
            };
            readonly HD_NOMINAL_MAX_TORQUE_DAMPING: {
                readonly expression: "0x2621";
                readonly literalValue: 9761;
            };
            readonly HD_NOMINAL_MAX_TORQUE_FORCE: {
                readonly expression: "0x2622";
                readonly literalValue: 9762;
            };
            readonly HD_NOMINAL_MAX_TORQUE_CONTINUOUS_FORCE: {
                readonly expression: "0x2623";
                readonly literalValue: 9763;
            };
            readonly HD_CURRENT_FORCE: {
                readonly expression: "0x2700";
                readonly literalValue: 9984;
            };
            readonly HD_CURRENT_TORQUE: {
                readonly expression: "0x2701";
                readonly literalValue: 9985;
            };
            readonly HD_JOINT_ANGLE_REFERENCES: {
                readonly expression: "0x2702";
                readonly literalValue: 9986;
            };
            readonly HD_CURRENT_JOINT_TORQUE: {
                readonly expression: "0x2703";
                readonly literalValue: 9987;
            };
            readonly HD_CURRENT_GIMBAL_TORQUE: {
                readonly expression: "0x2704";
                readonly literalValue: 9988;
            };
            readonly HD_CURRENT_MOTOR_DAC_VALUES: {
                readonly expression: "0x2750";
                readonly literalValue: 10064;
            };
            readonly HD_LAST_FORCE: {
                readonly expression: "0x2800";
                readonly literalValue: 10240;
            };
            readonly HD_LAST_TORQUE: {
                readonly expression: "0x2801";
                readonly literalValue: 10241;
            };
            readonly HD_LAST_JOINT_TORQUE: {
                readonly expression: "0x2802";
                readonly literalValue: 10242;
            };
            readonly HD_LAST_GIMBAL_TORQUE: {
                readonly expression: "0x2803";
                readonly literalValue: 10243;
            };
            readonly HD_LAST_MOTOR_DAC_VALUES: {
                readonly expression: "0x2850";
                readonly literalValue: 10320;
            };
            readonly HD_USER_STATUS_LIGHT: {
                readonly expression: "0x2900";
                readonly literalValue: 10496;
            };
            readonly HD_FORCE_OUTPUT: {
                readonly expression: "0x4000";
                readonly literalValue: 16384;
            };
            readonly HD_MAX_FORCE_CLAMPING: {
                readonly expression: "0x4001";
                readonly literalValue: 16385;
            };
            readonly HD_FORCE_RAMPING: {
                readonly expression: "0x4002";
                readonly literalValue: 16386;
            };
            readonly HD_SOFTWARE_FORCE_LIMIT: {
                readonly expression: "0x4003";
                readonly literalValue: 16387;
            };
            readonly HD_ONE_FRAME_LIMIT: {
                readonly expression: "0x4004";
                readonly literalValue: 16388;
            };
            readonly HD_MAX_SCHEDULER_PRIORITY: {
                readonly expression: "USHRT_MAX";
            };
            readonly HD_MIN_SCHEDULER_PRIORITY: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_DEFAULT_SCHEDULER_PRIORITY: {
                readonly expression: "((HD_MAX_SCHEDULER_PRIORITY + HD_MIN_SCHEDULER_PRIORITY)/2)";
            };
            readonly HD_CALIBRATION_OK: {
                readonly expression: "0x5000";
                readonly literalValue: 20480;
            };
            readonly HD_CALIBRATION_NEEDS_UPDATE: {
                readonly expression: "0x5001";
                readonly literalValue: 20481;
            };
            readonly HD_CALIBRATION_NEEDS_MANUAL_INPUT: {
                readonly expression: "0x5002";
                readonly literalValue: 20482;
            };
            readonly HD_CALIBRATION_ENCODER_RESET: {
                readonly expression: "(1 << 0)";
            };
            readonly HD_CALIBRATION_AUTO: {
                readonly expression: "(1 << 1)";
            };
            readonly HD_CALIBRATION_INKWELL: {
                readonly expression: "(1 << 2)";
            };
            readonly HD_DEVICE_BUTTON_1: {
                readonly expression: "(1 << 0)";
            };
            readonly HD_DEVICE_BUTTON_2: {
                readonly expression: "(1 << 1)";
            };
            readonly HD_DEVICE_BUTTON_3: {
                readonly expression: "(1 << 2)";
            };
            readonly HD_DEVICE_BUTTON_4: {
                readonly expression: "(1 << 3)";
            };
            readonly HD_INVALID_HANDLE: {
                readonly expression: "0xFFFFFFFF";
                readonly literalValue: 4294967295;
            };
            readonly HD_DEFAULT_DEVICE: {
                readonly expression: "NULL";
            };
            readonly LED_MASK: {
                readonly expression: "0x07";
                readonly literalValue: 7;
            };
            readonly LED_STATUS_FAST_GRNYEL: {
                readonly expression: "0x00";
                readonly literalValue: 0;
            };
            readonly LED_STATUS_SLOW_YEL: {
                readonly expression: "0x01";
                readonly literalValue: 1;
            };
            readonly LED_STATUS_SLOW_GRN: {
                readonly expression: "0x02";
                readonly literalValue: 2;
            };
            readonly LED_STATUS_FAST_GRN: {
                readonly expression: "0x03";
                readonly literalValue: 3;
            };
            readonly LED_STATUS_SOLID_GRNYEL: {
                readonly expression: "0x04";
                readonly literalValue: 4;
            };
            readonly LED_STATUS_SOLID_YEL: {
                readonly expression: "0x05";
                readonly literalValue: 5;
            };
            readonly LED_STATUS_SOLID_GRN: {
                readonly expression: "0x06";
                readonly literalValue: 6;
            };
            readonly LED_STATUS_FAST_YEL: {
                readonly expression: "0x07";
                readonly literalValue: 7;
            };
            readonly HD_CALLBACK_DONE: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_CALLBACK_CONTINUE: {
                readonly expression: "1";
                readonly literalValue: 1;
            };
            readonly HD_WAIT_CHECK_STATUS: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
            readonly HD_WAIT_INFINITE: {
                readonly expression: "1";
                readonly literalValue: 1;
            };
            readonly HL_VERSION_MAJOR_NUMBER: {
                readonly expression: "3";
                readonly literalValue: 3;
            };
            readonly HL_VERSION_MINOR_NUMBER: {
                readonly expression: "30";
                readonly literalValue: 30;
            };
            readonly HL_TRUE: {
                readonly expression: "1";
                readonly literalValue: 1;
            };
            readonly HL_FALSE: {
                readonly expression: "0";
                readonly literalValue: 0;
            };
        };
        readonly variables: {
            readonly HL_NO_ERROR: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_INVALID_ENUM: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_INVALID_VALUE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_INVALID_OPERATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_STACK_OVERFLOW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_STACK_UNDERFLOW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_OUT_OF_MEMORY: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_ERROR: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_INVALID_LICENSE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_STIFFNESS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DAMPING: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_STATIC_FRICTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DYNAMIC_FRICTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_TOUCHABLE_FACE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_POPTHROUGH: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_FRONT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_BACK: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_FRONT_AND_BACK: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_TOUCH_MODEL: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_CONTACT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_CONSTRAINT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SNAP_DISTANCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_PROXY_RESOLUTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_HAPTIC_CAMERA_VIEW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_ADAPTIVE_VIEWPORT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_FEEDBACK_BUFFER: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_DEPTH_BUFFER: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_CALLBACK: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_PRIMITIVE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_PROXY_IS_TOUCHING: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_PROXY_TOUCH_NORMAL: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_REACTION_FORCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_FEEDBACK_BUFFER_VERTICES: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_DYNAMIC_SURFACE_CHANGE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_VIEWTOUCH: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_TOUCHWORKSPACE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_MODELVIEW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_USE_GL_MODELVIEW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_VIEWTOUCH_MATRIX: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_TOUCHWORKSPACE_MATRIX: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_MODELVIEW_MATRIX: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_WORKSPACE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_MAX_WORKSPACE_DIMS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_PROXY_POSITION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_PROXY_ROTATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_PROXY_TRANSFORM: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_POSITION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_ROTATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_TRANSFORM: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_FORCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DEVICE_TORQUE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_BUTTON1_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_BUTTON2_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_BUTTON3_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SAFETY_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_INKWELL_STATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_DEPTH_OF_PENETRATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_GOLDEN_POSITION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_GOLDEN_RADIUS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_MOTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_1BUTTONDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_1BUTTONUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_2BUTTONDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_2BUTTONUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_3BUTTONDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_3BUTTONUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_SAFETYDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_SAFETYUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_INKWELLDOWN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_INKWELLUP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_TOUCH: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_UNTOUCH: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_CALIBRATION_UPDATE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_CALIBRATION_INPUT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_MOTION_LINEAR_TOLERANCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENT_MOTION_ANGULAR_TOLERANCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_OBJECT_ANY: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_INTERSECT_LS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_CLOSEST_FEATURES: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_LOCAL_FEATURE_POINT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_LOCAL_FEATURE_LINE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_LOCAL_FEATURE_PLANE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_CLIENT_THREAD: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_COLLISION_THREAD: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_HINT_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_MATERIAL_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_TOUCH_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_TRANSFORM_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EVENTS_BIT: {
                readonly cType: "HLint";
                readonly kind: "exported-integer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_CALLBACK: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_CONSTANT: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_SPRING: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_VISCOUS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_FRICTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_TYPE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_GAIN: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_MAGNITUDE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_FREQUENCY: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_DURATION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_POSITION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_DIRECTION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_PROPERTY_ACTIVE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_COMPUTE_FORCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_START: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_EFFECT_STOP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_VERSION: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_VENDOR: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_SHAPE_PERSISTENCE: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_TRIANGLES: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_TRIANGLE_STRIP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_QUADS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_QUAD_STRIP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_POLYGON: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_LINES: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_LINE_STRIP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_LINE_LOOP: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_POINTS: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_CW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
            readonly HL_CCW: {
                readonly cType: "HLenum";
                readonly kind: "exported-pointer";
                readonly header: "usr/include/HL/hlDefines.h";
            };
        };
        readonly types: {
            readonly HDuint: readonly ["unsigned int"];
            readonly HDboolean: readonly ["unsigned char"];
            readonly HDulong: readonly ["unsigned long"];
            readonly HDushort: readonly ["unsigned short"];
            readonly HDint: readonly ["int"];
            readonly HDfloat: readonly ["float"];
            readonly HDdouble: readonly ["double"];
            readonly HDlong: readonly ["long"];
            readonly HDchar: readonly ["char"];
            readonly HDerror: readonly ["unsigned int"];
            readonly HDenum: readonly ["unsigned int"];
            readonly HHD: readonly ["unsigned int"];
            readonly HDCallbackCode: readonly ["unsigned int"];
            readonly HDSchedulerHandle: readonly ["unsigned long"];
            readonly HDWaitCode: readonly ["unsigned int"];
            readonly HLboolean: readonly ["unsigned char", "unsigned int"];
            readonly HLenum: readonly ["const char*"];
            readonly HLbitfield: readonly ["unsigned int"];
            readonly HLbyte: readonly ["signed char"];
            readonly HLshort: readonly ["short"];
            readonly HLint: readonly ["int"];
            readonly HLsizei: readonly ["int"];
            readonly HLubyte: readonly ["unsigned char"];
            readonly HLushort: readonly ["unsigned short"];
            readonly HLulong: readonly ["unsigned long"];
            readonly HLuint: readonly ["unsigned int"];
            readonly HLid: readonly ["unsigned long"];
            readonly HLfloat: readonly ["float"];
            readonly HLclampf: readonly ["float"];
            readonly HLdouble: readonly ["double"];
            readonly HLclampd: readonly ["double"];
            readonly HLvoid: readonly ["void"];
            readonly HHLRC: readonly ["void*"];
            readonly HLcache: readonly ["void"];
            readonly HLgeom: readonly ["void"];
        };
        readonly callbacks: {
            readonly HDSchedulerCallback: {
                readonly returnType: "HDCallbackCode";
                readonly callingConvention: "HDCALLBACK";
                readonly parameters: "void *pUserData";
                readonly header: "usr/include/HD/hdScheduler.h";
            };
            readonly HLcallbackProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "";
                readonly header: "usr/include/HL/hlTypes.h";
            };
            readonly HLeventProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "HLenum event, HLuint object, HLenum thread, HLcache *cache, void *userdata";
                readonly header: "usr/include/HL/hlTypes.h";
            };
            readonly HLintersectLSProc: {
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "const HLdouble startPt[3], const HLdouble endPt[3], HLdouble intersectionPt[3], HLdouble intersectionNormal[3], HLenum *face, void *userdata";
                readonly header: "usr/include/HL/hlTypes.h";
            };
            readonly HLclosestFeaturesProc: {
                readonly returnType: "HLboolean";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "const HLdouble queryPt[3], const HLdouble targetPt[3], HLgeom *geom, HLdouble closestPt[3], void *userdata";
                readonly header: "usr/include/HL/hlTypes.h";
            };
            readonly HLcomputeForceProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "HLdouble force[3], HLcache *cache, void *userdata";
                readonly header: "usr/include/HL/hlTypes.h";
            };
            readonly HLstartForceProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "HLcache *cache, void *userdata";
                readonly header: "usr/include/HL/hlTypes.h";
            };
            readonly HLstopForceProc: {
                readonly returnType: "void";
                readonly callingConvention: "HLCALLBACK";
                readonly parameters: "HLcache *cache, void *userdata";
                readonly header: "usr/include/HL/hlTypes.h";
            };
        };
        readonly structFields: {
            readonly HDErrorInfo: readonly [readonly ["HDerror", "errorCode"], readonly ["int", "internalErrorCode"], readonly ["HHD", "hHD"]];
            readonly HLerror: readonly [readonly ["HLenum", "errorCode"], readonly ["HDErrorInfo", "errorInfo"]];
        };
    };
};
export type OpenHapticsProfile = keyof typeof openHapticsCatalogs;
export type OpenHapticsFunction = keyof (typeof openHapticsCatalogs)[OpenHapticsProfile]["functions"];
export type OpenHapticsFunctionInfo<P extends OpenHapticsProfile, N extends OpenHapticsFunction> = (typeof openHapticsCatalogs)[P]["functions"][N];
