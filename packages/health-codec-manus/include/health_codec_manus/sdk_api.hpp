#pragma once
// Native types come only from the application's own pinned SDK headers.
#include <ManusSDK.h>
namespace health_codec_manus {
struct SdkApi {
  decltype(&::CoreSdk_InitializeCore) CoreSdk_InitializeCore = nullptr;
  decltype(&::CoreSdk_InitializeIntegrated) CoreSdk_InitializeIntegrated =
      nullptr;
  decltype(&::CoreSdk_ShutDown) CoreSdk_ShutDown = nullptr;
  decltype(&::CoreSdk_SetSessionType) CoreSdk_SetSessionType = nullptr;
  decltype(&::CoreSdk_SetSettingsLocation) CoreSdk_SetSettingsLocation =
      nullptr;
  decltype(&::CoreSdk_SetLogLocation) CoreSdk_SetLogLocation = nullptr;
  decltype(&::CoreSdk_WasDllBuiltInDebugConfiguration)
      CoreSdk_WasDllBuiltInDebugConfiguration = nullptr;
  decltype(&::CoreSdk_GetTimestampInfo) CoreSdk_GetTimestampInfo = nullptr;
  decltype(&::CoreSdk_SetTimestampInfo) CoreSdk_SetTimestampInfo = nullptr;
  decltype(&::CoreSdk_LookForHosts) CoreSdk_LookForHosts = nullptr;
  decltype(&::CoreSdk_GetNumberOfAvailableHostsFound)
      CoreSdk_GetNumberOfAvailableHostsFound = nullptr;
  decltype(&::CoreSdk_GetAvailableHostsFound) CoreSdk_GetAvailableHostsFound =
      nullptr;
  decltype(&::CoreSdk_GetIsConnectedToCore) CoreSdk_GetIsConnectedToCore =
      nullptr;
  decltype(&::CoreSdk_ConnectGRPC) CoreSdk_ConnectGRPC = nullptr;
  decltype(&::CoreSdk_Disconnect) CoreSdk_Disconnect = nullptr;
  decltype(&::CoreSdk_ConnectToHost) CoreSdk_ConnectToHost = nullptr;
  decltype(&::CoreSdk_InitializeCoordinateSystemWithVUH)
      CoreSdk_InitializeCoordinateSystemWithVUH = nullptr;
  decltype(&::CoreSdk_InitializeCoordinateSystemWithDirection)
      CoreSdk_InitializeCoordinateSystemWithDirection = nullptr;
  decltype(&::CoreSdk_GetVersionsAndCheckCompatibility)
      CoreSdk_GetVersionsAndCheckCompatibility = nullptr;
  decltype(&::CoreSdk_GetSessionId) CoreSdk_GetSessionId = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForOnConnect)
      CoreSdk_RegisterCallbackForOnConnect = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForOnDisconnect)
      CoreSdk_RegisterCallbackForOnDisconnect = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForOnLog)
      CoreSdk_RegisterCallbackForOnLog = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForSkeletonStream)
      CoreSdk_RegisterCallbackForSkeletonStream = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForTrackerStream)
      CoreSdk_RegisterCallbackForTrackerStream = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForLandscapeStream)
      CoreSdk_RegisterCallbackForLandscapeStream = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForSystemStream)
      CoreSdk_RegisterCallbackForSystemStream = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForErgonomicsStream)
      CoreSdk_RegisterCallbackForErgonomicsStream = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForRawSkeletonStream)
      CoreSdk_RegisterCallbackForRawSkeletonStream = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForRawDeviceDataStream)
      CoreSdk_RegisterCallbackForRawDeviceDataStream = nullptr;
  decltype(&::CoreSdk_RegisterCallbackForGestureStream)
      CoreSdk_RegisterCallbackForGestureStream = nullptr;
  decltype(&::CoreSdk_SetLicense) CoreSdk_SetLicense = nullptr;
  decltype(&::CoreSdk_RetrieveLicense) CoreSdk_RetrieveLicense = nullptr;
  decltype(&::CoreSdk_UpdateFirmware) CoreSdk_UpdateFirmware = nullptr;
  decltype(&::CoreSdk_PairGlove) CoreSdk_PairGlove = nullptr;
  decltype(&::CoreSdk_PairGloveToDongle) CoreSdk_PairGloveToDongle = nullptr;
  decltype(&::CoreSdk_UnpairGlove) CoreSdk_UnpairGlove = nullptr;
  decltype(&::CoreSdk_VibrateFingersForGlove) CoreSdk_VibrateFingersForGlove =
      nullptr;
  decltype(&::CoreSdk_VibrateFingersForSkeleton)
      CoreSdk_VibrateFingersForSkeleton = nullptr;
  decltype(&::CoreSdk_GetGloveIdOfUser_UsingUserId)
      CoreSdk_GetGloveIdOfUser_UsingUserId = nullptr;
  decltype(&::CoreSdk_GetNumberOfAvailableGloves)
      CoreSdk_GetNumberOfAvailableGloves = nullptr;
  decltype(&::CoreSdk_GetIdsOfAvailableGloves) CoreSdk_GetIdsOfAvailableGloves =
      nullptr;
  decltype(&::CoreSdk_GetGlovesForDongle) CoreSdk_GetGlovesForDongle = nullptr;
  decltype(&::CoreSdk_GetDataForGlove_UsingGloveId)
      CoreSdk_GetDataForGlove_UsingGloveId = nullptr;
  decltype(&::CoreSdk_GetDataForDongle) CoreSdk_GetDataForDongle = nullptr;
  decltype(&::CoreSdk_GetNumberOfDongles) CoreSdk_GetNumberOfDongles = nullptr;
  decltype(&::CoreSdk_GetDongleIds) CoreSdk_GetDongleIds = nullptr;
  decltype(&::CoreSdk_SetRawSkeletonPinchCompensation)
      CoreSdk_SetRawSkeletonPinchCompensation = nullptr;
  decltype(&::CoreSdk_GetRawSkeletonPinchCompensation)
      CoreSdk_GetRawSkeletonPinchCompensation = nullptr;
  decltype(&::CoreSdk_SetRawSkeletonCasingCompensation)
      CoreSdk_SetRawSkeletonCasingCompensation = nullptr;
  decltype(&::CoreSdk_GetRawSkeletonCasingCompensation)
      CoreSdk_GetRawSkeletonCasingCompensation = nullptr;
  decltype(&::CoreSdk_GetNumberOfAvailableUsers)
      CoreSdk_GetNumberOfAvailableUsers = nullptr;
  decltype(&::CoreSdk_GetIdsOfAvailableUsers) CoreSdk_GetIdsOfAvailableUsers =
      nullptr;
  decltype(&::CoreSdk_GetTrackerData) CoreSdk_GetTrackerData = nullptr;
  decltype(&::CoreSdk_GetNumberOfAvailableTrackers)
      CoreSdk_GetNumberOfAvailableTrackers = nullptr;
  decltype(&::CoreSdk_GetIdsOfAvailableTrackers)
      CoreSdk_GetIdsOfAvailableTrackers = nullptr;
  decltype(&::CoreSdk_GetNumberOfAvailableTrackersForUserId)
      CoreSdk_GetNumberOfAvailableTrackersForUserId = nullptr;
  decltype(&::CoreSdk_GetIdsOfAvailableTrackersForUserId)
      CoreSdk_GetIdsOfAvailableTrackersForUserId = nullptr;
  decltype(&::CoreSdk_GetNumberOfAvailableTrackersForUserIndex)
      CoreSdk_GetNumberOfAvailableTrackersForUserIndex = nullptr;
  decltype(&::CoreSdk_GetIdsOfAvailableTrackersForUserIndex)
      CoreSdk_GetIdsOfAvailableTrackersForUserIndex = nullptr;
  decltype(&::CoreSdk_GetDataForTracker_UsingTrackerId)
      CoreSdk_GetDataForTracker_UsingTrackerId = nullptr;
  decltype(&::CoreSdk_GetDataForTracker_UsingIdAndType)
      CoreSdk_GetDataForTracker_UsingIdAndType = nullptr;
  decltype(&::CoreSdk_SendDataForTrackers) CoreSdk_SendDataForTrackers =
      nullptr;
  decltype(&::CoreSdk_SetTrackerOffset) CoreSdk_SetTrackerOffset = nullptr;
  decltype(&::CoreSdk_AssignTrackerToUser) CoreSdk_AssignTrackerToUser =
      nullptr;
  decltype(&::CoreSdk_AssignRoleToTracker) CoreSdk_AssignRoleToTracker =
      nullptr;
  decltype(&::CoreSdk_GetTrackerSystemsSettings)
      CoreSdk_GetTrackerSystemsSettings = nullptr;
  decltype(&::CoreSdk_SetTrackerSystemsSettings)
      CoreSdk_SetTrackerSystemsSettings = nullptr;
  decltype(&::CoreSdk_SetTrackerTimeOutEnabled)
      CoreSdk_SetTrackerTimeOutEnabled = nullptr;
  decltype(&::CoreSdk_GetTrackerTimeOutEnabled)
      CoreSdk_GetTrackerTimeOutEnabled = nullptr;
  decltype(&::CoreSdk_SetTrackerTimeOut) CoreSdk_SetTrackerTimeOut = nullptr;
  decltype(&::CoreSdk_GetTrackerTimeOut) CoreSdk_GetTrackerTimeOut = nullptr;
  decltype(&::CoreSdk_GetGestureLandscapeData) CoreSdk_GetGestureLandscapeData =
      nullptr;
  decltype(&::CoreSdk_GetGestureStreamData) CoreSdk_GetGestureStreamData =
      nullptr;
  decltype(&::CoreSdk_GloveCalibrationStart) CoreSdk_GloveCalibrationStart =
      nullptr;
  decltype(&::CoreSdk_GloveCalibrationStop) CoreSdk_GloveCalibrationStop =
      nullptr;
  decltype(&::CoreSdk_GloveCalibrationFinish) CoreSdk_GloveCalibrationFinish =
      nullptr;
  decltype(&::CoreSdk_GloveCalibrationGetNumberOfSteps)
      CoreSdk_GloveCalibrationGetNumberOfSteps = nullptr;
  decltype(&::CoreSdk_GloveCalibrationGetStepData)
      CoreSdk_GloveCalibrationGetStepData = nullptr;
  decltype(&::CoreSdk_GloveCalibrationStartStep)
      CoreSdk_GloveCalibrationStartStep = nullptr;
  decltype(&::CoreSdk_GetGloveCalibrationSize) CoreSdk_GetGloveCalibrationSize =
      nullptr;
  decltype(&::CoreSdk_GetGloveCalibrationSizeForUser)
      CoreSdk_GetGloveCalibrationSizeForUser = nullptr;
  decltype(&::CoreSdk_GetGloveCalibration) CoreSdk_GetGloveCalibration =
      nullptr;
  decltype(&::CoreSdk_SetGloveCalibration) CoreSdk_SetGloveCalibration =
      nullptr;
  decltype(&::CoreSdk_SetGloveCalibrationForUser)
      CoreSdk_SetGloveCalibrationForUser = nullptr;
  decltype(&::CoreSdk_GetSkeletonInfo) CoreSdk_GetSkeletonInfo = nullptr;
  decltype(&::CoreSdk_GetSkeletonData) CoreSdk_GetSkeletonData = nullptr;
  decltype(&::CoreSdk_SetRawSkeletonHandMotion)
      CoreSdk_SetRawSkeletonHandMotion = nullptr;
  decltype(&::CoreSdk_GetRawSkeletonHandMotion)
      CoreSdk_GetRawSkeletonHandMotion = nullptr;
  decltype(&::CoreSdk_GetRawSkeletonInfo) CoreSdk_GetRawSkeletonInfo = nullptr;
  decltype(&::CoreSdk_GetRawSkeletonData) CoreSdk_GetRawSkeletonData = nullptr;
  decltype(&::CoreSdk_GetRawDeviceData) CoreSdk_GetRawDeviceData = nullptr;
  decltype(&::CoreSdk_DoesSkeletonGloveSupportHaptics)
      CoreSdk_DoesSkeletonGloveSupportHaptics = nullptr;
  decltype(&::CoreSdk_CreateSkeletonSetup) CoreSdk_CreateSkeletonSetup =
      nullptr;
  decltype(&::CoreSdk_AddNodeToSkeletonSetup) CoreSdk_AddNodeToSkeletonSetup =
      nullptr;
  decltype(&::CoreSdk_AddChainToSkeletonSetup) CoreSdk_AddChainToSkeletonSetup =
      nullptr;
  decltype(&::CoreSdk_AddColliderToSkeletonSetup)
      CoreSdk_AddColliderToSkeletonSetup = nullptr;
  decltype(&::CoreSdk_AddMeshSetupToSkeletonSetup)
      CoreSdk_AddMeshSetupToSkeletonSetup = nullptr;
  decltype(&::CoreSdk_AddVertexToMeshSetup) CoreSdk_AddVertexToMeshSetup =
      nullptr;
  decltype(&::CoreSdk_AddTriangleToMeshSetup) CoreSdk_AddTriangleToMeshSetup =
      nullptr;
  decltype(&::CoreSdk_OverwriteSkeletonSetup) CoreSdk_OverwriteSkeletonSetup =
      nullptr;
  decltype(&::CoreSdk_OverwriteChainToSkeletonSetup)
      CoreSdk_OverwriteChainToSkeletonSetup = nullptr;
  decltype(&::CoreSdk_OverwriteNodeToSkeletonSetup)
      CoreSdk_OverwriteNodeToSkeletonSetup = nullptr;
  decltype(&::CoreSdk_GetSkeletonSetupArraySizes)
      CoreSdk_GetSkeletonSetupArraySizes = nullptr;
  decltype(&::CoreSdk_AllocateChainsForSkeletonSetup)
      CoreSdk_AllocateChainsForSkeletonSetup = nullptr;
  decltype(&::CoreSdk_PrepareSkeletonSetup) CoreSdk_PrepareSkeletonSetup =
      nullptr;
  decltype(&::CoreSdk_GetSkeletonSetupInfo) CoreSdk_GetSkeletonSetupInfo =
      nullptr;
  decltype(&::CoreSdk_GetSkeletonSetupChains) CoreSdk_GetSkeletonSetupChains =
      nullptr;
  decltype(&::CoreSdk_GetSkeletonSetupChainsArray)
      CoreSdk_GetSkeletonSetupChainsArray = nullptr;
  decltype(&::CoreSdk_GetSkeletonSetupNodes) CoreSdk_GetSkeletonSetupNodes =
      nullptr;
  decltype(&::CoreSdk_GetSkeletonSetupNodesArray)
      CoreSdk_GetSkeletonSetupNodesArray = nullptr;
  decltype(&::CoreSdk_GetSkeletonSetupColliders)
      CoreSdk_GetSkeletonSetupColliders = nullptr;
  decltype(&::CoreSdk_GetRawSkeletonNodeCount) CoreSdk_GetRawSkeletonNodeCount =
      nullptr;
  decltype(&::CoreSdk_GetRawSkeletonNodeInfo) CoreSdk_GetRawSkeletonNodeInfo =
      nullptr;
  decltype(&::CoreSdk_GetRawSkeletonNodeInfoArray)
      CoreSdk_GetRawSkeletonNodeInfoArray = nullptr;
  decltype(&::CoreSdk_LoadSkeleton) CoreSdk_LoadSkeleton = nullptr;
  decltype(&::CoreSdk_UnloadSkeleton) CoreSdk_UnloadSkeleton = nullptr;
  decltype(&::CoreSdk_SaveTemporarySkeleton) CoreSdk_SaveTemporarySkeleton =
      nullptr;
  decltype(&::CoreSdk_CompressTemporarySkeletonAndGetSize)
      CoreSdk_CompressTemporarySkeletonAndGetSize = nullptr;
  decltype(&::CoreSdk_GetCompressedTemporarySkeletonData)
      CoreSdk_GetCompressedTemporarySkeletonData = nullptr;
  decltype(&::CoreSdk_GetTemporarySkeleton) CoreSdk_GetTemporarySkeleton =
      nullptr;
  decltype(&::CoreSdk_GetTemporarySkeletonFromCompressedData)
      CoreSdk_GetTemporarySkeletonFromCompressedData = nullptr;
  decltype(&::CoreSdk_ClearTemporarySkeleton) CoreSdk_ClearTemporarySkeleton =
      nullptr;
  decltype(&::CoreSdk_ClearAllTemporarySkeletons)
      CoreSdk_ClearAllTemporarySkeletons = nullptr;
  decltype(&::CoreSdk_GetTemporarySkeletonCountForAllSessions)
      CoreSdk_GetTemporarySkeletonCountForAllSessions = nullptr;
  decltype(&::CoreSdk_GetTemporarySkeletonsInfoForSession)
      CoreSdk_GetTemporarySkeletonsInfoForSession = nullptr;
  decltype(&::CoreSdk_AddUser) CoreSdk_AddUser = nullptr;
  decltype(&::CoreSdk_RemoveUser) CoreSdk_RemoveUser = nullptr;
  decltype(&::CoreSdk_SetUserName) CoreSdk_SetUserName = nullptr;
  decltype(&::CoreSdk_GetAutoUserAssignment) CoreSdk_GetAutoUserAssignment =
      nullptr;
  decltype(&::CoreSdk_SetAutoUserAssignment) CoreSdk_SetAutoUserAssignment =
      nullptr;
  decltype(&::CoreSdk_AssignDongleToUser) CoreSdk_AssignDongleToUser = nullptr;
  decltype(&::CoreSdk_AssignGloveToUser) CoreSdk_AssignGloveToUser = nullptr;
  decltype(&::CoreSdk_MoveUserUp) CoreSdk_MoveUserUp = nullptr;
  decltype(&::CoreSdk_MoveUserDown) CoreSdk_MoveUserDown = nullptr;
};
// Links the application's SDK library only when its optional CMake target is
// selected.
SdkApi linkedSdkApi();
} // namespace health_codec_manus
