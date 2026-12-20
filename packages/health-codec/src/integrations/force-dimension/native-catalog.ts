// Generated ABI facts from SDK3.17.7;not an FFI implementation. See NOTICE and source.json.
export const forceDimensionFunctions = {
  "dhdErrorGetLast": {
    "library": "dhd",
    "section": "errors",
    "returnType": "int",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 78
  },
  "dhdErrorGetLastStr": {
    "library": "dhd",
    "section": "errors",
    "returnType": "const char*",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 79
  },
  "dhdErrorGetStr": {
    "library": "dhd",
    "section": "errors",
    "returnType": "const char*",
    "parameters": [
      "int error"
    ],
    "header": "include/dhdc.h",
    "line": 80
  },
  "dhdEnableSimulator": {
    "library": "dhd",
    "section": "standard",
    "returnType": "void",
    "parameters": [
      "bool on"
    ],
    "header": "include/dhdc.h",
    "line": 217
  },
  "dhdGetDeviceCount": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 218
  },
  "dhdGetAvailableCount": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 219
  },
  "dhdSetDevice": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID"
    ],
    "header": "include/dhdc.h",
    "line": 220
  },
  "dhdGetDeviceID": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 221
  },
  "dhdGetSerialNumber": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "ushort *sn",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 222
  },
  "dhdOpen": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 223
  },
  "dhdOpenType": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int type"
    ],
    "header": "include/dhdc.h",
    "line": 224
  },
  "dhdOpenSerial": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int serial"
    ],
    "header": "include/dhdc.h",
    "line": 225
  },
  "dhdOpenID": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID"
    ],
    "header": "include/dhdc.h",
    "line": 226
  },
  "dhdClose": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 227
  },
  "dhdCheckControllerMemory": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 228
  },
  "dhdStop": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 229
  },
  "dhdGetComMode": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 230
  },
  "dhdEnableForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "uchar val",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 231
  },
  "dhdEnableGripperForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "uchar val",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 232
  },
  "dhdGetSystemType": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 233
  },
  "dhdGetSystemRev": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 234
  },
  "dhdGetSystemName": {
    "library": "dhd",
    "section": "standard",
    "returnType": "const char*",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 235
  },
  "dhdGetVersion": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *ver",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 236
  },
  "dhdGetVersionStr": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char* buffer",
      "size_t size",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 237
  },
  "dhdGetSDKVersion": {
    "library": "dhd",
    "section": "standard",
    "returnType": "void",
    "parameters": [
      "int *major",
      "int *minor",
      "int *release",
      "int *revision"
    ],
    "header": "include/dhdc.h",
    "line": 238
  },
  "dhdGetSDKVersionStr": {
    "library": "dhd",
    "section": "standard",
    "returnType": "const char*",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 239
  },
  "dhdGetComponentVersionStr": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "uint32_t component",
      "char* buffer",
      "size_t size",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 240
  },
  "dhdGetStatus": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int status[DHD_MAX_STATUS]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 241
  },
  "dhdGetDeviceAngleRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 242
  },
  "dhdGetDeviceAngleDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 243
  },
  "dhdGetEffectorMass": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *mass",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 244
  },
  "dhdGetSystemCounter": {
    "library": "dhd",
    "section": "standard",
    "returnType": "ulong",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 245
  },
  "dhdGetButton": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int index",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 246
  },
  "dhdGetButtonMask": {
    "library": "dhd",
    "section": "standard",
    "returnType": "uint",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 247
  },
  "dhdSetOutput": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "uint output",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 248
  },
  "dhdIsLeftHanded": {
    "library": "dhd",
    "section": "standard",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 249
  },
  "dhdHasBase": {
    "library": "dhd",
    "section": "standard",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 250
  },
  "dhdHasWrist": {
    "library": "dhd",
    "section": "standard",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 251
  },
  "dhdHasActiveWrist": {
    "library": "dhd",
    "section": "standard",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 252
  },
  "dhdHasGripper": {
    "library": "dhd",
    "section": "standard",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 253
  },
  "dhdHasActiveGripper": {
    "library": "dhd",
    "section": "standard",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 254
  },
  "dhdReset": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 255
  },
  "dhdResetWrist": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 256
  },
  "dhdWaitForReset": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int timeout = 0",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 257
  },
  "dhdSetStandardGravity": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double g",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 258
  },
  "dhdSetGravityCompensation": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int val = DHD_ON",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 259
  },
  "dhdSetBrakes": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int val = DHD_ON",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 260
  },
  "dhdSetDeviceAngleRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 261
  },
  "dhdSetDeviceAngleDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 262
  },
  "dhdSetEffectorMass": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double mass",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 263
  },
  "dhdGetPosition": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *px",
      "double *py",
      "double *pz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 264
  },
  "dhdGetForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *fx",
      "double *fy",
      "double *fz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 265
  },
  "dhdSetForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 266
  },
  "dhdGetOrientationRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *oa",
      "double *ob",
      "double *og",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 267
  },
  "dhdGetOrientationDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *oa",
      "double *ob",
      "double *og",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 268
  },
  "dhdGetPositionAndOrientationRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *px",
      "double *py",
      "double *pz",
      "double *oa",
      "double *ob",
      "double *og",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 269
  },
  "dhdGetPositionAndOrientationDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *px",
      "double *py",
      "double *pz",
      "double *oa",
      "double *ob",
      "double *og",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 270
  },
  "dhdGetPositionAndOrientationFrame": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *px",
      "double *py",
      "double *pz",
      "double matrix[3][3]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 271
  },
  "dhdGetForceAndTorque": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *fx",
      "double *fy",
      "double *fz",
      "double *tx",
      "double *ty",
      "double *tz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 272
  },
  "dhdSetForceAndTorque": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "double tx",
      "double ty",
      "double tz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 273
  },
  "dhdGetOrientationFrame": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double matrix[3][3]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 274
  },
  "dhdGetGripperAngleDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *a",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 275
  },
  "dhdGetGripperAngleRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *a",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 276
  },
  "dhdGetGripperGap": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *g",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 277
  },
  "dhdGetGripperThumbPos": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *px",
      "double *py",
      "double *pz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 278
  },
  "dhdGetGripperFingerPos": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *px",
      "double *py",
      "double *pz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 279
  },
  "dhdGetComFreq": {
    "library": "dhd",
    "section": "standard",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 280
  },
  "dhdSetForceAndGripperForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "double fg",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 281
  },
  "dhdSetForceAndTorqueAndGripperForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "double tx",
      "double ty",
      "double tz",
      "double fg",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 282
  },
  "dhdGetForceAndTorqueAndGripperForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *fx",
      "double *fy",
      "double *fz",
      "double *tx",
      "double *ty",
      "double *tz",
      "double *f",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 283
  },
  "dhdConfigLinearVelocity": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int ms = DHD_VELOCITY_WINDOW",
      "int mode = DHD_VELOCITY_WINDOWING",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 284
  },
  "dhdGetLinearVelocity": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *vx",
      "double *vy",
      "double *vz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 285
  },
  "dhdConfigAngularVelocity": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int ms = DHD_VELOCITY_WINDOW",
      "int mode = DHD_VELOCITY_WINDOWING",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 286
  },
  "dhdGetAngularVelocityRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *wx",
      "double *wy",
      "double *wz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 287
  },
  "dhdGetAngularVelocityDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *wx",
      "double *wy",
      "double *wz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 288
  },
  "dhdConfigGripperVelocity": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "int ms = DHD_VELOCITY_WINDOW",
      "int mode = DHD_VELOCITY_WINDOWING",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 289
  },
  "dhdGetGripperLinearVelocity": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *vg",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 290
  },
  "dhdGetGripperAngularVelocityRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *wg",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 291
  },
  "dhdGetGripperAngularVelocityDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *wg",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 292
  },
  "dhdEmulateButton": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "uchar val",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 293
  },
  "dhdGetBaseAngleXRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 294
  },
  "dhdGetBaseAngleXDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 295
  },
  "dhdSetBaseAngleXRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 296
  },
  "dhdSetBaseAngleXDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 297
  },
  "dhdGetBaseAngleZRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 298
  },
  "dhdGetBaseAngleZDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double *angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 299
  },
  "dhdSetBaseAngleZRad": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 300
  },
  "dhdSetBaseAngleZDeg": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double angle",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 301
  },
  "dhdSetVibration": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double freq",
      "double amplitude",
      "int type = 0",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 302
  },
  "dhdSetMaxForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double f",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 303
  },
  "dhdSetMaxTorque": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double t",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 304
  },
  "dhdSetMaxGripperForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "int",
    "parameters": [
      "double fg",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 305
  },
  "dhdGetMaxForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 306
  },
  "dhdGetMaxTorque": {
    "library": "dhd",
    "section": "standard",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 307
  },
  "dhdGetMaxGripperForce": {
    "library": "dhd",
    "section": "standard",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 308
  },
  "dhdEnableExpertMode": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 315
  },
  "dhdDisableExpertMode": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 316
  },
  "dhdPreset": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int val[DHD_MAX_DOF]",
      "uchar mask",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 317
  },
  "dhdCalibrateWrist": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 318
  },
  "dhdSetTimeGuard": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int us",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 319
  },
  "dhdSetVelocityThreshold": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "uint val",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 320
  },
  "dhdGetVelocityThreshold": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "uint *val",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 321
  },
  "dhdUpdateEncoders": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 322
  },
  "dhdGetDeltaEncoders": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int *enc0",
      "int *enc1",
      "int *enc2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 323
  },
  "dhdGetWristEncoders": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int *enc0",
      "int *enc1",
      "int *enc2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 324
  },
  "dhdGetGripperEncoder": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int *enc",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 325
  },
  "dhdGetEncoder": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int index",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 326
  },
  "dhdSetMotor": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int index",
      "ushort val",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 327
  },
  "dhdSetDeltaMotor": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "ushort mot0",
      "ushort mot1",
      "ushort mot2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 328
  },
  "dhdSetWristMotor": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "ushort mot0",
      "ushort mot1",
      "ushort mot2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 329
  },
  "dhdSetGripperMotor": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "ushort mot",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 330
  },
  "dhdDeltaEncoderToPosition": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int enc0",
      "int enc1",
      "int enc2",
      "double *px",
      "double *py",
      "double *pz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 331
  },
  "dhdDeltaPositionToEncoder": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double px",
      "double py",
      "double pz",
      "int *enc0",
      "int *enc1",
      "int *enc2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 332
  },
  "dhdDeltaMotorToForce": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "ushort mot0",
      "ushort mot1",
      "ushort mot2",
      "int enc0",
      "int enc1",
      "int enc2",
      "double *fx",
      "double *fy",
      "double *fz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 333
  },
  "dhdDeltaForceToMotor": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "int enc0",
      "int enc1",
      "int enc2",
      "ushort *mot0",
      "ushort *mot1",
      "ushort *mot2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 334
  },
  "dhdWristEncoderToOrientation": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int enc0",
      "int enc1",
      "int enc2",
      "double *oa",
      "double *ob",
      "double *og",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 335
  },
  "dhdWristOrientationToEncoder": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double oa",
      "double ob",
      "double og",
      "int *enc0",
      "int *enc1",
      "int *enc2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 336
  },
  "dhdWristMotorToTorque": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "ushort mot0",
      "ushort mot1",
      "ushort mot2",
      "int enc0",
      "int enc1",
      "int enc2",
      "double *tx",
      "double *ty",
      "double *tz",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 337
  },
  "dhdWristTorqueToMotor": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double ta",
      "double tb",
      "double tg",
      "int enc0",
      "int enc1",
      "int enc2",
      "ushort *mot0",
      "ushort *mot1",
      "ushort *mot2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 338
  },
  "dhdGripperEncoderToAngleRad": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int enc",
      "double *a",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 339
  },
  "dhdGripperEncoderToGap": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int enc",
      "double *g",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 340
  },
  "dhdGripperAngleRadToEncoder": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double a",
      "int *enc",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 341
  },
  "dhdGripperGapToEncoder": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double g",
      "int *enc",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 342
  },
  "dhdGripperMotorToForce": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "ushort mot",
      "double *f",
      "int e[4]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 343
  },
  "dhdGripperForceToMotor": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double f",
      "ushort *mot",
      "int e[4]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 344
  },
  "dhdSetMot": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "ushort mot[DHD_MAX_DOF]",
      "uchar mask = 0xff",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 345
  },
  "dhdSetJointTorques": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double q[DHD_MAX_DOF]",
      "uchar mask = 0xff",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 346
  },
  "dhdPreloadMot": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "ushort mot[DHD_MAX_DOF]",
      "uchar mask = 0xff",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 347
  },
  "dhdGetEnc": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int enc[DHD_MAX_DOF]",
      "uchar mask = 0xff",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 348
  },
  "dhdSetBrk": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "uchar mask = 0xff",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 349
  },
  "dhdGetDeltaJointAngles": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double *j0",
      "double *j1",
      "double *j2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 350
  },
  "dhdGetDeltaJacobian": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double jcb[3][3]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 351
  },
  "dhdDeltaJointAnglesToJacobian": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j0",
      "double j1",
      "double j2",
      "double jcb[3][3]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 352
  },
  "dhdDeltaJointTorquesExtrema": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j0",
      "double j1",
      "double j2",
      "double minq[3]",
      "double maxq[3]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 353
  },
  "dhdSetDeltaJointTorques": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double q0",
      "double q1",
      "double q2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 354
  },
  "dhdDeltaEncodersToJointAngles": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int enc0",
      "int enc1",
      "int enc2",
      "double *j0",
      "double *j1",
      "double *j2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 355
  },
  "dhdDeltaJointAnglesToEncoders": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j0",
      "double j1",
      "double j2",
      "int *enc0",
      "int *enc1",
      "int *enc2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 356
  },
  "dhdGetWristJointAngles": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double *j0",
      "double *j1",
      "double *j2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 357
  },
  "dhdGetWristJacobian": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double jcb[3][3]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 358
  },
  "dhdWristJointAnglesToJacobian": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j0",
      "double j1",
      "double j2",
      "double jcb[3][3]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 359
  },
  "dhdWristJointTorquesExtrema": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j0",
      "double j1",
      "double j2",
      "double minq[3]",
      "double maxq[3]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 360
  },
  "dhdSetWristJointTorques": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double q0",
      "double q1",
      "double q2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 361
  },
  "dhdSetForceAndWristJointTorques": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "double q0",
      "double q1",
      "double q2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 362
  },
  "dhdSetForceAndWristJointTorquesAndGripperForce": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "double q0",
      "double q1",
      "double q2",
      "double fg",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 363
  },
  "dhdWristEncodersToJointAngles": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int enc0",
      "int enc1",
      "int enc2",
      "double *j0",
      "double *j1",
      "double *j2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 364
  },
  "dhdWristJointAnglesToEncoders": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j0",
      "double j1",
      "double j2",
      "int *enc0",
      "int *enc1",
      "int *enc2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 365
  },
  "dhdGetJointAngles": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j[DHD_MAX_DOF]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 366
  },
  "dhdGetJointVelocities": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double v[DHD_MAX_DOF]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 367
  },
  "dhdGetEncVelocities": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double v[DHD_MAX_DOF]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 368
  },
  "dhdJointAnglesToInertiaMatrix": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j[DHD_MAX_DOF]",
      "double inertia[6][6]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 369
  },
  "dhdJointAnglesToGravityJointTorques": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double j[DHD_MAX_DOF]",
      "double q[DHD_MAX_DOF]",
      "uchar mask = 0xff",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 370
  },
  "dhdSetComMode": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int mode",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 371
  },
  "dhdSetComModePriority": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int priority",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 372
  },
  "dhdSetWatchdog": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "unsigned char val",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 373
  },
  "dhdGetWatchdog": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "unsigned char *val",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 374
  },
  "dhdGetEncRange": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "int encMin[DHD_MAX_DOF]",
      "int encMax[DHD_MAX_DOF]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 375
  },
  "dhdGetJointAngleRange": {
    "library": "dhd",
    "section": "expert",
    "returnType": "int",
    "parameters": [
      "double jmin[DHD_MAX_DOF]",
      "double jmax[DHD_MAX_DOF]",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 376
  },
  "dhdControllerSetDevice": {
    "library": "dhd",
    "section": "controller",
    "returnType": "int",
    "parameters": [
      "int device",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 382
  },
  "dhdReadConfigFromFile": {
    "library": "dhd",
    "section": "controller",
    "returnType": "int",
    "parameters": [
      "char *filename",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 383
  },
  "dhdKbHit": {
    "library": "dhd",
    "section": "utilities",
    "returnType": "bool",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 390
  },
  "dhdKbGet": {
    "library": "dhd",
    "section": "utilities",
    "returnType": "char",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 391
  },
  "dhdGetTime": {
    "library": "dhd",
    "section": "utilities",
    "returnType": "double",
    "parameters": [],
    "header": "include/dhdc.h",
    "line": 392
  },
  "dhdSleep": {
    "library": "dhd",
    "section": "utilities",
    "returnType": "void",
    "parameters": [
      "double sec"
    ],
    "header": "include/dhdc.h",
    "line": 393
  },
  "dhdStartThread": {
    "library": "dhd",
    "section": "utilities",
    "returnType": "int",
    "parameters": [
      "void *func(void *)",
      "void *arg",
      "int priority"
    ],
    "header": "include/dhdc.h",
    "line": 394
  },
  "dhdDeltaGravityJointTorques": {
    "library": "dhd",
    "section": "deprecated",
    "returnType": "int",
    "parameters": [
      "double j0",
      "double j1",
      "double j2",
      "double *q0",
      "double *q1",
      "double *q2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 400
  },
  "dhdWristGravityJointTorques": {
    "library": "dhd",
    "section": "deprecated",
    "returnType": "int",
    "parameters": [
      "double j0",
      "double j1",
      "double j2",
      "double *q0",
      "double *q1",
      "double *q2",
      "char ID = -1"
    ],
    "header": "include/dhdc.h",
    "line": 401
  },
  "drdOpen": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [],
    "header": "include/drdc.h",
    "line": 29
  },
  "drdOpenID": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "char ID"
    ],
    "header": "include/drdc.h",
    "line": 30
  },
  "drdSetDevice": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "char ID"
    ],
    "header": "include/drdc.h",
    "line": 31
  },
  "drdGetDeviceID": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [],
    "header": "include/drdc.h",
    "line": 32
  },
  "drdClose": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 33
  },
  "drdIsSupported": {
    "library": "drd",
    "section": "robotic",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 34
  },
  "drdIsRunning": {
    "library": "drd",
    "section": "robotic",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 35
  },
  "drdIsMoving": {
    "library": "drd",
    "section": "robotic",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 36
  },
  "drdIsFiltering": {
    "library": "drd",
    "section": "robotic",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 37
  },
  "drdGetTime": {
    "library": "drd",
    "section": "robotic",
    "returnType": "double",
    "parameters": [],
    "header": "include/drdc.h",
    "line": 38
  },
  "drdSleep": {
    "library": "drd",
    "section": "robotic",
    "returnType": "void",
    "parameters": [
      "double sec"
    ],
    "header": "include/drdc.h",
    "line": 39
  },
  "drdWaitForTick": {
    "library": "drd",
    "section": "robotic",
    "returnType": "void",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 40
  },
  "drdIsInitialized": {
    "library": "drd",
    "section": "robotic",
    "returnType": "bool",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 41
  },
  "drdAutoInit": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 42
  },
  "drdCheckInit": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 43
  },
  "drdPrecisionInit": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 44
  },
  "drdGetPositionAndOrientation": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *px",
      "double *py",
      "double *pz",
      "double *oa",
      "double *ob",
      "double *og",
      "double *pg",
      "double matrix[3][3]",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 45
  },
  "drdGetVelocity": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *vx",
      "double *vy",
      "double *vz",
      "double *wx",
      "double *wy",
      "double *wz",
      "double *vg",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 46
  },
  "drdGetCtrlFreq": {
    "library": "drd",
    "section": "robotic",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 47
  },
  "drdStart": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 48
  },
  "drdRegulatePos": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "bool on",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 49
  },
  "drdRegulateRot": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "bool on",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 50
  },
  "drdRegulateGrip": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "bool on",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 51
  },
  "drdSetForceAndTorqueAndGripperForce": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "double tx",
      "double ty",
      "double tz",
      "double fg",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 52
  },
  "drdSetForceAndWristJointTorquesAndGripperForce": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double fx",
      "double fy",
      "double fz",
      "double t0",
      "double t1",
      "double t2",
      "double fg",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 53
  },
  "drdEnableFilter": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "bool on",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 54
  },
  "drdMoveToPos": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double px",
      "double py",
      "double pz",
      "bool block = true",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 55
  },
  "drdMoveToRot": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double oa",
      "double ob",
      "double og",
      "bool block = true",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 56
  },
  "drdMoveToGrip": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double pg",
      "bool block = true",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 57
  },
  "drdMoveTo": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double p[DHD_MAX_DOF]",
      "bool block = true",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 58
  },
  "drdMoveToEnc": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "int enc0",
      "int enc1",
      "int enc2",
      "bool block = true",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 59
  },
  "drdMoveToAllEnc": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "int enc[DHD_MAX_DOF]",
      "bool block = true",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 60
  },
  "drdTrackPos": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double px",
      "double py",
      "double pz",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 61
  },
  "drdTrackRot": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double oa",
      "double ob",
      "double og",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 62
  },
  "drdTrackGrip": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double pg",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 63
  },
  "drdTrack": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double p[DHD_MAX_DOF]",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 64
  },
  "drdTrackEnc": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "int enc0",
      "int enc1",
      "int enc2",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 65
  },
  "drdTrackAllEnc": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "int enc[DHD_MAX_DOF]",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 66
  },
  "drdHold": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 67
  },
  "drdLock": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "unsigned char mask",
      "bool init",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 68
  },
  "drdStop": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "bool frc = false",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 69
  },
  "drdGetPriorities": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "int *prio",
      "int *ctrlprio",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 70
  },
  "drdSetPriorities": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "int prio",
      "int ctrlprio",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 71
  },
  "drdSetEncPGain": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double gain",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 72
  },
  "drdGetEncPGain": {
    "library": "drd",
    "section": "robotic",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 73
  },
  "drdSetEncIGain": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double gain",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 74
  },
  "drdGetEncIGain": {
    "library": "drd",
    "section": "robotic",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 75
  },
  "drdSetEncDGain": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double gain",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 76
  },
  "drdGetEncDGain": {
    "library": "drd",
    "section": "robotic",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 77
  },
  "drdSetMotRatioMax": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double scale",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 78
  },
  "drdGetMotRatioMax": {
    "library": "drd",
    "section": "robotic",
    "returnType": "double",
    "parameters": [
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 79
  },
  "drdSetEncMoveParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double amax",
      "double vmax",
      "double jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 80
  },
  "drdSetEncTrackParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double amax",
      "double vmax",
      "double jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 81
  },
  "drdSetPosMoveParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double amax",
      "double vmax",
      "double jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 82
  },
  "drdSetPosTrackParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double amax",
      "double vmax",
      "double jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 83
  },
  "drdSetRotMoveParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double amax",
      "double vmax",
      "double jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 84
  },
  "drdSetRotTrackParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double amax",
      "double vmax",
      "double jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 85
  },
  "drdSetGripMoveParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double amax",
      "double vmax",
      "double jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 86
  },
  "drdSetGripTrackParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double amax",
      "double vmax",
      "double jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 87
  },
  "drdGetEncMoveParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *amax",
      "double *vmax",
      "double *jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 88
  },
  "drdGetEncTrackParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *amax",
      "double *vmax",
      "double *jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 89
  },
  "drdGetPosMoveParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *amax",
      "double *vmax",
      "double *jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 90
  },
  "drdGetPosTrackParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *amax",
      "double *vmax",
      "double *jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 91
  },
  "drdGetRotMoveParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *amax",
      "double *vmax",
      "double *jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 92
  },
  "drdGetRotTrackParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *amax",
      "double *vmax",
      "double *jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 93
  },
  "drdGetGripMoveParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *amax",
      "double *vmax",
      "double *jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 94
  },
  "drdGetGripTrackParam": {
    "library": "drd",
    "section": "robotic",
    "returnType": "int",
    "parameters": [
      "double *amax",
      "double *vmax",
      "double *jerk",
      "char ID = -1"
    ],
    "header": "include/drdc.h",
    "line": 95
  }
} as const;
export type ForceDimensionFunction = keyof typeof forceDimensionFunctions;
export type ForceDimensionFunctionInfo<N extends ForceDimensionFunction=ForceDimensionFunction> = (typeof forceDimensionFunctions)[N];
export const forceDimensionConstants = {
  "DHD_DEVICE_NONE": 0,
  "DHD_DEVICE_DELTA3": 63,
  "DHD_DEVICE_OMEGA3": 33,
  "DHD_DEVICE_OMEGA6_RIGHT": 34,
  "DHD_DEVICE_OMEGA6_LEFT": 36,
  "DHD_DEVICE_OMEGA7_RIGHT": 35,
  "DHD_DEVICE_OMEGA7_LEFT": 37,
  "DHD_DEVICE_CONTROLLER": 81,
  "DHD_DEVICE_CONTROLLER_HR": 82,
  "DHD_DEVICE_CUSTOM": 91,
  "DHD_DEVICE_SIGMA3": 206,
  "DHD_DEVICE_SIGMA7_RIGHT": 104,
  "DHD_DEVICE_SIGMA7_LEFT": 105,
  "DHD_DEVICE_LAMBDA3": 203,
  "DHD_DEVICE_LAMBDA7_RIGHT": 108,
  "DHD_DEVICE_LAMBDA7_LEFT": 109,
  "DHD_DEVICE_LAMBDA6_RIGHT": 131,
  "DHD_DEVICE_LAMBDA6_LEFT": 132,
  "DHD_DEVICE_FALCON": 60,
  "DHD_DEVICE_OMEGA33": 34,
  "DHD_DEVICE_OMEGA33_LEFT": 36,
  "DHD_DEVICE_OMEGA331": 35,
  "DHD_DEVICE_OMEGA331_LEFT": 37,
  "DHD_DEVICE_SIGMA331": 104,
  "DHD_DEVICE_SIGMA331_LEFT": 105,
  "DHD_DEVICE_LAMBDA331": 108,
  "DHD_DEVICE_LAMBDA331_LEFT": 109,
  "DHD_DEVICE_3DOF": 31,
  "DHD_DEVICE_OMEGA": 32,
  "DHD_DEVICE_6DOF": 61,
  "DHD_DEVICE_6DOF_500": 62,
  "DHD_DEVICE_DELTA6": 64,
  "DHD_DEVICE_SIGMA33P": 106,
  "DHD_DEVICE_SIGMA33P_LEFT": 107,
  "DHD_ON": 1,
  "DHD_OFF": 0,
  "DHD_UNDEFINED": -1,
  "DHD_MAX_DOF": 8,
  "DHD_DELTA_MOTOR_0": 0,
  "DHD_DELTA_MOTOR_1": 1,
  "DHD_DELTA_MOTOR_2": 2,
  "DHD_DELTA_ENC_0": 0,
  "DHD_DELTA_ENC_1": 1,
  "DHD_DELTA_ENC_2": 2,
  "DHD_WRIST_MOTOR_0": 3,
  "DHD_WRIST_MOTOR_1": 4,
  "DHD_WRIST_MOTOR_2": 5,
  "DHD_WRIST_ENC_0": 3,
  "DHD_WRIST_ENC_1": 4,
  "DHD_WRIST_ENC_2": 5,
  "DHD_GRIP_ENC": 6,
  "DHD_GRIP_MOT": 6,
  "DHD_TIMEGUARD": 1,
  "DHD_MOTOR_SATURATED": 2,
  "DHD_MAX_STATUS": 17,
  "DHD_STATUS_POWER": 0,
  "DHD_STATUS_CONNECTED": 1,
  "DHD_STATUS_STARTED": 2,
  "DHD_STATUS_RESET": 3,
  "DHD_STATUS_IDLE": 4,
  "DHD_STATUS_FORCE": 5,
  "DHD_STATUS_BRAKE": 6,
  "DHD_STATUS_TORQUE": 7,
  "DHD_STATUS_WRIST_DETECTED": 8,
  "DHD_STATUS_ERROR": 9,
  "DHD_STATUS_GRAVITY": 10,
  "DHD_STATUS_TIMEGUARD": 11,
  "DHD_STATUS_WRIST_INIT": 12,
  "DHD_STATUS_REDUNDANCY": 13,
  "DHD_STATUS_FORCE_OFF_CAUSE": 14,
  "DHD_STATUS_LOCKS": 15,
  "DHD_STATUS_AXIS_CHECKED": 16,
  "DHD_MAX_BUTTONS": 32,
  "DHD_VELOCITY_WINDOWING": 0,
  "DHD_VELOCITY_INSTANT": 2,
  "DHD_VELOCITY_WINDOW": 20,
  "DHD_COM_MODE_SYNC": 0,
  "DHD_COM_MODE_ASYNC": 1,
  "DHD_COM_MODE_VIRTUAL": 3,
  "DHD_COM_MODE_NETWORK": 4,
  "DHD_FORCE_OFF_NONE": 0,
  "DHD_FORCE_OFF_BUTTON": 1,
  "DHD_FORCE_OFF_VELOCITY": 2,
  "DHD_FORCE_OFF_WATCHDOG": 3,
  "DHD_FORCE_OFF_SOFTWARE": 4,
  "DHD_FORCE_OFF_USBDISCN": 5,
  "DHD_FORCE_OFF_DEADMAN": 6,
  "DHD_THREAD_PRIORITY_DEFAULT": 0,
  "DHD_THREAD_PRIORITY_HIGH": 1,
  "DHD_THREAD_PRIORITY_LOW": 2
} as const;
export const forceDimensionErrors = {
  "DHD_NO_ERROR": 0,
  "DHD_ERROR": 1,
  "DHD_ERROR_COM": 2,
  "DHD_ERROR_DHC_BUSY": 3,
  "DHD_ERROR_NO_DRIVER_FOUND": 4,
  "DHD_ERROR_NO_DEVICE_FOUND": 5,
  "DHD_ERROR_NOT_AVAILABLE": 6,
  "DHD_ERROR_TIMEOUT": 7,
  "DHD_ERROR_GEOMETRY": 8,
  "DHD_ERROR_EXPERT_MODE_DISABLED": 9,
  "DHD_ERROR_NOT_IMPLEMENTED": 10,
  "DHD_ERROR_OUT_OF_MEMORY": 11,
  "DHD_ERROR_DEVICE_NOT_READY": 12,
  "DHD_ERROR_FILE_NOT_FOUND": 13,
  "DHD_ERROR_CONFIGURATION": 14,
  "DHD_ERROR_INVALID_INDEX": 15,
  "DHD_ERROR_DEPRECATED": 16,
  "DHD_ERROR_NULL_ARGUMENT": 17,
  "DHD_ERROR_REDUNDANT_FAIL": 18,
  "DHD_ERROR_NOT_ENABLED": 19,
  "DHD_ERROR_DEVICE_IN_USE": 20,
  "DHD_ERROR_INVALID": 21,
  "DHD_ERROR_NO_REGULATION": 22
} as const;
