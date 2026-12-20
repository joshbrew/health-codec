export declare const forceDimensionFunctions: {
    readonly dhdErrorGetLast: {
        readonly library: "dhd";
        readonly section: "errors";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 78;
    };
    readonly dhdErrorGetLastStr: {
        readonly library: "dhd";
        readonly section: "errors";
        readonly returnType: "const char*";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 79;
    };
    readonly dhdErrorGetStr: {
        readonly library: "dhd";
        readonly section: "errors";
        readonly returnType: "const char*";
        readonly parameters: readonly ["int error"];
        readonly header: "include/dhdc.h";
        readonly line: 80;
    };
    readonly dhdEnableSimulator: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "void";
        readonly parameters: readonly ["bool on"];
        readonly header: "include/dhdc.h";
        readonly line: 217;
    };
    readonly dhdGetDeviceCount: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 218;
    };
    readonly dhdGetAvailableCount: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 219;
    };
    readonly dhdSetDevice: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID"];
        readonly header: "include/dhdc.h";
        readonly line: 220;
    };
    readonly dhdGetDeviceID: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 221;
    };
    readonly dhdGetSerialNumber: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort *sn", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 222;
    };
    readonly dhdOpen: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 223;
    };
    readonly dhdOpenType: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int type"];
        readonly header: "include/dhdc.h";
        readonly line: 224;
    };
    readonly dhdOpenSerial: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int serial"];
        readonly header: "include/dhdc.h";
        readonly line: 225;
    };
    readonly dhdOpenID: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID"];
        readonly header: "include/dhdc.h";
        readonly line: 226;
    };
    readonly dhdClose: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 227;
    };
    readonly dhdCheckControllerMemory: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 228;
    };
    readonly dhdStop: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 229;
    };
    readonly dhdGetComMode: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 230;
    };
    readonly dhdEnableForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["uchar val", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 231;
    };
    readonly dhdEnableGripperForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["uchar val", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 232;
    };
    readonly dhdGetSystemType: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 233;
    };
    readonly dhdGetSystemRev: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 234;
    };
    readonly dhdGetSystemName: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "const char*";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 235;
    };
    readonly dhdGetVersion: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *ver", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 236;
    };
    readonly dhdGetVersionStr: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char* buffer", "size_t size", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 237;
    };
    readonly dhdGetSDKVersion: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "void";
        readonly parameters: readonly ["int *major", "int *minor", "int *release", "int *revision"];
        readonly header: "include/dhdc.h";
        readonly line: 238;
    };
    readonly dhdGetSDKVersionStr: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "const char*";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 239;
    };
    readonly dhdGetComponentVersionStr: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["uint32_t component", "char* buffer", "size_t size", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 240;
    };
    readonly dhdGetStatus: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int status[DHD_MAX_STATUS]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 241;
    };
    readonly dhdGetDeviceAngleRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 242;
    };
    readonly dhdGetDeviceAngleDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 243;
    };
    readonly dhdGetEffectorMass: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *mass", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 244;
    };
    readonly dhdGetSystemCounter: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "ulong";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 245;
    };
    readonly dhdGetButton: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int index", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 246;
    };
    readonly dhdGetButtonMask: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "uint";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 247;
    };
    readonly dhdSetOutput: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["uint output", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 248;
    };
    readonly dhdIsLeftHanded: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 249;
    };
    readonly dhdHasBase: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 250;
    };
    readonly dhdHasWrist: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 251;
    };
    readonly dhdHasActiveWrist: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 252;
    };
    readonly dhdHasGripper: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 253;
    };
    readonly dhdHasActiveGripper: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 254;
    };
    readonly dhdReset: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 255;
    };
    readonly dhdResetWrist: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 256;
    };
    readonly dhdWaitForReset: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int timeout = 0", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 257;
    };
    readonly dhdSetStandardGravity: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double g", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 258;
    };
    readonly dhdSetGravityCompensation: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int val = DHD_ON", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 259;
    };
    readonly dhdSetBrakes: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int val = DHD_ON", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 260;
    };
    readonly dhdSetDeviceAngleRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 261;
    };
    readonly dhdSetDeviceAngleDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 262;
    };
    readonly dhdSetEffectorMass: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double mass", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 263;
    };
    readonly dhdGetPosition: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *px", "double *py", "double *pz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 264;
    };
    readonly dhdGetForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *fx", "double *fy", "double *fz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 265;
    };
    readonly dhdSetForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 266;
    };
    readonly dhdGetOrientationRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *oa", "double *ob", "double *og", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 267;
    };
    readonly dhdGetOrientationDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *oa", "double *ob", "double *og", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 268;
    };
    readonly dhdGetPositionAndOrientationRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *px", "double *py", "double *pz", "double *oa", "double *ob", "double *og", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 269;
    };
    readonly dhdGetPositionAndOrientationDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *px", "double *py", "double *pz", "double *oa", "double *ob", "double *og", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 270;
    };
    readonly dhdGetPositionAndOrientationFrame: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *px", "double *py", "double *pz", "double matrix[3][3]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 271;
    };
    readonly dhdGetForceAndTorque: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *fx", "double *fy", "double *fz", "double *tx", "double *ty", "double *tz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 272;
    };
    readonly dhdSetForceAndTorque: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "double tx", "double ty", "double tz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 273;
    };
    readonly dhdGetOrientationFrame: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double matrix[3][3]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 274;
    };
    readonly dhdGetGripperAngleDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *a", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 275;
    };
    readonly dhdGetGripperAngleRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *a", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 276;
    };
    readonly dhdGetGripperGap: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *g", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 277;
    };
    readonly dhdGetGripperThumbPos: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *px", "double *py", "double *pz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 278;
    };
    readonly dhdGetGripperFingerPos: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *px", "double *py", "double *pz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 279;
    };
    readonly dhdGetComFreq: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 280;
    };
    readonly dhdSetForceAndGripperForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "double fg", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 281;
    };
    readonly dhdSetForceAndTorqueAndGripperForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "double tx", "double ty", "double tz", "double fg", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 282;
    };
    readonly dhdGetForceAndTorqueAndGripperForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *fx", "double *fy", "double *fz", "double *tx", "double *ty", "double *tz", "double *f", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 283;
    };
    readonly dhdConfigLinearVelocity: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int ms = DHD_VELOCITY_WINDOW", "int mode = DHD_VELOCITY_WINDOWING", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 284;
    };
    readonly dhdGetLinearVelocity: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *vx", "double *vy", "double *vz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 285;
    };
    readonly dhdConfigAngularVelocity: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int ms = DHD_VELOCITY_WINDOW", "int mode = DHD_VELOCITY_WINDOWING", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 286;
    };
    readonly dhdGetAngularVelocityRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *wx", "double *wy", "double *wz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 287;
    };
    readonly dhdGetAngularVelocityDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *wx", "double *wy", "double *wz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 288;
    };
    readonly dhdConfigGripperVelocity: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["int ms = DHD_VELOCITY_WINDOW", "int mode = DHD_VELOCITY_WINDOWING", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 289;
    };
    readonly dhdGetGripperLinearVelocity: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *vg", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 290;
    };
    readonly dhdGetGripperAngularVelocityRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *wg", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 291;
    };
    readonly dhdGetGripperAngularVelocityDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *wg", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 292;
    };
    readonly dhdEmulateButton: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["uchar val", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 293;
    };
    readonly dhdGetBaseAngleXRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 294;
    };
    readonly dhdGetBaseAngleXDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 295;
    };
    readonly dhdSetBaseAngleXRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 296;
    };
    readonly dhdSetBaseAngleXDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 297;
    };
    readonly dhdGetBaseAngleZRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 298;
    };
    readonly dhdGetBaseAngleZDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double *angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 299;
    };
    readonly dhdSetBaseAngleZRad: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 300;
    };
    readonly dhdSetBaseAngleZDeg: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double angle", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 301;
    };
    readonly dhdSetVibration: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double freq", "double amplitude", "int type = 0", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 302;
    };
    readonly dhdSetMaxForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double f", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 303;
    };
    readonly dhdSetMaxTorque: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double t", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 304;
    };
    readonly dhdSetMaxGripperForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "int";
        readonly parameters: readonly ["double fg", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 305;
    };
    readonly dhdGetMaxForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 306;
    };
    readonly dhdGetMaxTorque: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 307;
    };
    readonly dhdGetMaxGripperForce: {
        readonly library: "dhd";
        readonly section: "standard";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 308;
    };
    readonly dhdEnableExpertMode: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 315;
    };
    readonly dhdDisableExpertMode: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 316;
    };
    readonly dhdPreset: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int val[DHD_MAX_DOF]", "uchar mask", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 317;
    };
    readonly dhdCalibrateWrist: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 318;
    };
    readonly dhdSetTimeGuard: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int us", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 319;
    };
    readonly dhdSetVelocityThreshold: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["uint val", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 320;
    };
    readonly dhdGetVelocityThreshold: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["uint *val", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 321;
    };
    readonly dhdUpdateEncoders: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 322;
    };
    readonly dhdGetDeltaEncoders: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int *enc0", "int *enc1", "int *enc2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 323;
    };
    readonly dhdGetWristEncoders: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int *enc0", "int *enc1", "int *enc2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 324;
    };
    readonly dhdGetGripperEncoder: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int *enc", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 325;
    };
    readonly dhdGetEncoder: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int index", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 326;
    };
    readonly dhdSetMotor: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int index", "ushort val", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 327;
    };
    readonly dhdSetDeltaMotor: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort mot0", "ushort mot1", "ushort mot2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 328;
    };
    readonly dhdSetWristMotor: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort mot0", "ushort mot1", "ushort mot2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 329;
    };
    readonly dhdSetGripperMotor: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort mot", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 330;
    };
    readonly dhdDeltaEncoderToPosition: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc0", "int enc1", "int enc2", "double *px", "double *py", "double *pz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 331;
    };
    readonly dhdDeltaPositionToEncoder: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double px", "double py", "double pz", "int *enc0", "int *enc1", "int *enc2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 332;
    };
    readonly dhdDeltaMotorToForce: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort mot0", "ushort mot1", "ushort mot2", "int enc0", "int enc1", "int enc2", "double *fx", "double *fy", "double *fz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 333;
    };
    readonly dhdDeltaForceToMotor: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "int enc0", "int enc1", "int enc2", "ushort *mot0", "ushort *mot1", "ushort *mot2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 334;
    };
    readonly dhdWristEncoderToOrientation: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc0", "int enc1", "int enc2", "double *oa", "double *ob", "double *og", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 335;
    };
    readonly dhdWristOrientationToEncoder: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double oa", "double ob", "double og", "int *enc0", "int *enc1", "int *enc2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 336;
    };
    readonly dhdWristMotorToTorque: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort mot0", "ushort mot1", "ushort mot2", "int enc0", "int enc1", "int enc2", "double *tx", "double *ty", "double *tz", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 337;
    };
    readonly dhdWristTorqueToMotor: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double ta", "double tb", "double tg", "int enc0", "int enc1", "int enc2", "ushort *mot0", "ushort *mot1", "ushort *mot2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 338;
    };
    readonly dhdGripperEncoderToAngleRad: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc", "double *a", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 339;
    };
    readonly dhdGripperEncoderToGap: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc", "double *g", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 340;
    };
    readonly dhdGripperAngleRadToEncoder: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double a", "int *enc", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 341;
    };
    readonly dhdGripperGapToEncoder: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double g", "int *enc", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 342;
    };
    readonly dhdGripperMotorToForce: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort mot", "double *f", "int e[4]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 343;
    };
    readonly dhdGripperForceToMotor: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double f", "ushort *mot", "int e[4]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 344;
    };
    readonly dhdSetMot: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort mot[DHD_MAX_DOF]", "uchar mask = 0xff", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 345;
    };
    readonly dhdSetJointTorques: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double q[DHD_MAX_DOF]", "uchar mask = 0xff", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 346;
    };
    readonly dhdPreloadMot: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["ushort mot[DHD_MAX_DOF]", "uchar mask = 0xff", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 347;
    };
    readonly dhdGetEnc: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc[DHD_MAX_DOF]", "uchar mask = 0xff", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 348;
    };
    readonly dhdSetBrk: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["uchar mask = 0xff", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 349;
    };
    readonly dhdGetDeltaJointAngles: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double *j0", "double *j1", "double *j2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 350;
    };
    readonly dhdGetDeltaJacobian: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double jcb[3][3]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 351;
    };
    readonly dhdDeltaJointAnglesToJacobian: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j0", "double j1", "double j2", "double jcb[3][3]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 352;
    };
    readonly dhdDeltaJointTorquesExtrema: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j0", "double j1", "double j2", "double minq[3]", "double maxq[3]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 353;
    };
    readonly dhdSetDeltaJointTorques: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double q0", "double q1", "double q2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 354;
    };
    readonly dhdDeltaEncodersToJointAngles: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc0", "int enc1", "int enc2", "double *j0", "double *j1", "double *j2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 355;
    };
    readonly dhdDeltaJointAnglesToEncoders: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j0", "double j1", "double j2", "int *enc0", "int *enc1", "int *enc2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 356;
    };
    readonly dhdGetWristJointAngles: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double *j0", "double *j1", "double *j2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 357;
    };
    readonly dhdGetWristJacobian: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double jcb[3][3]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 358;
    };
    readonly dhdWristJointAnglesToJacobian: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j0", "double j1", "double j2", "double jcb[3][3]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 359;
    };
    readonly dhdWristJointTorquesExtrema: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j0", "double j1", "double j2", "double minq[3]", "double maxq[3]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 360;
    };
    readonly dhdSetWristJointTorques: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double q0", "double q1", "double q2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 361;
    };
    readonly dhdSetForceAndWristJointTorques: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "double q0", "double q1", "double q2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 362;
    };
    readonly dhdSetForceAndWristJointTorquesAndGripperForce: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "double q0", "double q1", "double q2", "double fg", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 363;
    };
    readonly dhdWristEncodersToJointAngles: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc0", "int enc1", "int enc2", "double *j0", "double *j1", "double *j2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 364;
    };
    readonly dhdWristJointAnglesToEncoders: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j0", "double j1", "double j2", "int *enc0", "int *enc1", "int *enc2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 365;
    };
    readonly dhdGetJointAngles: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j[DHD_MAX_DOF]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 366;
    };
    readonly dhdGetJointVelocities: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double v[DHD_MAX_DOF]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 367;
    };
    readonly dhdGetEncVelocities: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double v[DHD_MAX_DOF]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 368;
    };
    readonly dhdJointAnglesToInertiaMatrix: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j[DHD_MAX_DOF]", "double inertia[6][6]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 369;
    };
    readonly dhdJointAnglesToGravityJointTorques: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double j[DHD_MAX_DOF]", "double q[DHD_MAX_DOF]", "uchar mask = 0xff", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 370;
    };
    readonly dhdSetComMode: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int mode", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 371;
    };
    readonly dhdSetComModePriority: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int priority", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 372;
    };
    readonly dhdSetWatchdog: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["unsigned char val", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 373;
    };
    readonly dhdGetWatchdog: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["unsigned char *val", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 374;
    };
    readonly dhdGetEncRange: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["int encMin[DHD_MAX_DOF]", "int encMax[DHD_MAX_DOF]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 375;
    };
    readonly dhdGetJointAngleRange: {
        readonly library: "dhd";
        readonly section: "expert";
        readonly returnType: "int";
        readonly parameters: readonly ["double jmin[DHD_MAX_DOF]", "double jmax[DHD_MAX_DOF]", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 376;
    };
    readonly dhdControllerSetDevice: {
        readonly library: "dhd";
        readonly section: "controller";
        readonly returnType: "int";
        readonly parameters: readonly ["int device", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 382;
    };
    readonly dhdReadConfigFromFile: {
        readonly library: "dhd";
        readonly section: "controller";
        readonly returnType: "int";
        readonly parameters: readonly ["char *filename", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 383;
    };
    readonly dhdKbHit: {
        readonly library: "dhd";
        readonly section: "utilities";
        readonly returnType: "bool";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 390;
    };
    readonly dhdKbGet: {
        readonly library: "dhd";
        readonly section: "utilities";
        readonly returnType: "char";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 391;
    };
    readonly dhdGetTime: {
        readonly library: "dhd";
        readonly section: "utilities";
        readonly returnType: "double";
        readonly parameters: readonly [];
        readonly header: "include/dhdc.h";
        readonly line: 392;
    };
    readonly dhdSleep: {
        readonly library: "dhd";
        readonly section: "utilities";
        readonly returnType: "void";
        readonly parameters: readonly ["double sec"];
        readonly header: "include/dhdc.h";
        readonly line: 393;
    };
    readonly dhdStartThread: {
        readonly library: "dhd";
        readonly section: "utilities";
        readonly returnType: "int";
        readonly parameters: readonly ["void *func(void *)", "void *arg", "int priority"];
        readonly header: "include/dhdc.h";
        readonly line: 394;
    };
    readonly dhdDeltaGravityJointTorques: {
        readonly library: "dhd";
        readonly section: "deprecated";
        readonly returnType: "int";
        readonly parameters: readonly ["double j0", "double j1", "double j2", "double *q0", "double *q1", "double *q2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 400;
    };
    readonly dhdWristGravityJointTorques: {
        readonly library: "dhd";
        readonly section: "deprecated";
        readonly returnType: "int";
        readonly parameters: readonly ["double j0", "double j1", "double j2", "double *q0", "double *q1", "double *q2", "char ID = -1"];
        readonly header: "include/dhdc.h";
        readonly line: 401;
    };
    readonly drdOpen: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/drdc.h";
        readonly line: 29;
    };
    readonly drdOpenID: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID"];
        readonly header: "include/drdc.h";
        readonly line: 30;
    };
    readonly drdSetDevice: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID"];
        readonly header: "include/drdc.h";
        readonly line: 31;
    };
    readonly drdGetDeviceID: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly [];
        readonly header: "include/drdc.h";
        readonly line: 32;
    };
    readonly drdClose: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 33;
    };
    readonly drdIsSupported: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 34;
    };
    readonly drdIsRunning: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 35;
    };
    readonly drdIsMoving: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 36;
    };
    readonly drdIsFiltering: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 37;
    };
    readonly drdGetTime: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "double";
        readonly parameters: readonly [];
        readonly header: "include/drdc.h";
        readonly line: 38;
    };
    readonly drdSleep: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "void";
        readonly parameters: readonly ["double sec"];
        readonly header: "include/drdc.h";
        readonly line: 39;
    };
    readonly drdWaitForTick: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "void";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 40;
    };
    readonly drdIsInitialized: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "bool";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 41;
    };
    readonly drdAutoInit: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 42;
    };
    readonly drdCheckInit: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 43;
    };
    readonly drdPrecisionInit: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 44;
    };
    readonly drdGetPositionAndOrientation: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *px", "double *py", "double *pz", "double *oa", "double *ob", "double *og", "double *pg", "double matrix[3][3]", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 45;
    };
    readonly drdGetVelocity: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *vx", "double *vy", "double *vz", "double *wx", "double *wy", "double *wz", "double *vg", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 46;
    };
    readonly drdGetCtrlFreq: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 47;
    };
    readonly drdStart: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 48;
    };
    readonly drdRegulatePos: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["bool on", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 49;
    };
    readonly drdRegulateRot: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["bool on", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 50;
    };
    readonly drdRegulateGrip: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["bool on", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 51;
    };
    readonly drdSetForceAndTorqueAndGripperForce: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "double tx", "double ty", "double tz", "double fg", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 52;
    };
    readonly drdSetForceAndWristJointTorquesAndGripperForce: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double fx", "double fy", "double fz", "double t0", "double t1", "double t2", "double fg", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 53;
    };
    readonly drdEnableFilter: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["bool on", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 54;
    };
    readonly drdMoveToPos: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double px", "double py", "double pz", "bool block = true", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 55;
    };
    readonly drdMoveToRot: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double oa", "double ob", "double og", "bool block = true", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 56;
    };
    readonly drdMoveToGrip: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double pg", "bool block = true", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 57;
    };
    readonly drdMoveTo: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double p[DHD_MAX_DOF]", "bool block = true", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 58;
    };
    readonly drdMoveToEnc: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc0", "int enc1", "int enc2", "bool block = true", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 59;
    };
    readonly drdMoveToAllEnc: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc[DHD_MAX_DOF]", "bool block = true", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 60;
    };
    readonly drdTrackPos: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double px", "double py", "double pz", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 61;
    };
    readonly drdTrackRot: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double oa", "double ob", "double og", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 62;
    };
    readonly drdTrackGrip: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double pg", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 63;
    };
    readonly drdTrack: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double p[DHD_MAX_DOF]", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 64;
    };
    readonly drdTrackEnc: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc0", "int enc1", "int enc2", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 65;
    };
    readonly drdTrackAllEnc: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["int enc[DHD_MAX_DOF]", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 66;
    };
    readonly drdHold: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 67;
    };
    readonly drdLock: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["unsigned char mask", "bool init", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 68;
    };
    readonly drdStop: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["bool frc = false", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 69;
    };
    readonly drdGetPriorities: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["int *prio", "int *ctrlprio", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 70;
    };
    readonly drdSetPriorities: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["int prio", "int ctrlprio", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 71;
    };
    readonly drdSetEncPGain: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double gain", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 72;
    };
    readonly drdGetEncPGain: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 73;
    };
    readonly drdSetEncIGain: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double gain", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 74;
    };
    readonly drdGetEncIGain: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 75;
    };
    readonly drdSetEncDGain: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double gain", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 76;
    };
    readonly drdGetEncDGain: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 77;
    };
    readonly drdSetMotRatioMax: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double scale", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 78;
    };
    readonly drdGetMotRatioMax: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "double";
        readonly parameters: readonly ["char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 79;
    };
    readonly drdSetEncMoveParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double amax", "double vmax", "double jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 80;
    };
    readonly drdSetEncTrackParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double amax", "double vmax", "double jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 81;
    };
    readonly drdSetPosMoveParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double amax", "double vmax", "double jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 82;
    };
    readonly drdSetPosTrackParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double amax", "double vmax", "double jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 83;
    };
    readonly drdSetRotMoveParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double amax", "double vmax", "double jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 84;
    };
    readonly drdSetRotTrackParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double amax", "double vmax", "double jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 85;
    };
    readonly drdSetGripMoveParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double amax", "double vmax", "double jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 86;
    };
    readonly drdSetGripTrackParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double amax", "double vmax", "double jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 87;
    };
    readonly drdGetEncMoveParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *amax", "double *vmax", "double *jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 88;
    };
    readonly drdGetEncTrackParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *amax", "double *vmax", "double *jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 89;
    };
    readonly drdGetPosMoveParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *amax", "double *vmax", "double *jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 90;
    };
    readonly drdGetPosTrackParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *amax", "double *vmax", "double *jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 91;
    };
    readonly drdGetRotMoveParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *amax", "double *vmax", "double *jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 92;
    };
    readonly drdGetRotTrackParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *amax", "double *vmax", "double *jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 93;
    };
    readonly drdGetGripMoveParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *amax", "double *vmax", "double *jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 94;
    };
    readonly drdGetGripTrackParam: {
        readonly library: "drd";
        readonly section: "robotic";
        readonly returnType: "int";
        readonly parameters: readonly ["double *amax", "double *vmax", "double *jerk", "char ID = -1"];
        readonly header: "include/drdc.h";
        readonly line: 95;
    };
};
export type ForceDimensionFunction = keyof typeof forceDimensionFunctions;
export type ForceDimensionFunctionInfo<N extends ForceDimensionFunction = ForceDimensionFunction> = (typeof forceDimensionFunctions)[N];
export declare const forceDimensionConstants: {
    readonly DHD_DEVICE_NONE: 0;
    readonly DHD_DEVICE_DELTA3: 63;
    readonly DHD_DEVICE_OMEGA3: 33;
    readonly DHD_DEVICE_OMEGA6_RIGHT: 34;
    readonly DHD_DEVICE_OMEGA6_LEFT: 36;
    readonly DHD_DEVICE_OMEGA7_RIGHT: 35;
    readonly DHD_DEVICE_OMEGA7_LEFT: 37;
    readonly DHD_DEVICE_CONTROLLER: 81;
    readonly DHD_DEVICE_CONTROLLER_HR: 82;
    readonly DHD_DEVICE_CUSTOM: 91;
    readonly DHD_DEVICE_SIGMA3: 206;
    readonly DHD_DEVICE_SIGMA7_RIGHT: 104;
    readonly DHD_DEVICE_SIGMA7_LEFT: 105;
    readonly DHD_DEVICE_LAMBDA3: 203;
    readonly DHD_DEVICE_LAMBDA7_RIGHT: 108;
    readonly DHD_DEVICE_LAMBDA7_LEFT: 109;
    readonly DHD_DEVICE_LAMBDA6_RIGHT: 131;
    readonly DHD_DEVICE_LAMBDA6_LEFT: 132;
    readonly DHD_DEVICE_FALCON: 60;
    readonly DHD_DEVICE_OMEGA33: 34;
    readonly DHD_DEVICE_OMEGA33_LEFT: 36;
    readonly DHD_DEVICE_OMEGA331: 35;
    readonly DHD_DEVICE_OMEGA331_LEFT: 37;
    readonly DHD_DEVICE_SIGMA331: 104;
    readonly DHD_DEVICE_SIGMA331_LEFT: 105;
    readonly DHD_DEVICE_LAMBDA331: 108;
    readonly DHD_DEVICE_LAMBDA331_LEFT: 109;
    readonly DHD_DEVICE_3DOF: 31;
    readonly DHD_DEVICE_OMEGA: 32;
    readonly DHD_DEVICE_6DOF: 61;
    readonly DHD_DEVICE_6DOF_500: 62;
    readonly DHD_DEVICE_DELTA6: 64;
    readonly DHD_DEVICE_SIGMA33P: 106;
    readonly DHD_DEVICE_SIGMA33P_LEFT: 107;
    readonly DHD_ON: 1;
    readonly DHD_OFF: 0;
    readonly DHD_UNDEFINED: -1;
    readonly DHD_MAX_DOF: 8;
    readonly DHD_DELTA_MOTOR_0: 0;
    readonly DHD_DELTA_MOTOR_1: 1;
    readonly DHD_DELTA_MOTOR_2: 2;
    readonly DHD_DELTA_ENC_0: 0;
    readonly DHD_DELTA_ENC_1: 1;
    readonly DHD_DELTA_ENC_2: 2;
    readonly DHD_WRIST_MOTOR_0: 3;
    readonly DHD_WRIST_MOTOR_1: 4;
    readonly DHD_WRIST_MOTOR_2: 5;
    readonly DHD_WRIST_ENC_0: 3;
    readonly DHD_WRIST_ENC_1: 4;
    readonly DHD_WRIST_ENC_2: 5;
    readonly DHD_GRIP_ENC: 6;
    readonly DHD_GRIP_MOT: 6;
    readonly DHD_TIMEGUARD: 1;
    readonly DHD_MOTOR_SATURATED: 2;
    readonly DHD_MAX_STATUS: 17;
    readonly DHD_STATUS_POWER: 0;
    readonly DHD_STATUS_CONNECTED: 1;
    readonly DHD_STATUS_STARTED: 2;
    readonly DHD_STATUS_RESET: 3;
    readonly DHD_STATUS_IDLE: 4;
    readonly DHD_STATUS_FORCE: 5;
    readonly DHD_STATUS_BRAKE: 6;
    readonly DHD_STATUS_TORQUE: 7;
    readonly DHD_STATUS_WRIST_DETECTED: 8;
    readonly DHD_STATUS_ERROR: 9;
    readonly DHD_STATUS_GRAVITY: 10;
    readonly DHD_STATUS_TIMEGUARD: 11;
    readonly DHD_STATUS_WRIST_INIT: 12;
    readonly DHD_STATUS_REDUNDANCY: 13;
    readonly DHD_STATUS_FORCE_OFF_CAUSE: 14;
    readonly DHD_STATUS_LOCKS: 15;
    readonly DHD_STATUS_AXIS_CHECKED: 16;
    readonly DHD_MAX_BUTTONS: 32;
    readonly DHD_VELOCITY_WINDOWING: 0;
    readonly DHD_VELOCITY_INSTANT: 2;
    readonly DHD_VELOCITY_WINDOW: 20;
    readonly DHD_COM_MODE_SYNC: 0;
    readonly DHD_COM_MODE_ASYNC: 1;
    readonly DHD_COM_MODE_VIRTUAL: 3;
    readonly DHD_COM_MODE_NETWORK: 4;
    readonly DHD_FORCE_OFF_NONE: 0;
    readonly DHD_FORCE_OFF_BUTTON: 1;
    readonly DHD_FORCE_OFF_VELOCITY: 2;
    readonly DHD_FORCE_OFF_WATCHDOG: 3;
    readonly DHD_FORCE_OFF_SOFTWARE: 4;
    readonly DHD_FORCE_OFF_USBDISCN: 5;
    readonly DHD_FORCE_OFF_DEADMAN: 6;
    readonly DHD_THREAD_PRIORITY_DEFAULT: 0;
    readonly DHD_THREAD_PRIORITY_HIGH: 1;
    readonly DHD_THREAD_PRIORITY_LOW: 2;
};
export declare const forceDimensionErrors: {
    readonly DHD_NO_ERROR: 0;
    readonly DHD_ERROR: 1;
    readonly DHD_ERROR_COM: 2;
    readonly DHD_ERROR_DHC_BUSY: 3;
    readonly DHD_ERROR_NO_DRIVER_FOUND: 4;
    readonly DHD_ERROR_NO_DEVICE_FOUND: 5;
    readonly DHD_ERROR_NOT_AVAILABLE: 6;
    readonly DHD_ERROR_TIMEOUT: 7;
    readonly DHD_ERROR_GEOMETRY: 8;
    readonly DHD_ERROR_EXPERT_MODE_DISABLED: 9;
    readonly DHD_ERROR_NOT_IMPLEMENTED: 10;
    readonly DHD_ERROR_OUT_OF_MEMORY: 11;
    readonly DHD_ERROR_DEVICE_NOT_READY: 12;
    readonly DHD_ERROR_FILE_NOT_FOUND: 13;
    readonly DHD_ERROR_CONFIGURATION: 14;
    readonly DHD_ERROR_INVALID_INDEX: 15;
    readonly DHD_ERROR_DEPRECATED: 16;
    readonly DHD_ERROR_NULL_ARGUMENT: 17;
    readonly DHD_ERROR_REDUNDANT_FAIL: 18;
    readonly DHD_ERROR_NOT_ENABLED: 19;
    readonly DHD_ERROR_DEVICE_IN_USE: 20;
    readonly DHD_ERROR_INVALID: 21;
    readonly DHD_ERROR_NO_REGULATION: 22;
};
