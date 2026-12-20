/** MANUS SDK3.2.1 functional field/enum contracts;independent JS representation.
 * Vendor headers,comments,implementation and binaries are not redistributed. See source.json. */
/** Native declarations for discoverability/reference,not JS FFI bindings or callable commands. Pointer/out parameters require the optional native owner. */
export declare const manusSdkFunctions: Readonly<{
    readonly CoreSdk_InitializeCore: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "";
    };
    readonly CoreSdk_InitializeIntegrated: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "";
    };
    readonly CoreSdk_ShutDown: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "";
    };
    readonly CoreSdk_SetSessionType: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "SessionType p_SessionType";
    };
    readonly CoreSdk_SetSettingsLocation: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "const char* p_SettingsLocation";
    };
    readonly CoreSdk_SetLogLocation: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "const char* p_LogLocation";
    };
    readonly CoreSdk_WasDllBuiltInDebugConfiguration: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "bool* p_WasBuiltInDebugConfiguration";
    };
    readonly CoreSdk_GetTimestampInfo: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "ManusTimestamp p_Timestamp, ManusTimestampInfo* p_Info";
    };
    readonly CoreSdk_SetTimestampInfo: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "ManusTimestamp* p_Timestamp, ManusTimestampInfo p_Info";
    };
    readonly CoreSdk_LookForHosts: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_WaitSeconds = 1, bool p_LoopbackOnly = false";
    };
    readonly CoreSdk_GetNumberOfAvailableHostsFound: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_NumberOfAvailableHostsFound";
    };
    readonly CoreSdk_GetAvailableHostsFound: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "ManusHost* p_AvailableHostsFound, const uint32_t p_NumberOfHostsThatFitInArray";
    };
    readonly CoreSdk_GetIsConnectedToCore: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "bool* p_ConnectedToCore";
    };
    readonly CoreSdk_ConnectGRPC: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "";
    };
    readonly CoreSdk_Disconnect: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "";
    };
    readonly CoreSdk_ConnectToHost: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "ManusHost p_Host";
    };
    readonly CoreSdk_InitializeCoordinateSystemWithVUH: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "CoordinateSystemVUH p_CoordinateSystem, bool p_UseWorldCoordinates";
    };
    readonly CoreSdk_InitializeCoordinateSystemWithDirection: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "CoordinateSystemDirection p_CoordinateSystem, bool p_UseWorldCoordinates";
    };
    readonly CoreSdk_GetVersionsAndCheckCompatibility: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "ManusVersion* p_SdkVersion, ManusVersion* p_CoreVersion, bool* p_AreVersionsCompatible";
    };
    readonly CoreSdk_GetSessionId: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_SessionId";
    };
    readonly CoreSdk_RegisterCallbackForOnConnect: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "ConnectedToCoreCallback_t p_ConnectedCallback";
    };
    readonly CoreSdk_RegisterCallbackForOnDisconnect: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "DisconnectedFromCoreCallback_t p_DisconnectedCallback";
    };
    readonly CoreSdk_RegisterCallbackForOnLog: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "LoggingCallback_t p_LoggingCallback";
    };
    readonly CoreSdk_RegisterCallbackForSkeletonStream: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "SkeletonStreamCallback_t p_SkeletonStreamCallback";
    };
    readonly CoreSdk_RegisterCallbackForTrackerStream: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerStreamCallback_t p_TrackerStreamCallback";
    };
    readonly CoreSdk_RegisterCallbackForLandscapeStream: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "LandscapeStreamCallback_t p_LandscapeStreamCallback";
    };
    readonly CoreSdk_RegisterCallbackForSystemStream: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "SystemStreamCallback_t p_SystemStreamCallback";
    };
    readonly CoreSdk_RegisterCallbackForErgonomicsStream: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "ErgonomicsStreamCallback_t p_ErgonomicsStreamCallback";
    };
    readonly CoreSdk_RegisterCallbackForRawSkeletonStream: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "RawSkeletonStreamCallback_t p_RawSkeletonStreamCallback";
    };
    readonly CoreSdk_RegisterCallbackForRawDeviceDataStream: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "RawDeviceDataStreamCallback_t p_RawDeviceDataStreamCallback";
    };
    readonly CoreSdk_RegisterCallbackForGestureStream: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "GestureStreamCallback_t p_GestureStreamCallback";
    };
    readonly CoreSdk_SetLicense: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_DongleId, const char* p_LicenseString, uint32_t p_LicenseStringSize, Response* p_Response";
    };
    readonly CoreSdk_RetrieveLicense: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_DongleId, Response* p_Response";
    };
    readonly CoreSdk_UpdateFirmware: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_DeviceId, Response* p_Response";
    };
    readonly CoreSdk_PairGlove: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveID, bool* p_Result";
    };
    readonly CoreSdk_PairGloveToDongle: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveID, uint32_t p_DongleID, bool* p_Result";
    };
    readonly CoreSdk_UnpairGlove: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveID, bool* p_Result";
    };
    readonly CoreSdk_VibrateFingersForGlove: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveId, const float* p_Powers";
    };
    readonly CoreSdk_VibrateFingersForSkeleton: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonId, Side p_HandType, const float* p_Powers";
    };
    readonly CoreSdk_GetGloveIdOfUser_UsingUserId: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_UserId, Side p_HandType, uint32_t* p_GloveId";
    };
    readonly CoreSdk_GetNumberOfAvailableGloves: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_NumberOfAvailableGloves";
    };
    readonly CoreSdk_GetIdsOfAvailableGloves: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_IdsOfAvailableGloves, uint32_t p_NumberOfIdsThatFitInArray";
    };
    readonly CoreSdk_GetGlovesForDongle: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_DongleId, uint32_t* p_LeftGloveId, uint32_t* p_RightGloveId";
    };
    readonly CoreSdk_GetDataForGlove_UsingGloveId: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveId, GloveLandscapeData* p_GloveData";
    };
    readonly CoreSdk_GetDataForDongle: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_DongleId, DongleLandscapeData* p_DongleData";
    };
    readonly CoreSdk_GetNumberOfDongles: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_NumberOfDongles";
    };
    readonly CoreSdk_GetDongleIds: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_DongleIds, uint32_t p_NumberOfIdsThatFitInArray";
    };
    readonly CoreSdk_SetRawSkeletonPinchCompensation: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "bool p_Enable";
    };
    readonly CoreSdk_GetRawSkeletonPinchCompensation: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "bool* p_Enabled";
    };
    readonly CoreSdk_SetRawSkeletonCasingCompensation: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "float p_FilterStength";
    };
    readonly CoreSdk_GetRawSkeletonCasingCompensation: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "float* p_FilterStength";
    };
    readonly CoreSdk_GetNumberOfAvailableUsers: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_NumberOfAvailableUsers";
    };
    readonly CoreSdk_GetIdsOfAvailableUsers: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_IdsOfAvailableUsers, uint32_t p_NumberOfIdsThatFitInArray";
    };
    readonly CoreSdk_GetTrackerData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_TrackerIndex, TrackerData* p_TrackerData";
    };
    readonly CoreSdk_GetNumberOfAvailableTrackers: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_NumberOfAvailableTrackers";
    };
    readonly CoreSdk_GetIdsOfAvailableTrackers: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerId* p_IdsOfAvailableTrackers, uint32_t p_NumberOfIdsThatFitInArray";
    };
    readonly CoreSdk_GetNumberOfAvailableTrackersForUserId: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_NumberOfAvailableTrackers, uint32_t p_UserId";
    };
    readonly CoreSdk_GetIdsOfAvailableTrackersForUserId: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerId* p_IdsOfAvailableTrackers, uint32_t p_UserId, uint32_t p_NumberOfIdsThatFitInArray";
    };
    readonly CoreSdk_GetNumberOfAvailableTrackersForUserIndex: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t* p_NumberOfAvailableTrackers, uint32_t p_UserIndex";
    };
    readonly CoreSdk_GetIdsOfAvailableTrackersForUserIndex: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerId* p_IdsOfAvailableTrackers, uint32_t p_UserIndex, uint32_t p_NumberOfIdsThatFitInArray";
    };
    readonly CoreSdk_GetDataForTracker_UsingTrackerId: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerId p_TrackerId, TrackerData* p_TrackerData";
    };
    readonly CoreSdk_GetDataForTracker_UsingIdAndType: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_UserId, uint32_t p_TrackerType, TrackerData* p_TrackerData";
    };
    readonly CoreSdk_SendDataForTrackers: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "const TrackerData* p_TrackerData, uint32_t p_NumberOfTrackers";
    };
    readonly CoreSdk_SetTrackerOffset: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_UserId, const TrackerOffset* p_TrackerOffset";
    };
    readonly CoreSdk_AssignTrackerToUser: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerId p_TrackerId, uint32_t p_UserId";
    };
    readonly CoreSdk_AssignRoleToTracker: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerId p_TrackerId, TrackerType p_TrackerType";
    };
    readonly CoreSdk_GetTrackerSystemsSettings: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerSystem* p_TrackerSystems, uint32_t* p_TrackerSystemCount";
    };
    readonly CoreSdk_SetTrackerSystemsSettings: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TrackerSystem* p_TrackerSystems";
    };
    readonly CoreSdk_SetTrackerTimeOutEnabled: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "bool p_UseTimeOut";
    };
    readonly CoreSdk_GetTrackerTimeOutEnabled: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "bool* p_UseTimeOut";
    };
    readonly CoreSdk_SetTrackerTimeOut: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "float p_TimeOut";
    };
    readonly CoreSdk_GetTrackerTimeOut: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "float* p_TimeOut";
    };
    readonly CoreSdk_GetGestureLandscapeData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "GestureLandscapeData* p_LandscapeDataArray, uint32_t p_ArraySize";
    };
    readonly CoreSdk_GetGestureStreamData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GestureStreamDataIndex, uint32_t p_StartDataIndex, GestureProbabilities* p_GestureProbabilitiesCollection";
    };
    readonly CoreSdk_GloveCalibrationStart: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "GloveCalibrationArgs p_CalibrationArgs, bool* p_Result";
    };
    readonly CoreSdk_GloveCalibrationStop: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "GloveCalibrationArgs p_CalibrationArgs, bool* p_Result";
    };
    readonly CoreSdk_GloveCalibrationFinish: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "GloveCalibrationArgs p_CalibrationArgs, bool* p_Result";
    };
    readonly CoreSdk_GloveCalibrationGetNumberOfSteps: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "GloveCalibrationArgs p_CalibrationArgs, uint32_t* p_NumberOfSteps";
    };
    readonly CoreSdk_GloveCalibrationGetStepData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "GloveCalibrationStepArgs p_CalibrationStepArgs, GloveCalibrationStepData* p_Data";
    };
    readonly CoreSdk_GloveCalibrationStartStep: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "GloveCalibrationStepArgs p_CalibrationStepArgs, bool* p_Result";
    };
    readonly CoreSdk_GetGloveCalibrationSize: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveId, uint32_t* p_Size";
    };
    readonly CoreSdk_GetGloveCalibrationSizeForUser: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_UserId, Side p_Side, GloveProfileType p_ProfileType, uint32_t* p_Size";
    };
    readonly CoreSdk_GetGloveCalibration: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "unsigned char* p_CalibrationBytes, uint32_t p_BytesLength";
    };
    readonly CoreSdk_SetGloveCalibration: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveId, unsigned char* p_CalibrationBytes, uint32_t p_BytesLength, SetGloveCalibrationReturnCode* p_Result";
    };
    readonly CoreSdk_SetGloveCalibrationForUser: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_UserId, unsigned char* p_CalibrationBytes, uint32_t p_BytesLength, SetGloveCalibrationReturnCode* p_Result";
    };
    readonly CoreSdk_GetSkeletonInfo: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonIndex, SkeletonInfo* p_Info";
    };
    readonly CoreSdk_GetSkeletonData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonIndex, SkeletonNode* p_Nodes, uint32_t p_NodeCount";
    };
    readonly CoreSdk_SetRawSkeletonHandMotion: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "HandMotion p_HandMotion";
    };
    readonly CoreSdk_GetRawSkeletonHandMotion: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "HandMotion* p_HandMotion";
    };
    readonly CoreSdk_GetRawSkeletonInfo: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonIndex, RawSkeletonInfo* p_Info";
    };
    readonly CoreSdk_GetRawSkeletonData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonIndex, SkeletonNode* p_Nodes, uint32_t p_NodeCount";
    };
    readonly CoreSdk_GetRawDeviceData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_RawDeviceDataIndex, RawDeviceData* p_RawDeviceData";
    };
    readonly CoreSdk_DoesSkeletonGloveSupportHaptics: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonId, Side p_HandType, bool* p_IsHaptics";
    };
    readonly CoreSdk_CreateSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "SkeletonSetupInfo p_Skeleton, uint32_t* p_SkeletonSetupIndex";
    };
    readonly CoreSdk_AddNodeToSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, NodeSetup p_Node";
    };
    readonly CoreSdk_AddChainToSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, ChainSetup p_Chain";
    };
    readonly CoreSdk_AddColliderToSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, ColliderSetup p_Collider";
    };
    readonly CoreSdk_AddMeshSetupToSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t p_NodeID, uint32_t* p_MeshSetupIndex";
    };
    readonly CoreSdk_AddVertexToMeshSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t p_MeshSetupIndex, Vertex p_Vertex";
    };
    readonly CoreSdk_AddTriangleToMeshSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t p_MeshSetupIndex, Triangle p_Triangle";
    };
    readonly CoreSdk_OverwriteSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, SkeletonSetupInfo p_SkeletonSetup";
    };
    readonly CoreSdk_OverwriteChainToSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, ChainSetup p_Chain";
    };
    readonly CoreSdk_OverwriteNodeToSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, NodeSetup p_Node";
    };
    readonly CoreSdk_GetSkeletonSetupArraySizes: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, SkeletonSetupArraySizes* p_SkeletonInfo";
    };
    readonly CoreSdk_AllocateChainsForSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex";
    };
    readonly CoreSdk_PrepareSkeletonSetup: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex";
    };
    readonly CoreSdk_GetSkeletonSetupInfo: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, SkeletonSetupInfo* p_SDK";
    };
    readonly CoreSdk_GetSkeletonSetupChains: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, ChainSetup* p_SDK";
    };
    readonly CoreSdk_GetSkeletonSetupChainsArray: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, ChainSetup* p_ChainSetupArray, uint32_t p_ArraySize";
    };
    readonly CoreSdk_GetSkeletonSetupNodes: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, NodeSetup* p_SDK";
    };
    readonly CoreSdk_GetSkeletonSetupNodesArray: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, NodeSetup* p_NodeSetupArray, uint32_t p_ArraySize";
    };
    readonly CoreSdk_GetSkeletonSetupColliders: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, ColliderSetup* p_SDK";
    };
    readonly CoreSdk_GetRawSkeletonNodeCount: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveId, uint32_t* p_NodeCount";
    };
    readonly CoreSdk_GetRawSkeletonNodeInfo: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveId, NodeInfo* p_NodeInfo";
    };
    readonly CoreSdk_GetRawSkeletonNodeInfoArray: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_GloveId, NodeInfo* p_NodeInfoArray, uint32_t p_ArraySize";
    };
    readonly CoreSdk_LoadSkeleton: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t* p_SkeletonId";
    };
    readonly CoreSdk_UnloadSkeleton: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonId";
    };
    readonly CoreSdk_SaveTemporarySkeleton: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId, bool p_IsSkeletonModified";
    };
    readonly CoreSdk_CompressTemporarySkeletonAndGetSize: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId, uint32_t* p_TemporarySkeletonLengthInBytes";
    };
    readonly CoreSdk_GetCompressedTemporarySkeletonData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "unsigned char* p_TemporarySkeletonData, uint32_t p_TemporarySkeletonLengthInBytes";
    };
    readonly CoreSdk_GetTemporarySkeleton: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId";
    };
    readonly CoreSdk_GetTemporarySkeletonFromCompressedData: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId, unsigned char* p_TemporarySkeletonData, uint32_t p_TemporarySkeletonLengthInBytes";
    };
    readonly CoreSdk_ClearTemporarySkeleton: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SkeletonSetupIndex, uint32_t p_SessionId";
    };
    readonly CoreSdk_ClearAllTemporarySkeletons: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "";
    };
    readonly CoreSdk_GetTemporarySkeletonCountForAllSessions: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "TemporarySkeletonCountForAllSessions* p_TemporarySkeletonCountForAllSessions";
    };
    readonly CoreSdk_GetTemporarySkeletonsInfoForSession: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_SessionId, TemporarySkeletonsInfoForSession* p_TemporarySkeletonsInfoForSession";
    };
    readonly CoreSdk_AddUser: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "char* p_Name, uint32_t* p_UserID";
    };
    readonly CoreSdk_RemoveUser: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_Id";
    };
    readonly CoreSdk_SetUserName: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_Id, char* p_Name";
    };
    readonly CoreSdk_GetAutoUserAssignment: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "bool* p_Enabled";
    };
    readonly CoreSdk_SetAutoUserAssignment: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "bool p_Enabled";
    };
    readonly CoreSdk_AssignDongleToUser: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_Id, uint32_t p_DongleId";
    };
    readonly CoreSdk_AssignGloveToUser: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_UserId, uint32_t p_GloveId, Side p_Side";
    };
    readonly CoreSdk_MoveUserUp: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_Id";
    };
    readonly CoreSdk_MoveUserDown: {
        readonly returnType: "SDKReturnCode";
        readonly parameters: "uint32_t p_Id";
    };
}>;
export type ManusFunctionName = keyof typeof manusSdkFunctions;
export declare const manusSdkCallbacks: readonly [{
    readonly name: "ConnectedToCoreCallback_t";
    readonly parameters: "const ManusHost* const p_Host";
}, {
    readonly name: "DisconnectedFromCoreCallback_t";
    readonly parameters: "const ManusHost* const p_Host";
}, {
    readonly name: "LoggingCallback_t";
    readonly parameters: "LogSeverity p_Severity, const char* const p_Log, uint32_t p_Length";
}, {
    readonly name: "SkeletonStreamCallback_t";
    readonly parameters: "const SkeletonStreamInfo* const p_SkeletonInfo";
}, {
    readonly name: "LandscapeStreamCallback_t";
    readonly parameters: "const Landscape* const p_Landscape";
}, {
    readonly name: "TrackerStreamCallback_t";
    readonly parameters: "const TrackerStreamInfo* const p_TrackerStreamInfo";
}, {
    readonly name: "ErgonomicsStreamCallback_t";
    readonly parameters: "const ErgonomicsStream* const p_Ergonomics";
}, {
    readonly name: "SystemStreamCallback_t";
    readonly parameters: "const SystemMessage* const p_SystemMessage";
}, {
    readonly name: "RawSkeletonStreamCallback_t";
    readonly parameters: "const SkeletonStreamInfo* const p_SkeletonInfo";
}, {
    readonly name: "RawDeviceDataStreamCallback_t";
    readonly parameters: "const RawDeviceDataInfo* const p_RawDeviceDataInfo";
}, {
    readonly name: "GestureStreamCallback_t";
    readonly parameters: "const GestureStreamInfo* const p_GestureStream";
}];
