#include "health_codec_manus/sdk_api.hpp"
namespace health_codec_manus {
SdkApi linkedSdkApi() {
  SdkApi api;
  api.CoreSdk_InitializeCore = &::CoreSdk_InitializeCore;
  api.CoreSdk_InitializeIntegrated = &::CoreSdk_InitializeIntegrated;
  api.CoreSdk_ShutDown = &::CoreSdk_ShutDown;
  api.CoreSdk_SetSessionType = &::CoreSdk_SetSessionType;
  api.CoreSdk_SetSettingsLocation = &::CoreSdk_SetSettingsLocation;
  api.CoreSdk_SetLogLocation = &::CoreSdk_SetLogLocation;
  api.CoreSdk_WasDllBuiltInDebugConfiguration =
      &::CoreSdk_WasDllBuiltInDebugConfiguration;
  api.CoreSdk_GetTimestampInfo = &::CoreSdk_GetTimestampInfo;
  api.CoreSdk_SetTimestampInfo = &::CoreSdk_SetTimestampInfo;
  api.CoreSdk_LookForHosts = &::CoreSdk_LookForHosts;
  api.CoreSdk_GetNumberOfAvailableHostsFound =
      &::CoreSdk_GetNumberOfAvailableHostsFound;
  api.CoreSdk_GetAvailableHostsFound = &::CoreSdk_GetAvailableHostsFound;
  api.CoreSdk_GetIsConnectedToCore = &::CoreSdk_GetIsConnectedToCore;
  api.CoreSdk_ConnectGRPC = &::CoreSdk_ConnectGRPC;
  api.CoreSdk_Disconnect = &::CoreSdk_Disconnect;
  api.CoreSdk_ConnectToHost = &::CoreSdk_ConnectToHost;
  api.CoreSdk_InitializeCoordinateSystemWithVUH =
      &::CoreSdk_InitializeCoordinateSystemWithVUH;
  api.CoreSdk_InitializeCoordinateSystemWithDirection =
      &::CoreSdk_InitializeCoordinateSystemWithDirection;
  api.CoreSdk_GetVersionsAndCheckCompatibility =
      &::CoreSdk_GetVersionsAndCheckCompatibility;
  api.CoreSdk_GetSessionId = &::CoreSdk_GetSessionId;
  api.CoreSdk_RegisterCallbackForOnConnect =
      &::CoreSdk_RegisterCallbackForOnConnect;
  api.CoreSdk_RegisterCallbackForOnDisconnect =
      &::CoreSdk_RegisterCallbackForOnDisconnect;
  api.CoreSdk_RegisterCallbackForOnLog = &::CoreSdk_RegisterCallbackForOnLog;
  api.CoreSdk_RegisterCallbackForSkeletonStream =
      &::CoreSdk_RegisterCallbackForSkeletonStream;
  api.CoreSdk_RegisterCallbackForTrackerStream =
      &::CoreSdk_RegisterCallbackForTrackerStream;
  api.CoreSdk_RegisterCallbackForLandscapeStream =
      &::CoreSdk_RegisterCallbackForLandscapeStream;
  api.CoreSdk_RegisterCallbackForSystemStream =
      &::CoreSdk_RegisterCallbackForSystemStream;
  api.CoreSdk_RegisterCallbackForErgonomicsStream =
      &::CoreSdk_RegisterCallbackForErgonomicsStream;
  api.CoreSdk_RegisterCallbackForRawSkeletonStream =
      &::CoreSdk_RegisterCallbackForRawSkeletonStream;
  api.CoreSdk_RegisterCallbackForRawDeviceDataStream =
      &::CoreSdk_RegisterCallbackForRawDeviceDataStream;
  api.CoreSdk_RegisterCallbackForGestureStream =
      &::CoreSdk_RegisterCallbackForGestureStream;
  api.CoreSdk_SetLicense = &::CoreSdk_SetLicense;
  api.CoreSdk_RetrieveLicense = &::CoreSdk_RetrieveLicense;
  api.CoreSdk_UpdateFirmware = &::CoreSdk_UpdateFirmware;
  api.CoreSdk_PairGlove = &::CoreSdk_PairGlove;
  api.CoreSdk_PairGloveToDongle = &::CoreSdk_PairGloveToDongle;
  api.CoreSdk_UnpairGlove = &::CoreSdk_UnpairGlove;
  api.CoreSdk_VibrateFingersForGlove = &::CoreSdk_VibrateFingersForGlove;
  api.CoreSdk_VibrateFingersForSkeleton = &::CoreSdk_VibrateFingersForSkeleton;
  api.CoreSdk_GetGloveIdOfUser_UsingUserId =
      &::CoreSdk_GetGloveIdOfUser_UsingUserId;
  api.CoreSdk_GetNumberOfAvailableGloves =
      &::CoreSdk_GetNumberOfAvailableGloves;
  api.CoreSdk_GetIdsOfAvailableGloves = &::CoreSdk_GetIdsOfAvailableGloves;
  api.CoreSdk_GetGlovesForDongle = &::CoreSdk_GetGlovesForDongle;
  api.CoreSdk_GetDataForGlove_UsingGloveId =
      &::CoreSdk_GetDataForGlove_UsingGloveId;
  api.CoreSdk_GetDataForDongle = &::CoreSdk_GetDataForDongle;
  api.CoreSdk_GetNumberOfDongles = &::CoreSdk_GetNumberOfDongles;
  api.CoreSdk_GetDongleIds = &::CoreSdk_GetDongleIds;
  api.CoreSdk_SetRawSkeletonPinchCompensation =
      &::CoreSdk_SetRawSkeletonPinchCompensation;
  api.CoreSdk_GetRawSkeletonPinchCompensation =
      &::CoreSdk_GetRawSkeletonPinchCompensation;
  api.CoreSdk_SetRawSkeletonCasingCompensation =
      &::CoreSdk_SetRawSkeletonCasingCompensation;
  api.CoreSdk_GetRawSkeletonCasingCompensation =
      &::CoreSdk_GetRawSkeletonCasingCompensation;
  api.CoreSdk_GetNumberOfAvailableUsers = &::CoreSdk_GetNumberOfAvailableUsers;
  api.CoreSdk_GetIdsOfAvailableUsers = &::CoreSdk_GetIdsOfAvailableUsers;
  api.CoreSdk_GetTrackerData = &::CoreSdk_GetTrackerData;
  api.CoreSdk_GetNumberOfAvailableTrackers =
      &::CoreSdk_GetNumberOfAvailableTrackers;
  api.CoreSdk_GetIdsOfAvailableTrackers = &::CoreSdk_GetIdsOfAvailableTrackers;
  api.CoreSdk_GetNumberOfAvailableTrackersForUserId =
      &::CoreSdk_GetNumberOfAvailableTrackersForUserId;
  api.CoreSdk_GetIdsOfAvailableTrackersForUserId =
      &::CoreSdk_GetIdsOfAvailableTrackersForUserId;
  api.CoreSdk_GetNumberOfAvailableTrackersForUserIndex =
      &::CoreSdk_GetNumberOfAvailableTrackersForUserIndex;
  api.CoreSdk_GetIdsOfAvailableTrackersForUserIndex =
      &::CoreSdk_GetIdsOfAvailableTrackersForUserIndex;
  api.CoreSdk_GetDataForTracker_UsingTrackerId =
      &::CoreSdk_GetDataForTracker_UsingTrackerId;
  api.CoreSdk_GetDataForTracker_UsingIdAndType =
      &::CoreSdk_GetDataForTracker_UsingIdAndType;
  api.CoreSdk_SendDataForTrackers = &::CoreSdk_SendDataForTrackers;
  api.CoreSdk_SetTrackerOffset = &::CoreSdk_SetTrackerOffset;
  api.CoreSdk_AssignTrackerToUser = &::CoreSdk_AssignTrackerToUser;
  api.CoreSdk_AssignRoleToTracker = &::CoreSdk_AssignRoleToTracker;
  api.CoreSdk_GetTrackerSystemsSettings = &::CoreSdk_GetTrackerSystemsSettings;
  api.CoreSdk_SetTrackerSystemsSettings = &::CoreSdk_SetTrackerSystemsSettings;
  api.CoreSdk_SetTrackerTimeOutEnabled = &::CoreSdk_SetTrackerTimeOutEnabled;
  api.CoreSdk_GetTrackerTimeOutEnabled = &::CoreSdk_GetTrackerTimeOutEnabled;
  api.CoreSdk_SetTrackerTimeOut = &::CoreSdk_SetTrackerTimeOut;
  api.CoreSdk_GetTrackerTimeOut = &::CoreSdk_GetTrackerTimeOut;
  api.CoreSdk_GetGestureLandscapeData = &::CoreSdk_GetGestureLandscapeData;
  api.CoreSdk_GetGestureStreamData = &::CoreSdk_GetGestureStreamData;
  api.CoreSdk_GloveCalibrationStart = &::CoreSdk_GloveCalibrationStart;
  api.CoreSdk_GloveCalibrationStop = &::CoreSdk_GloveCalibrationStop;
  api.CoreSdk_GloveCalibrationFinish = &::CoreSdk_GloveCalibrationFinish;
  api.CoreSdk_GloveCalibrationGetNumberOfSteps =
      &::CoreSdk_GloveCalibrationGetNumberOfSteps;
  api.CoreSdk_GloveCalibrationGetStepData =
      &::CoreSdk_GloveCalibrationGetStepData;
  api.CoreSdk_GloveCalibrationStartStep = &::CoreSdk_GloveCalibrationStartStep;
  api.CoreSdk_GetGloveCalibrationSize = &::CoreSdk_GetGloveCalibrationSize;
  api.CoreSdk_GetGloveCalibrationSizeForUser =
      &::CoreSdk_GetGloveCalibrationSizeForUser;
  api.CoreSdk_GetGloveCalibration = &::CoreSdk_GetGloveCalibration;
  api.CoreSdk_SetGloveCalibration = &::CoreSdk_SetGloveCalibration;
  api.CoreSdk_SetGloveCalibrationForUser =
      &::CoreSdk_SetGloveCalibrationForUser;
  api.CoreSdk_GetSkeletonInfo = &::CoreSdk_GetSkeletonInfo;
  api.CoreSdk_GetSkeletonData = &::CoreSdk_GetSkeletonData;
  api.CoreSdk_SetRawSkeletonHandMotion = &::CoreSdk_SetRawSkeletonHandMotion;
  api.CoreSdk_GetRawSkeletonHandMotion = &::CoreSdk_GetRawSkeletonHandMotion;
  api.CoreSdk_GetRawSkeletonInfo = &::CoreSdk_GetRawSkeletonInfo;
  api.CoreSdk_GetRawSkeletonData = &::CoreSdk_GetRawSkeletonData;
  api.CoreSdk_GetRawDeviceData = &::CoreSdk_GetRawDeviceData;
  api.CoreSdk_DoesSkeletonGloveSupportHaptics =
      &::CoreSdk_DoesSkeletonGloveSupportHaptics;
  api.CoreSdk_CreateSkeletonSetup = &::CoreSdk_CreateSkeletonSetup;
  api.CoreSdk_AddNodeToSkeletonSetup = &::CoreSdk_AddNodeToSkeletonSetup;
  api.CoreSdk_AddChainToSkeletonSetup = &::CoreSdk_AddChainToSkeletonSetup;
  api.CoreSdk_AddColliderToSkeletonSetup =
      &::CoreSdk_AddColliderToSkeletonSetup;
  api.CoreSdk_AddMeshSetupToSkeletonSetup =
      &::CoreSdk_AddMeshSetupToSkeletonSetup;
  api.CoreSdk_AddVertexToMeshSetup = &::CoreSdk_AddVertexToMeshSetup;
  api.CoreSdk_AddTriangleToMeshSetup = &::CoreSdk_AddTriangleToMeshSetup;
  api.CoreSdk_OverwriteSkeletonSetup = &::CoreSdk_OverwriteSkeletonSetup;
  api.CoreSdk_OverwriteChainToSkeletonSetup =
      &::CoreSdk_OverwriteChainToSkeletonSetup;
  api.CoreSdk_OverwriteNodeToSkeletonSetup =
      &::CoreSdk_OverwriteNodeToSkeletonSetup;
  api.CoreSdk_GetSkeletonSetupArraySizes =
      &::CoreSdk_GetSkeletonSetupArraySizes;
  api.CoreSdk_AllocateChainsForSkeletonSetup =
      &::CoreSdk_AllocateChainsForSkeletonSetup;
  api.CoreSdk_PrepareSkeletonSetup = &::CoreSdk_PrepareSkeletonSetup;
  api.CoreSdk_GetSkeletonSetupInfo = &::CoreSdk_GetSkeletonSetupInfo;
  api.CoreSdk_GetSkeletonSetupChains = &::CoreSdk_GetSkeletonSetupChains;
  api.CoreSdk_GetSkeletonSetupChainsArray =
      &::CoreSdk_GetSkeletonSetupChainsArray;
  api.CoreSdk_GetSkeletonSetupNodes = &::CoreSdk_GetSkeletonSetupNodes;
  api.CoreSdk_GetSkeletonSetupNodesArray =
      &::CoreSdk_GetSkeletonSetupNodesArray;
  api.CoreSdk_GetSkeletonSetupColliders = &::CoreSdk_GetSkeletonSetupColliders;
  api.CoreSdk_GetRawSkeletonNodeCount = &::CoreSdk_GetRawSkeletonNodeCount;
  api.CoreSdk_GetRawSkeletonNodeInfo = &::CoreSdk_GetRawSkeletonNodeInfo;
  api.CoreSdk_GetRawSkeletonNodeInfoArray =
      &::CoreSdk_GetRawSkeletonNodeInfoArray;
  api.CoreSdk_LoadSkeleton = &::CoreSdk_LoadSkeleton;
  api.CoreSdk_UnloadSkeleton = &::CoreSdk_UnloadSkeleton;
  api.CoreSdk_SaveTemporarySkeleton = &::CoreSdk_SaveTemporarySkeleton;
  api.CoreSdk_CompressTemporarySkeletonAndGetSize =
      &::CoreSdk_CompressTemporarySkeletonAndGetSize;
  api.CoreSdk_GetCompressedTemporarySkeletonData =
      &::CoreSdk_GetCompressedTemporarySkeletonData;
  api.CoreSdk_GetTemporarySkeleton = &::CoreSdk_GetTemporarySkeleton;
  api.CoreSdk_GetTemporarySkeletonFromCompressedData =
      &::CoreSdk_GetTemporarySkeletonFromCompressedData;
  api.CoreSdk_ClearTemporarySkeleton = &::CoreSdk_ClearTemporarySkeleton;
  api.CoreSdk_ClearAllTemporarySkeletons =
      &::CoreSdk_ClearAllTemporarySkeletons;
  api.CoreSdk_GetTemporarySkeletonCountForAllSessions =
      &::CoreSdk_GetTemporarySkeletonCountForAllSessions;
  api.CoreSdk_GetTemporarySkeletonsInfoForSession =
      &::CoreSdk_GetTemporarySkeletonsInfoForSession;
  api.CoreSdk_AddUser = &::CoreSdk_AddUser;
  api.CoreSdk_RemoveUser = &::CoreSdk_RemoveUser;
  api.CoreSdk_SetUserName = &::CoreSdk_SetUserName;
  api.CoreSdk_GetAutoUserAssignment = &::CoreSdk_GetAutoUserAssignment;
  api.CoreSdk_SetAutoUserAssignment = &::CoreSdk_SetAutoUserAssignment;
  api.CoreSdk_AssignDongleToUser = &::CoreSdk_AssignDongleToUser;
  api.CoreSdk_AssignGloveToUser = &::CoreSdk_AssignGloveToUser;
  api.CoreSdk_MoveUserUp = &::CoreSdk_MoveUserUp;
  api.CoreSdk_MoveUserDown = &::CoreSdk_MoveUserDown;
  return api;
}
} // namespace health_codec_manus
