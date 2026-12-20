/** MANUS SDK3.2.1 functional field/enum contracts;independent JS representation.
 * Vendor headers,comments,implementation and binaries are not redistributed. See source.json. */
/** Native declarations for discoverability/reference,not JS FFI bindings or callable commands. Pointer/out parameters require the optional native owner. */
export const manusSdkFunctions = Object.freeze({
  "CoreSdk_InitializeCore": {
    "returnType": "SDKReturnCode",
    "parameters": ""
  },
  "CoreSdk_InitializeIntegrated": {
    "returnType": "SDKReturnCode",
    "parameters": ""
  },
  "CoreSdk_ShutDown": {
    "returnType": "SDKReturnCode",
    "parameters": ""
  },
  "CoreSdk_SetSessionType": {
    "returnType": "SDKReturnCode",
    "parameters": "SessionType p_SessionType"
  },
  "CoreSdk_SetSettingsLocation": {
    "returnType": "SDKReturnCode",
    "parameters": "const char* p_SettingsLocation"
  },
  "CoreSdk_SetLogLocation": {
    "returnType": "SDKReturnCode",
    "parameters": "const char* p_LogLocation"
  },
  "CoreSdk_WasDllBuiltInDebugConfiguration": {
    "returnType": "SDKReturnCode",
    "parameters": "bool* p_WasBuiltInDebugConfiguration"
  },
  "CoreSdk_GetTimestampInfo": {
    "returnType": "SDKReturnCode",
    "parameters": "ManusTimestamp p_Timestamp, ManusTimestampInfo* p_Info"
  },
  "CoreSdk_SetTimestampInfo": {
    "returnType": "SDKReturnCode",
    "parameters": "ManusTimestamp* p_Timestamp, ManusTimestampInfo p_Info"
  },
  "CoreSdk_LookForHosts": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_WaitSeconds = 1, bool p_LoopbackOnly = false"
  },
  "CoreSdk_GetNumberOfAvailableHostsFound": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_NumberOfAvailableHostsFound"
  },
  "CoreSdk_GetAvailableHostsFound": {
    "returnType": "SDKReturnCode",
    "parameters": "ManusHost* p_AvailableHostsFound, const uint32_t p_NumberOfHostsThatFitInArray"
  },
  "CoreSdk_GetIsConnectedToCore": {
    "returnType": "SDKReturnCode",
    "parameters": "bool* p_ConnectedToCore"
  },
  "CoreSdk_ConnectGRPC": {
    "returnType": "SDKReturnCode",
    "parameters": ""
  },
  "CoreSdk_Disconnect": {
    "returnType": "SDKReturnCode",
    "parameters": ""
  },
  "CoreSdk_ConnectToHost": {
    "returnType": "SDKReturnCode",
    "parameters": "ManusHost p_Host"
  },
  "CoreSdk_InitializeCoordinateSystemWithVUH": {
    "returnType": "SDKReturnCode",
    "parameters": "CoordinateSystemVUH p_CoordinateSystem, bool p_UseWorldCoordinates"
  },
  "CoreSdk_InitializeCoordinateSystemWithDirection": {
    "returnType": "SDKReturnCode",
    "parameters": "CoordinateSystemDirection p_CoordinateSystem, bool p_UseWorldCoordinates"
  },
  "CoreSdk_GetVersionsAndCheckCompatibility": {
    "returnType": "SDKReturnCode",
    "parameters": "ManusVersion* p_SdkVersion, ManusVersion* p_CoreVersion, bool* p_AreVersionsCompatible"
  },
  "CoreSdk_GetSessionId": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_SessionId"
  },
  "CoreSdk_RegisterCallbackForOnConnect": {
    "returnType": "SDKReturnCode",
    "parameters": "ConnectedToCoreCallback_t p_ConnectedCallback"
  },
  "CoreSdk_RegisterCallbackForOnDisconnect": {
    "returnType": "SDKReturnCode",
    "parameters": "DisconnectedFromCoreCallback_t p_DisconnectedCallback"
  },
  "CoreSdk_RegisterCallbackForOnLog": {
    "returnType": "SDKReturnCode",
    "parameters": "LoggingCallback_t p_LoggingCallback"
  },
  "CoreSdk_RegisterCallbackForSkeletonStream": {
    "returnType": "SDKReturnCode",
    "parameters": "SkeletonStreamCallback_t p_SkeletonStreamCallback"
  },
  "CoreSdk_RegisterCallbackForTrackerStream": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerStreamCallback_t p_TrackerStreamCallback"
  },
  "CoreSdk_RegisterCallbackForLandscapeStream": {
    "returnType": "SDKReturnCode",
    "parameters": "LandscapeStreamCallback_t p_LandscapeStreamCallback"
  },
  "CoreSdk_RegisterCallbackForSystemStream": {
    "returnType": "SDKReturnCode",
    "parameters": "SystemStreamCallback_t p_SystemStreamCallback"
  },
  "CoreSdk_RegisterCallbackForErgonomicsStream": {
    "returnType": "SDKReturnCode",
    "parameters": "ErgonomicsStreamCallback_t p_ErgonomicsStreamCallback"
  },
  "CoreSdk_RegisterCallbackForRawSkeletonStream": {
    "returnType": "SDKReturnCode",
    "parameters": "RawSkeletonStreamCallback_t p_RawSkeletonStreamCallback"
  },
  "CoreSdk_RegisterCallbackForRawDeviceDataStream": {
    "returnType": "SDKReturnCode",
    "parameters": "RawDeviceDataStreamCallback_t p_RawDeviceDataStreamCallback"
  },
  "CoreSdk_RegisterCallbackForGestureStream": {
    "returnType": "SDKReturnCode",
    "parameters": "GestureStreamCallback_t p_GestureStreamCallback"
  },
  "CoreSdk_SetLicense": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_DongleId, const char* p_LicenseString, uint32_t p_LicenseStringSize, Response* p_Response"
  },
  "CoreSdk_RetrieveLicense": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_DongleId, Response* p_Response"
  },
  "CoreSdk_UpdateFirmware": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_DeviceId, Response* p_Response"
  },
  "CoreSdk_PairGlove": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveID, bool* p_Result"
  },
  "CoreSdk_PairGloveToDongle": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveID, uint32_t p_DongleID, bool* p_Result"
  },
  "CoreSdk_UnpairGlove": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveID, bool* p_Result"
  },
  "CoreSdk_VibrateFingersForGlove": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveId, const float* p_Powers"
  },
  "CoreSdk_VibrateFingersForSkeleton": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonId, Side p_HandType, const float* p_Powers"
  },
  "CoreSdk_GetGloveIdOfUser_UsingUserId": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_UserId, Side p_HandType, uint32_t* p_GloveId"
  },
  "CoreSdk_GetNumberOfAvailableGloves": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_NumberOfAvailableGloves"
  },
  "CoreSdk_GetIdsOfAvailableGloves": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_IdsOfAvailableGloves, uint32_t p_NumberOfIdsThatFitInArray"
  },
  "CoreSdk_GetGlovesForDongle": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_DongleId, uint32_t* p_LeftGloveId, uint32_t* p_RightGloveId"
  },
  "CoreSdk_GetDataForGlove_UsingGloveId": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveId, GloveLandscapeData* p_GloveData"
  },
  "CoreSdk_GetDataForDongle": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_DongleId, DongleLandscapeData* p_DongleData"
  },
  "CoreSdk_GetNumberOfDongles": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_NumberOfDongles"
  },
  "CoreSdk_GetDongleIds": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_DongleIds, uint32_t p_NumberOfIdsThatFitInArray"
  },
  "CoreSdk_SetRawSkeletonPinchCompensation": {
    "returnType": "SDKReturnCode",
    "parameters": "bool p_Enable"
  },
  "CoreSdk_GetRawSkeletonPinchCompensation": {
    "returnType": "SDKReturnCode",
    "parameters": "bool* p_Enabled"
  },
  "CoreSdk_SetRawSkeletonCasingCompensation": {
    "returnType": "SDKReturnCode",
    "parameters": "float p_FilterStength"
  },
  "CoreSdk_GetRawSkeletonCasingCompensation": {
    "returnType": "SDKReturnCode",
    "parameters": "float* p_FilterStength"
  },
  "CoreSdk_GetNumberOfAvailableUsers": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_NumberOfAvailableUsers"
  },
  "CoreSdk_GetIdsOfAvailableUsers": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_IdsOfAvailableUsers, uint32_t p_NumberOfIdsThatFitInArray"
  },
  "CoreSdk_GetTrackerData": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_TrackerIndex, TrackerData* p_TrackerData"
  },
  "CoreSdk_GetNumberOfAvailableTrackers": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_NumberOfAvailableTrackers"
  },
  "CoreSdk_GetIdsOfAvailableTrackers": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerId* p_IdsOfAvailableTrackers, uint32_t p_NumberOfIdsThatFitInArray"
  },
  "CoreSdk_GetNumberOfAvailableTrackersForUserId": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_NumberOfAvailableTrackers, uint32_t p_UserId"
  },
  "CoreSdk_GetIdsOfAvailableTrackersForUserId": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerId* p_IdsOfAvailableTrackers, uint32_t p_UserId, uint32_t p_NumberOfIdsThatFitInArray"
  },
  "CoreSdk_GetNumberOfAvailableTrackersForUserIndex": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t* p_NumberOfAvailableTrackers, uint32_t p_UserIndex"
  },
  "CoreSdk_GetIdsOfAvailableTrackersForUserIndex": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerId* p_IdsOfAvailableTrackers, uint32_t p_UserIndex, uint32_t p_NumberOfIdsThatFitInArray"
  },
  "CoreSdk_GetDataForTracker_UsingTrackerId": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerId p_TrackerId, TrackerData* p_TrackerData"
  },
  "CoreSdk_GetDataForTracker_UsingIdAndType": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_UserId, uint32_t p_TrackerType, TrackerData* p_TrackerData"
  },
  "CoreSdk_SendDataForTrackers": {
    "returnType": "SDKReturnCode",
    "parameters": "const TrackerData* p_TrackerData, uint32_t p_NumberOfTrackers"
  },
  "CoreSdk_SetTrackerOffset": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_UserId, const TrackerOffset* p_TrackerOffset"
  },
  "CoreSdk_AssignTrackerToUser": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerId p_TrackerId, uint32_t p_UserId"
  },
  "CoreSdk_AssignRoleToTracker": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerId p_TrackerId, TrackerType p_TrackerType"
  },
  "CoreSdk_GetTrackerSystemsSettings": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerSystem* p_TrackerSystems, uint32_t* p_TrackerSystemCount"
  },
  "CoreSdk_SetTrackerSystemsSettings": {
    "returnType": "SDKReturnCode",
    "parameters": "TrackerSystem* p_TrackerSystems"
  },
  "CoreSdk_SetTrackerTimeOutEnabled": {
    "returnType": "SDKReturnCode",
    "parameters": "bool p_UseTimeOut"
  },
  "CoreSdk_GetTrackerTimeOutEnabled": {
    "returnType": "SDKReturnCode",
    "parameters": "bool* p_UseTimeOut"
  },
  "CoreSdk_SetTrackerTimeOut": {
    "returnType": "SDKReturnCode",
    "parameters": "float p_TimeOut"
  },
  "CoreSdk_GetTrackerTimeOut": {
    "returnType": "SDKReturnCode",
    "parameters": "float* p_TimeOut"
  },
  "CoreSdk_GetGestureLandscapeData": {
    "returnType": "SDKReturnCode",
    "parameters": "GestureLandscapeData* p_LandscapeDataArray, uint32_t p_ArraySize"
  },
  "CoreSdk_GetGestureStreamData": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GestureStreamDataIndex, uint32_t p_StartDataIndex, GestureProbabilities* p_GestureProbabilitiesCollection"
  },
  "CoreSdk_GloveCalibrationStart": {
    "returnType": "SDKReturnCode",
    "parameters": "GloveCalibrationArgs p_CalibrationArgs, bool* p_Result"
  },
  "CoreSdk_GloveCalibrationStop": {
    "returnType": "SDKReturnCode",
    "parameters": "GloveCalibrationArgs p_CalibrationArgs, bool* p_Result"
  },
  "CoreSdk_GloveCalibrationFinish": {
    "returnType": "SDKReturnCode",
    "parameters": "GloveCalibrationArgs p_CalibrationArgs, bool* p_Result"
  },
  "CoreSdk_GloveCalibrationGetNumberOfSteps": {
    "returnType": "SDKReturnCode",
    "parameters": "GloveCalibrationArgs p_CalibrationArgs, uint32_t* p_NumberOfSteps"
  },
  "CoreSdk_GloveCalibrationGetStepData": {
    "returnType": "SDKReturnCode",
    "parameters": "GloveCalibrationStepArgs p_CalibrationStepArgs, GloveCalibrationStepData* p_Data"
  },
  "CoreSdk_GloveCalibrationStartStep": {
    "returnType": "SDKReturnCode",
    "parameters": "GloveCalibrationStepArgs p_CalibrationStepArgs, bool* p_Result"
  },
  "CoreSdk_GetGloveCalibrationSize": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveId, uint32_t* p_Size"
  },
  "CoreSdk_GetGloveCalibrationSizeForUser": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_UserId, Side p_Side, GloveProfileType p_ProfileType, uint32_t* p_Size"
  },
  "CoreSdk_GetGloveCalibration": {
    "returnType": "SDKReturnCode",
    "parameters": "unsigned char* p_CalibrationBytes, uint32_t p_BytesLength"
  },
  "CoreSdk_SetGloveCalibration": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveId, unsigned char* p_CalibrationBytes, uint32_t p_BytesLength, SetGloveCalibrationReturnCode* p_Result"
  },
  "CoreSdk_SetGloveCalibrationForUser": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_UserId, unsigned char* p_CalibrationBytes, uint32_t p_BytesLength, SetGloveCalibrationReturnCode* p_Result"
  },
  "CoreSdk_GetSkeletonInfo": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonIndex, SkeletonInfo* p_Info"
  },
  "CoreSdk_GetSkeletonData": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonIndex, SkeletonNode* p_Nodes, uint32_t p_NodeCount"
  },
  "CoreSdk_SetRawSkeletonHandMotion": {
    "returnType": "SDKReturnCode",
    "parameters": "HandMotion p_HandMotion"
  },
  "CoreSdk_GetRawSkeletonHandMotion": {
    "returnType": "SDKReturnCode",
    "parameters": "HandMotion* p_HandMotion"
  },
  "CoreSdk_GetRawSkeletonInfo": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonIndex, RawSkeletonInfo* p_Info"
  },
  "CoreSdk_GetRawSkeletonData": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonIndex, SkeletonNode* p_Nodes, uint32_t p_NodeCount"
  },
  "CoreSdk_GetRawDeviceData": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_RawDeviceDataIndex, RawDeviceData* p_RawDeviceData"
  },
  "CoreSdk_DoesSkeletonGloveSupportHaptics": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonId, Side p_HandType, bool* p_IsHaptics"
  },
  "CoreSdk_CreateSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "SkeletonSetupInfo p_Skeleton, uint32_t* p_SkeletonSetupIndex"
  },
  "CoreSdk_AddNodeToSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, NodeSetup p_Node"
  },
  "CoreSdk_AddChainToSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, ChainSetup p_Chain"
  },
  "CoreSdk_AddColliderToSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, ColliderSetup p_Collider"
  },
  "CoreSdk_AddMeshSetupToSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t p_NodeID, uint32_t* p_MeshSetupIndex"
  },
  "CoreSdk_AddVertexToMeshSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t p_MeshSetupIndex, Vertex p_Vertex"
  },
  "CoreSdk_AddTriangleToMeshSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t p_MeshSetupIndex, Triangle p_Triangle"
  },
  "CoreSdk_OverwriteSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, SkeletonSetupInfo p_SkeletonSetup"
  },
  "CoreSdk_OverwriteChainToSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, ChainSetup p_Chain"
  },
  "CoreSdk_OverwriteNodeToSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, NodeSetup p_Node"
  },
  "CoreSdk_GetSkeletonSetupArraySizes": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, SkeletonSetupArraySizes* p_SkeletonInfo"
  },
  "CoreSdk_AllocateChainsForSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex"
  },
  "CoreSdk_PrepareSkeletonSetup": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex"
  },
  "CoreSdk_GetSkeletonSetupInfo": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, SkeletonSetupInfo* p_SDK"
  },
  "CoreSdk_GetSkeletonSetupChains": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, ChainSetup* p_SDK"
  },
  "CoreSdk_GetSkeletonSetupChainsArray": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, ChainSetup* p_ChainSetupArray, uint32_t p_ArraySize"
  },
  "CoreSdk_GetSkeletonSetupNodes": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, NodeSetup* p_SDK"
  },
  "CoreSdk_GetSkeletonSetupNodesArray": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, NodeSetup* p_NodeSetupArray, uint32_t p_ArraySize"
  },
  "CoreSdk_GetSkeletonSetupColliders": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, ColliderSetup* p_SDK"
  },
  "CoreSdk_GetRawSkeletonNodeCount": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveId, uint32_t* p_NodeCount"
  },
  "CoreSdk_GetRawSkeletonNodeInfo": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveId, NodeInfo* p_NodeInfo"
  },
  "CoreSdk_GetRawSkeletonNodeInfoArray": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_GloveId, NodeInfo* p_NodeInfoArray, uint32_t p_ArraySize"
  },
  "CoreSdk_LoadSkeleton": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t* p_SkeletonId"
  },
  "CoreSdk_UnloadSkeleton": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonId"
  },
  "CoreSdk_SaveTemporarySkeleton": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId, bool p_IsSkeletonModified"
  },
  "CoreSdk_CompressTemporarySkeletonAndGetSize": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId, uint32_t* p_TemporarySkeletonLengthInBytes"
  },
  "CoreSdk_GetCompressedTemporarySkeletonData": {
    "returnType": "SDKReturnCode",
    "parameters": "unsigned char* p_TemporarySkeletonData, uint32_t p_TemporarySkeletonLengthInBytes"
  },
  "CoreSdk_GetTemporarySkeleton": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId"
  },
  "CoreSdk_GetTemporarySkeletonFromCompressedData": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId, unsigned char* p_TemporarySkeletonData, uint32_t p_TemporarySkeletonLengthInBytes"
  },
  "CoreSdk_ClearTemporarySkeleton": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId"
  },
  "CoreSdk_ClearAllTemporarySkeletons": {
    "returnType": "SDKReturnCode",
    "parameters": ""
  },
  "CoreSdk_GetTemporarySkeletonCountForAllSessions": {
    "returnType": "SDKReturnCode",
    "parameters": "TemporarySkeletonCountForAllSessions* p_TemporarySkeletonCountForAllSessions"
  },
  "CoreSdk_GetTemporarySkeletonsInfoForSession": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_SessionId, TemporarySkeletonsInfoForSession* p_TemporarySkeletonsInfoForSession"
  },
  "CoreSdk_AddUser": {
    "returnType": "SDKReturnCode",
    "parameters": "char* p_Name, uint32_t* p_UserID"
  },
  "CoreSdk_RemoveUser": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_Id"
  },
  "CoreSdk_SetUserName": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_Id, char* p_Name"
  },
  "CoreSdk_GetAutoUserAssignment": {
    "returnType": "SDKReturnCode",
    "parameters": "bool* p_Enabled"
  },
  "CoreSdk_SetAutoUserAssignment": {
    "returnType": "SDKReturnCode",
    "parameters": "bool p_Enabled"
  },
  "CoreSdk_AssignDongleToUser": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_Id, uint32_t p_DongleId"
  },
  "CoreSdk_AssignGloveToUser": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_UserId, uint32_t p_GloveId, Side p_Side"
  },
  "CoreSdk_MoveUserUp": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_Id"
  },
  "CoreSdk_MoveUserDown": {
    "returnType": "SDKReturnCode",
    "parameters": "uint32_t p_Id"
  }
} as const);
export type ManusFunctionName = keyof typeof manusSdkFunctions;
export const manusSdkCallbacks = Object.freeze([
  {
    "name": "ConnectedToCoreCallback_t",
    "parameters": "const ManusHost* const p_Host"
  },
  {
    "name": "DisconnectedFromCoreCallback_t",
    "parameters": "const ManusHost* const p_Host"
  },
  {
    "name": "LoggingCallback_t",
    "parameters": "LogSeverity p_Severity, const char* const p_Log, uint32_t p_Length"
  },
  {
    "name": "SkeletonStreamCallback_t",
    "parameters": "const SkeletonStreamInfo* const p_SkeletonInfo"
  },
  {
    "name": "LandscapeStreamCallback_t",
    "parameters": "const Landscape* const p_Landscape"
  },
  {
    "name": "TrackerStreamCallback_t",
    "parameters": "const TrackerStreamInfo* const p_TrackerStreamInfo"
  },
  {
    "name": "ErgonomicsStreamCallback_t",
    "parameters": "const ErgonomicsStream* const p_Ergonomics"
  },
  {
    "name": "SystemStreamCallback_t",
    "parameters": "const SystemMessage* const p_SystemMessage"
  },
  {
    "name": "RawSkeletonStreamCallback_t",
    "parameters": "const SkeletonStreamInfo* const p_SkeletonInfo"
  },
  {
    "name": "RawDeviceDataStreamCallback_t",
    "parameters": "const RawDeviceDataInfo* const p_RawDeviceDataInfo"
  },
  {
    "name": "GestureStreamCallback_t",
    "parameters": "const GestureStreamInfo* const p_GestureStream"
  }
] as const);
