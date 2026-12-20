/** Expected method contracts from75 official Cortex V4 documentation pages,retrieved2026-10-22.
 * Fields depend on Cortex version/license/headset. Example-derived fields are optional,not assumed universal.
 * Native extensions stay explicit; no example package imported. */
import type { CortexJson, CortexObject, CortexInfo, CortexProfile, CortexStream, CortexUserLogin, CortexHeadset, CortexSession, CortexSubscribeResult, CortexUnsubscribeResult, CortexAuthorization, CortexAccess, CortexUserInformation } from './models.js';
import type { CortexRecord, CortexRecordMarker, CortexSubject, CortexDemographicAttribute, CortexRecordQuery, CortexRecordOrder, CortexSubjectQuery, CortexSubjectOrder, CortexRecordQueryResult, CortexSubjectQueryResult } from './objects.js';
export interface CortexParams {
    /** This method is to generate a Cortex access token. Most of the methods of the Cortex API require this token as a parameter. Application can specify the license key and the amount of sessions to be debited from the license and use them locally. ### Cortex token The token is linked to your application. It cannot be used with another application. The token is also linked to the EmotivID of the current user. It cannot be used with another EmotivID. So if the user logs out in EMOTIV Launcher, and then logs in with another EmotivID, your application must call this API again to get a new token. Your application can save the Cortex token and reuse it  Source:https://emotiv.gitbook.io/cortex-api/authentication/authorize.md */
    readonly authorize: {
        /** The client id of your Cortex application. */
        readonly clientId: string;
        /** The client secret of your Cortex application. */
        readonly clientSecret: string;
        /** A license id. In most cases, you don't need to specify the license id. Cortex will find the appropriate license based on the client id. */
        readonly license?: string;
        /** Number of sessions to debit from the license, so that it can be spent locally without having to authorize again. You need to debit the license only if you want to activate a session . The default value is zero. */
        readonly debit?: number;
    };
    /** The configMapping API manages EEG channel mapping configurations for a EPOC Flex headset. This API allows you to create, get, read, update and delete mapping configurations. To connect to an EPOC Flex headset, you must input a specific EEG channel mapping or the name of an existing mapping for the current Emotiv user. Source:https://emotiv.gitbook.io/cortex-api/headset/configmapping.md */
    readonly configMapping: {
        /** A valid Cortex token from a successful authentication. */
        readonly cortexToken: string;
        /** Action to perform: create, get, read, update, or delete. */
        readonly status: string;
        /** Unique ID of a mapping configuration (required for read, delete). */
        readonly uuid?: string;
        /** Name of the configuration (required for create ). */
        readonly name?: string;
        /** Key-value pairs define EEG sensor mapping (required for create; optional for update). More details are available here. */
        readonly mappings?: CortexObject;
    };
    /** This method is to configure the opt-out feature for the records. This feature lets you decide if the records created by your application on the local machine are uploaded to the EMOTIV cloud or not. If the opt-out is on (ie the parameter newOptOut is true) then the records created on this machine will not be uploaded to the cloud. If the opt-out is off (ie the parameter newOptOut is false) then the records created on this machine will be uploaded to the cloud. Please note that changing the opt-out configuration has no effect on the records previously created on the local computer. It only affects the records created after the change. Changing Source:https://emotiv.gitbook.io/cortex-api/records/configoptout.md */
    readonly configOptOut: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "get" or "set". Use "get" to read the current configuration of the opt-out feature. Use "set" to turn the opt-out on or off. */
        readonly status: "get" | "set";
        /** If the status is "set" then you must set this parameter to true or false, in order to turn the opt-out feature on or off. If the status is "get" then you should omit this parameter. */
        readonly newOptOut?: boolean;
    };
    /** This method is to connect or disconnect a headset. It can also refresh the list of available Bluetooth headsets returned by queryHeadsets. Please note that connecting and disconnecting a headset can take a few seconds. Before you call createSession on a headset, make sure that Cortex is connected to this headset. You can use queryHeadsets to check the connection status of the headset. {% hint style="info" %} This method is not available on iOS.\ On iOS the user must connect and disconnect the headset in EMOTIV App. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/headset/controldevice.md */
    readonly controlDevice: {
        /** The command must be "connect", "disconnect" or "refresh". */
        readonly command: "connect" | "disconnect" | "refresh";
        /** The id of the headset that you want to connect or disconnect. The headset id is returned by queryHeadsets . If the command is "refresh", then you should omit this parameter. */
        readonly headset?: string;
        /** The EEG sensor mapping of the EPOC Flex headset that you want to connect. If the command is not "connect", or if the headset is not an EPOC Flex, then you should omit this parameter. */
        readonly mappings?: CortexObject;
        /** If the command is "connect" or "disconnect" then this parameter can be "dongle", "bluetooth" or "usb cable", or you can omit it. If the command is "refresh" then you should omit this parameter. This parameter was added in Cortex 2.2.1 */
        readonly connectionType?: string;
        /** Specify the EEG sensor mapping name for the EPOC Flex headset you wish to connect. This can be retrieved using configMapping. If you provide this parameter, the mappings parameter will be ignored. */
        readonly flexConfigName?: string;
    };
    /** This method is to create a new record. {% hint style="info" %} You must create and activate a session before you call this method. See createSession for details. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/records/createrecord.md */
    readonly createRecord: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A session id returned by createSession. */
        readonly session: string;
        /** The title of the record. Must be 200 characters or less. */
        readonly title: string;
        /** The description of the record. */
        readonly description?: string;
        /** The name of a subject created by createSubject. The subject is the person wearing the headset during the record. If you omit this field, then Cortex assumes that the current user is using the headset. */
        readonly subjectName?: string;
        /** A list of tags you can associate to this record. You can use queryRecords to search the records by tags. */
        readonly tags?: readonly string[];
        /** An experiment id you can associate to this record. If you omit this parameter then the experimentId of the record will be zero. This parameter was added in Cortex 2.2.1 */
        readonly experimentId?: number;
    };
    /** This method is to open a session with an EMOTIV headset. To open a session with a headset, the status of the headset must be "connected". If the status is "discovered", then you must call controlDevice to connect the headset. You cannot open a session with a headset connected by a USB cable. You can use queryHeadsets to check the status and connection type of the headset. You can use updateSession to activate or close a session. See Sessions for details. {% hint style="info" %} Make sure the headset has the status "connected" before you call this method. Use queryHeadsets to check the status of the headset. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/session/createsession.md */
    readonly createSession: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "open" or "active". */
        readonly status: "open" | "active";
        /** A headset id returned by queryHeadsets. If you omit this parameter, then Cortex will use the first connected headset. */
        readonly headset?: string;
    };
    /** This method is to create a new subject. Then you can associate the subject to a record when you call createRecord. This method was added in Cortex 2.1 Source:https://emotiv.gitbook.io/cortex-api/subjects/createsubject.md */
    readonly createSubject: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** The name of the subject. Must be 30 characters or less. */
        readonly subjectName: string;
        /** The date of birth of the subject. The format must be "YYYY-MM-DD", e.g. "1980-12-25". */
        readonly dateOfBirth?: string;
        /** Must be "M", "F" or "U". These letters stands for male, female and unknown respectively. */
        readonly sex?: "M" | "F" | "U";
        /** The Alpha-2 ISO code of the country the subject lives in. */
        readonly countryCode?: string;
        /** The state the subject lives in. */
        readonly state?: string;
        /** The city the subject lives in. */
        readonly city?: string;
        /** A list of demographic attribute objects. See Subject object. */
        readonly attributes?: readonly CortexDemographicAttribute[];
    };
    /** This method is to delete one or more records. The records will be deleted from the local computer, but also from the EMOTIV account of the user in the cloud, and from any computer where the user is logged in. Your application cannot delete a record that was created by another application. {% hint style="danger" %} Deleting a record is irreversible. There is no way to recover a deleted record. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/records/deleterecord.md */
    readonly deleteRecord: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** An array of record ids. */
        readonly records: readonly string[];
    };
    /** This method is to delete one or more subjects. {% hint style="danger" %} Deleting a subject is irreversible. There is no way to recover a deleted subject. {% endhint %} This method was added in Cortex 2.1 Source:https://emotiv.gitbook.io/cortex-api/subjects/deletesubjects.md */
    readonly deleteSubjects: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A list a subject names. */
        readonly subjects: readonly string[];
    };
    /** This method is to export one or more records to EDF or CSV files. You can export the raw EEG data, the motion data, the performance metrics and the band powers. The available data streams depend on the license of the record. You can check the field licenceScope in the Record object to know which data streams are available. By default, you can only export the records that were created by your application. If you want to export a record that was created by another application (e.g. Emotiv PRO or EMOTIV LABS) then you must provide the license id of this application in the parameter licenseIds. In order to export a record created by EMOTIV LABS,  Source:https://emotiv.gitbook.io/cortex-api/records/exportrecord.md */
    readonly exportRecord: {
        /** A token returned by authorize . */
        readonly cortexToken: string;
        /** An array of record ids. These are the ids of the records you want to export. */
        readonly recordIds: readonly string[];
        /** The path of a local folder. Cortex will write the exported files in that folder. You must create this folder before you call this method. Cortex will return an error if the folder doesn't exist. On iOS, this parameter doesn't exist. Cortex exports the data to the "Documents" folder of the current application. */
        readonly folder: string;
        /** List of the data streams you want to export. */
        readonly streamTypes: readonly string[];
        /** The format of the exported files. Must be "EDF", "EDFPLUS", "BDFPLUS" or "CSV". */
        readonly format: "EDF" | "EDFPLUS" | "BDFPLUS" | "CSV";
        /** If the format is "EDF", then you must omit this parameter. If the format is "CSV", then this parameter must be "V1" or "V2". */
        readonly version?: "V1" | "V2";
        /** The default value is an empty list, which means that you can only export the records created by your application. You can provide the license ID of other applications in order to export the records created by these applications. This parameter was added in Cortex 2.6.3 */
        readonly licenseIds?: readonly string[];
        /** If true then the exported JSON file will include the demographic data of the user. It is only for the records created by EMOTIV LABS . The default value is false . This parameter was added in Cortex 2.6.3 */
        readonly includeDemographics?: boolean;
        /** If true then the exported JSON file will include the survey data of the record. It is only for the records created by EMOTIV LABS . The default value is false . This parameter was added in Cortex 2.6.3 From Cortex 3.5.0, survey data will be exported in a separate CSV file (along with JSON file). */
        readonly includeSurvey?: boolean;
        /** If true then the markers of the records will be exported to a CSV file. This file is compatible with EEGLAB . The default value is false . This parameter was added in Cortex 2.6.3 */
        readonly includeMarkerExtraInfos?: boolean;
        /** If true then deprecated performance metrics (i.e. Focus) will be exported. The default value is false . This parameter was added in Cortex 3.5.6 */
        readonly includeDeprecatedPM?: boolean;
    };
    /** This method can get or set the signature used by the facial expression detection. The "universal" signature contains some generic parameters. It doesn't need (nor accept) any training. It is the default signature. Cortex uses it automatically when the profile doesn't contain any training. The "trained" signature uses the training from the user. The profile must contain at least one training before you can switch to this signature. Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/facialexpressionsignaturetype.md */
    readonly facialExpressionSignatureType: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "get" or "set". */
        readonly status: "get" | "set";
        /** The name of a profile. */
        readonly profile?: string;
        /** A session id returned by createSession. */
        readonly session?: string;
        /** If the status is "set", then this parameter must be "universal" or "trained". */
        readonly signature?: "universal" | "trained";
    };
    /** This method can get or set the threshold of a facial expression action for a specific profile. Actions with a low threshold are less likely to be detected. Actions with a high threshold will be detected more often. Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/facialexpressionthreshold.md */
    readonly facialExpressionThreshold: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "get" or "set". */
        readonly status: "get" | "set";
        /** You get or set the threshold for this action. */
        readonly action: string;
        /** A profile name. */
        readonly profile?: string;
        /** A session id returned by createSession. */
        readonly session?: string;
        /** If the status is "set", this parameter must be a number between 0 and 1000. This will be the new threshold of the action. */
        readonly value?: number;
    };
    /** This method uses a Cortex token to generate a new Cortex token. You can use this method to extend the expiration date of a token. See authorize for details. Source:https://emotiv.gitbook.io/cortex-api/authentication/generatenewtoken.md */
    readonly generateNewToken: {
        /** A token returned by authorize */
        readonly cortexToken: string;
        /** The client id of your Cortex application */
        readonly clientId: string;
        /** The client secret of your Cortex application */
        readonly clientSecret: string;
    };
    /** This method returns information about the Cortex service, like its version and build number. Source:https://emotiv.gitbook.io/cortex-api/connecting-to-the-cortex-api/getcortexinfo.md */
    readonly getCortexInfo: Readonly<Record<string, never>>;
    /** This method returns the training profile that is currently loaded for a specific headset. Source:https://emotiv.gitbook.io/cortex-api/bci/getcurrentprofile.md */
    readonly getCurrentProfile: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A headset id returned by queryHeadsets. */
        readonly headset: string;
    };
    /** This method returns the list of valid names and values for the demographic attribute objects. This method was added in Cortex 2.1 Source:https://emotiv.gitbook.io/cortex-api/subjects/getdemographicattributes.md */
    readonly getDemographicAttributes: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
    };
    /** This method returns useful information about the mental command training or the facial expression training. Source:https://emotiv.gitbook.io/cortex-api/bci/getdetectioninfo.md */
    readonly getDetectionInfo: {
        /** Must be "mentalCommand" or "facialExpression". */
        readonly detection: "mentalCommand" | "facialExpression";
    };
    /** This method returns information about the license currently used by your application. Source:https://emotiv.gitbook.io/cortex-api/authentication/getlicenseinfo.md */
    readonly getLicenseInfo: {
        /** A token returned by authorize */
        readonly cortexToken: string;
    };
    /** This method returns a list of records, selected by their id. Source:https://emotiv.gitbook.io/cortex-api/records/getrecordinfos.md */
    readonly getRecordInfos: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A list of records id. */
        readonly recordIds: readonly string[];
    };
    /** This method returns the list of the trained actions of a profile. For each action, you also see how many times the user trained this action. Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/gettrainedsignatureactions.md */
    readonly getTrainedSignatureActions: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "mentalCommand" or "facialExpression". */
        readonly detection: "mentalCommand" | "facialExpression";
        /** The name of a profile. */
        readonly profile?: string;
        /** A session id returned by createSession. */
        readonly session?: string;
    };
    /** This method returns the duration of a training. It is the approximate time needed by Cortex to decide if a training is a success or a failure. See BCI for details. Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/gettrainingtime.md */
    readonly getTrainingTime: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "mentalCommand" or "facialExpression". */
        readonly detection: "mentalCommand" | "facialExpression";
        /** A session id returned by createSession. */
        readonly session: string;
    };
    /** This method returns basic information about the current user. Source:https://emotiv.gitbook.io/cortex-api/authentication/getuserinformation.md */
    readonly getUserInformation: {
        /** A token returned by authorize */
        readonly cortexToken: string;
    };
    /** Get the current logged in user. {% hint style="success" %} There is no login or logout API in Cortex. Instead, users are required to login through the EMOTIV Launcher. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/authentication/getuserlogin.md */
    readonly getUserLogin: Readonly<Record<string, never>>;
    /** Check if your application has been granted access rights or not in EMOTIV Launcher. {% hint style="success" %} Any application that connects to Cortex must request approval from the user through EMOTIV Launcher. See requestAccess for details. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/authentication/hasaccessright.md */
    readonly hasAccessRight: {
        /** The client id of your Cortex application */
        readonly clientId: string;
        /** The client secret of your Cortex application */
        readonly clientSecret: string;
    };
    /** This method is to create an "instance" marker to the current record of a session. Then you can call updateMarker to turn this marker into an "interval" marker. {% hint style="info" %} You must call createRecord before you call this method. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/markers/injectmarker.md */
    readonly injectMarker: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A session id returned by createSession . The marker will be added to the current record of this session. */
        readonly session: string;
        /** The start timestamp of the marker. It is the number of milliseconds that have elapsed since 00:00:00 Thursday, 1 January 1970 UTC.I */
        readonly time: number;
        /** The value of the marker. It can be a string or an integer. If it is an integer then it must be positive or zero. */
        readonly value: string | number;
        /** The label of the marker. */
        readonly label: string;
        /** The port of the marker, or where the marker comes from. Examples: "USB", "Serial", etc... The default value is "Software" */
        readonly port?: string;
        /** Any extra information you want to associate with the marker. */
        readonly extras?: CortexObject;
    };
    /** This method loads an empty profile for a headset. You can use this method to quickly load a profile, without having to create a profile with setupProfile. Source:https://emotiv.gitbook.io/cortex-api/bci/loadguestprofile.md */
    readonly loadGuestProfile: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A headset id returned by queryHeadsets. */
        readonly headset: string;
    };
    /** This method get or set the sensitivity of the 4 active mental command actions. Check out the usage in our BCI app. Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandactionsensitivity.md */
    readonly mentalCommandActionSensitivity: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "get" or "set". */
        readonly status: "get" | "set";
        /** A profile name. */
        readonly profile?: string;
        /** A session id returned by createSession. */
        readonly session?: string;
        /** If the status is "set", this parameters is the new sensitivities. Each value must be between 1 and 10. Bigger number indicates higher sensitivity. */
        readonly values?: readonly number[];
    };
    /** This method is to get or set the active actions for the mental command detection. If an action is inactive, then the mental command detection won't detect it anymore. Deactivate an action do not erase its trainings from the profile. Check out adding new commands and deactivating commands in our BCI app. Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandactiveaction.md */
    readonly mentalCommandActiveAction: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "set" or "get". */
        readonly status: "set" | "get";
        /** A profile name. */
        readonly profile?: string;
        /** A session id returned by createSession. */
        readonly session?: string;
        /** If the status is "set", this parameter is the list of actions to activate. You can't activate more than 4 actions. This doesn't include "neutral". */
        readonly actions?: readonly string[];
    };
    /** This method returns the brain map of a profile. The brain map is a graphic representation of the mental command training of the user. It indicates which actions are most distinct from each other and from the neutral state as measured by how often the training data is misclassified. The better training you do, the more separated the coordinates will be. Check out the usage in our BCI app. Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandbrainmap.md */
    readonly mentalCommandBrainMap: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A profile name. */
        readonly profile?: string;
        /** A session id returned by createSession. */
        readonly session?: string;
    };
    /** This method returns the skill rating of a mental command action, or the overall mental command skill rating. This is a measure of how often you can trigger the desired action as measured in the previous trainings. A higher rating indicates stronger ability to perform that action. {% hint style="warning" %} Deprecated: this method is superseded by mentalCommandBrainMap and will be removed in the future. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandgetskillrating.md */
    readonly mentalCommandGetSkillRating: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A profile name. */
        readonly profile?: string;
        /** A session id returned by createSession. */
        readonly session?: string;
        /** The mental command action. If omitted, then this method returns the overall skill ratting. */
        readonly action?: string;
    };
    /** This method returns the training threshold of the mental command detection. It also returns the score of the last mental command training. The training threshold provides an indication of minimum threshold that you should target for when training the action, and it changes according to number of total actions that you have currently activated. Any training score above the threshold is very likely to improve your profile. Any training significantly below the threshold is likely to reduce the quality of your profile. Check out the usage in our BCI app. Source:https://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandtrainingthreshold.md */
    readonly mentalCommandTrainingThreshold: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A profile name */
        readonly profile?: string;
        /** A session id returned by createSession. */
        readonly session?: string;
    };
    /** Discover details about headsets connected to your device via USB dongle, USB cable, or Bluetooth or virtual headsets enabled through the EMOTIV Launcher. Additionally, search for a specific headset using its ID or apply a wildcard for partial matches. Source:https://emotiv.gitbook.io/cortex-api/headset/queryheadsets.md */
    readonly queryHeadsets: {
        /** A headset id or a wildcard */
        readonly id?: string;
        /** Set this parameter to true to include the mapping of each EPOC FLEX headset in the result headset object. */
        readonly includeFlexMappings?: boolean;
    };
    /** This method returns the list of all the training profiles of the user. Source:https://emotiv.gitbook.io/cortex-api/bci/queryprofile.md */
    readonly queryProfile: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
    };
    /** This method returns a list of records owned by the current user. By default, you only get the records created by your application. To query the records from another application, you must filter by the license id of this application. Source:https://emotiv.gitbook.io/cortex-api/records/queryrecords.md */
    readonly queryRecords: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** An object to filter the records. */
        readonly query: CortexRecordQuery;
        /** Specify how to sort the records. */
        readonly orderBy: readonly CortexRecordOrder[];
        /** The maximum number of records that this method should return. A limit of zero means no maximum. */
        readonly limit?: number;
        /** The number of record that this method should skip before returning the result. If the limit is zero, then Cortex will ignore this parameter. */
        readonly offset?: number;
        /** If true then the record objects in the result will include the markers linked to each record. The default value is false because a record may have a large number of markers. This parameter was added in Cortex 2.1 */
        readonly includeMarkers?: boolean;
        /** If true then the record object in the result will include the field "syncStatus". This field tells you if the record was uploaded to the EMOTIV cloud or not. The default value is false . This parameter was added in Cortex 2.6.3 */
        readonly includeSyncStatusInfo?: boolean;
    };
    /** This method returns the list of the sessions created by the current application. You can create a session with createSession. {% hint style="success" %} New in 2.0: Sessions are now temporary in-memory objects. So this methods only returns the current sessions, not your past sessions. See Sessions for details. {% endhint %} Source:https://emotiv.gitbook.io/cortex-api/session/querysessions.md */
    readonly querySessions: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
    };
    /** This method returns a list of subjects owned by the current user. This method was added in Cortex 2.1 Source:https://emotiv.gitbook.io/cortex-api/subjects/querysubjects.md */
    readonly querySubjects: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** An object to filter the subjects. */
        readonly query: CortexSubjectQuery;
        /** Specify how to sort the subjects. */
        readonly orderBy: readonly CortexSubjectOrder[];
        /** The maximum number of subjects that this method should return. A limit of zero means no maximum. */
        readonly limit?: number;
        /** The number of subjects that this method should skip before returning the result. If the limit is zero, then Cortex will ignore this parameter. */
        readonly offset?: number;
    };
    /** Request user approval for the current application through EMOTIV Launcher. When your application calls this method for the first time, EMOTIV Launcher displays a message to approve your application.\ You can call this API many times, but EMOTIV Launcher will prompt the user only once.\ If the user has already approved your application, then this API does nothing. Almost all the methods of the API require that your application was approved in EMOTIV Launcher. These methods will return an error if your application wasn't approved. {% hint style="success" %} Any application that connects to Cortex must call this API to request approval from the  Source:https://emotiv.gitbook.io/cortex-api/authentication/requestaccess.md */
    readonly requestAccess: {
        /** The client id of your Cortex application */
        readonly clientId: string;
        /** The client secret of your Cortex application */
        readonly clientSecret: string;
    };
    /** This method is to ask Cortex to download the EEG/motion/CQ/detections data of a record from the EMOTIV cloud. ## Use case Suppose that the user has installed Cortex on 2 computers, named computer A and computer B. On computer A, the user creates a record, and Cortex uploads this record to the EMOTIV cloud. Then, on computer B, Cortex automatically downloads the metadata of this record, ie its name, description, start time, end time, etc... So this record is visible when you call methods like queryRecord or getRecordInfos. But Cortex doesn't automatically download the actual data of the record, ie the EEG, motion, CQ, the results of the detect Source:https://emotiv.gitbook.io/cortex-api/records/requesttodownloadrecorddata.md */
    readonly requestToDownloadRecordData: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A list of record ids. */
        readonly recordIds: readonly string[];
    };
    /** This method is to manage the training profiles of the user. You create, rename or delete a profile. You can load and unload a profile for a headset if the EEG channels of this headset is supported by this training profile. And you can save a profile after the user completed a training, or after you changed the attributes of the profile. Before you load or unload a profile, you can call getCurrentProfile to know if a profile is currently loaded, and if it was loaded by your application. Source:https://emotiv.gitbook.io/cortex-api/bci/setupprofile.md */
    readonly setupProfile: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** Must be "create", "load", "unload", "save", "rename" or "delete". */
        readonly status: "create" | "load" | "unload" | "save" | "rename" | "delete";
        /** The name of the profile. */
        readonly profile: string;
        /** A headset id returned by queryHeadsets. */
        readonly headset?: string;
        /** If the status is "rename", then you must set this parameter, and it is the new name of the profile. */
        readonly newProfileName?: string;
    };
    /** This method is to stop a record that was previously started by createRecord. This will set the end date time of the record to the current date time. Source:https://emotiv.gitbook.io/cortex-api/records/stoprecord.md */
    readonly stopRecord: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** The session id you provided when you called createRecord. */
        readonly session: string;
    };
    /** This method is to subscribe to one or more data streams. You can call unsubscribe to cancel a subscription. After you successfully subscribe to a stream, Cortex will keep sending you data sample objects. See Data Subscription for details. Source:https://emotiv.gitbook.io/cortex-api/data-subscription/subscribe.md */
    readonly subscribe: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A session id returned by createSession. */
        readonly session: string;
        /** The data streams you want to subscribe to. */
        readonly streams: readonly CortexStream[];
    };
    /** This method lets you synchronize the monotonic clock of your application with the monotonic clock of Cortex. It is an important step if you want to inject markers with a high precision. Cortex uses a different clock for each headset and it initializes this clock when the headset is connected by Bluetooth or USB dongle. This means that: You must call “syncWithHeadsetClock” after the headset is connected, not before. You must provide a headset id. If the headset is disconnected and connected again, then you must call this method again. The simplest solution is to call this method just before creating a record. ## Use Case Cortex sets the timest Source:https://emotiv.gitbook.io/cortex-api/headset/syncwithheadsetclock.md */
    readonly syncWithHeadsetClock: {
        /** The headset id. Use queryHeadset to list available headsets. */
        readonly headset: string;
        /** The monotonic time of your application. The unit is in seconds. The origin can be anything. You should get this time right before you call this API. */
        readonly monotonicTime: number;
        /** The system time of your application. It must be the number of seconds that have elapsed since 00:00:00 Thursday, 1 January 1970 UTC. You should get this time right before you call this API. */
        readonly systemTime: number;
    };
    /** This method is to control the training of the mental command and facial expression detections. Before you start a training, you should subscribe to the "sys" data stream. See BCI for details. Source:https://emotiv.gitbook.io/cortex-api/bci/training.md */
    readonly training: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A session id returned by createSession. The training will be for the headset linked to this session. */
        readonly session: string;
        /** Must be "mentalCommand" or "facialExpression". */
        readonly detection: "mentalCommand" | "facialExpression";
        /** Control what this method does, like start the training, or cancel it... Available status depends on which detection you selected. */
        readonly status: string;
        /** The action you want to train. Available actions depends on which detection you selected. */
        readonly action: string;
    };
    /** This method is to cancel a subscription that was previously created by the subscribe method. Source:https://emotiv.gitbook.io/cortex-api/data-subscription/unsubscribe.md */
    readonly unsubscribe: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A session id returned by createSession. */
        readonly session: string;
        /** The data streams you want to unsubscribe to. */
        readonly streams: readonly CortexStream[];
    };
    /** This method lets you change the settings of an EPOC+ or EPOC X headset. You can configure the EEG sample rate, EEG resolution, motion data sample rate, and motion data resolution. You can check the current settings of a headset using the method queryHeadsets. This method is for EPOC+ and EPOC X headsets only. There are no configuration settings for other EMOTIV headsets. Please note that updating the configuration of a headset can take a few seconds. {% hint style="info" %} The user must connect the headset to the computer by using a USB cable before calling this method. You can't configure the headset through a wireless connection. You can u Source:https://emotiv.gitbook.io/cortex-api/headset/updateheadset.md */
    readonly updateHeadset: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A headset id returned by queryHeadsets. */
        readonly headset: string;
        /** An object containing the setting to apply. See below. */
        readonly setting: CortexObject;
    };
    /** This method lets you set the headband position of an EPOC X headset. The headband position is important to interpret the motion data coming from the headset. The motion sensor is located in the headband. So Cortex uses the headband position to know the orientation of the motion sensor. When you start a record Cortex saves the current headband position into the record. So you should set the position before starting the record. This method was added in Cortex 2.4 Source:https://emotiv.gitbook.io/cortex-api/headset/updateheadsetcustominfo.md */
    readonly updateHeadsetCustomInfo: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A headset id returned by queryHeadsets. */
        readonly headsetId: string;
        /** Must be "back" or "top". */
        readonly headbandPosition: "back" | "top";
    };
    /** This method is to update a marker that was previously created by injectMarker. This method set the end date time of a marker, turning an "instance" marker into an "interval" marker. You can also update the extras object. The marker must belong to a record that is still in progress. You cannot update the marker if the record is already stopped. Source:https://emotiv.gitbook.io/cortex-api/markers/updatemarker.md */
    readonly updateMarker: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A session id returned by createSession. */
        readonly session: string;
        /** The id of the marker you want to update. This marker must belong to the current record of the session. */
        readonly markerId: string;
        /** The end timestamp of the marker. It is the number of milliseconds that have elapsed since 00:00:00 Thursday, 1 January 1970 UTC. */
        readonly time: number;
        /** Any extra information you want to associate with the marker. */
        readonly extras?: CortexObject;
    };
    /** This method is to update a record. You can update its title, description and its tags. Your application cannot update a record that was created by another application. Source:https://emotiv.gitbook.io/cortex-api/records/updaterecord.md */
    readonly updateRecord: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** A record id returned by createRecord. */
        readonly record: string;
        /** The new title of the record. This parameter was added in Cortex 2.5.0 */
        readonly title?: string;
        /** The new description of the record. Omit this parameter if you don't want to update the description. */
        readonly description?: string;
        /** The new tags of the record.Omit this parameter if you don't want to update the tags. */
        readonly tags?: readonly string[];
    };
    /** This method is to activate or close a session. See Sessions for details. Source:https://emotiv.gitbook.io/cortex-api/session/updatesession.md */
    readonly updateSession: {
        /** The token returned by authorize. */
        readonly cortexToken: string;
        /** A session id returned by createSession. */
        readonly session: string;
        /** Must be "active" or "close". */
        readonly status: "active" | "close";
    };
    /** This method is to update an existing subject. This method was added in Cortex 2.1 Source:https://emotiv.gitbook.io/cortex-api/subjects/updatesubject.md */
    readonly updateSubject: {
        /** A token returned by authorize. */
        readonly cortexToken: string;
        /** The name of the subject. */
        readonly subjectName: string;
        /** The date of birth of the subject. The format must be "YYYY-MM-DD", e.g. "1980-12-25". */
        readonly dateOfBirth?: string;
        /** Must be "M", "F" or "U". These letters stands for male, female and unknown respectively. */
        readonly sex?: "M" | "F" | "U";
        /** The Alpha-2 ISO code of the country the subject lives in. */
        readonly countryCode?: string;
        /** The state the subject lives in. */
        readonly state?: string;
        /** The city the subject lives in. */
        readonly city?: string;
        /** A list of demographic attribute objects. See Subject object. */
        readonly attributes?: readonly CortexDemographicAttribute[];
    };
}
export interface CortexResults {
    /** Native authorize output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/authentication/authorize.md. */
    readonly authorize: CortexAuthorization;
    /** Native configMapping output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/headset/configmapping.md. */
    readonly configMapping: {
        readonly "message"?: string;
        readonly "value"?: {
            readonly "label"?: {
                readonly [nativeField: string]: CortexJson | undefined;
            };
            readonly "mappings"?: {
                readonly "CMS"?: string;
                readonly "DRL"?: string;
                readonly "RD"?: string;
                readonly "RE"?: string;
                readonly "RF"?: string;
                readonly "RG"?: string;
                readonly [nativeField: string]: CortexJson | undefined;
            };
            readonly "name"?: string;
            readonly "uuid"?: string;
            readonly "config"?: readonly ({
                readonly "label"?: {
                    readonly [nativeField: string]: CortexJson | undefined;
                };
                readonly "mappings"?: {
                    readonly "CMS"?: string;
                    readonly "DRL"?: string;
                    readonly "LA"?: string;
                    readonly "LB"?: string;
                    readonly "RF"?: string;
                    readonly "RG"?: string;
                    readonly [nativeField: string]: CortexJson | undefined;
                };
                readonly "name"?: string;
                readonly "uuid"?: string;
                readonly [nativeField: string]: CortexJson | undefined;
            })[];
            readonly "updated"?: string;
            readonly "version"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        };
        readonly "uuid"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native configOptOut output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/configoptout.md. */
    readonly configOptOut: {
        readonly "currOptOut"?: boolean;
        readonly "forceOptOut"?: boolean;
        readonly "message"?: string;
        readonly "optOutAvail"?: boolean;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native controlDevice output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/headset/controldevice.md. */
    readonly controlDevice: {
        readonly "command"?: string;
        readonly "message"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native createRecord output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/createrecord.md. */
    readonly createRecord: CortexObject & {
        readonly record?: CortexRecord;
        readonly sessionId?: string;
    };
    /** Native createSession output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/session/createsession.md. */
    readonly createSession: CortexSession;
    /** Native createSubject output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/subjects/createsubject.md. */
    readonly createSubject: CortexSubject;
    /** Native deleteRecord output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/deleterecord.md. */
    readonly deleteRecord: {
        readonly "success"?: readonly ({
            readonly "recordId"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        })[];
        readonly "failure"?: readonly ({
            readonly "recordId"?: string;
            readonly "code"?: number;
            readonly "message"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        })[];
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native deleteSubjects output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/subjects/deletesubjects.md. */
    readonly deleteSubjects: {
        readonly "failure"?: readonly ({
            readonly "code"?: number;
            readonly "message"?: string;
            readonly "subjectName"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        })[];
        readonly "success"?: readonly ({
            readonly "subjectName"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        })[];
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native exportRecord output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/exportrecord.md. */
    readonly exportRecord: {
        readonly "failure"?: readonly (CortexJson)[];
        readonly "success"?: readonly ({
            readonly "recordId"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        })[];
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native facialExpressionSignatureType output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/facialexpressionsignaturetype.md. */
    readonly facialExpressionSignatureType: {
        readonly "currentSig"?: string;
        readonly "availableSig"?: readonly (string)[];
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native facialExpressionThreshold output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/facialexpressionthreshold.md. */
    readonly facialExpressionThreshold: number | string;
    /** Native generateNewToken output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/authentication/generatenewtoken.md. */
    readonly generateNewToken: CortexAuthorization;
    /** Native getCortexInfo output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/connecting-to-the-cortex-api/getcortexinfo.md. */
    readonly getCortexInfo: CortexInfo;
    /** Native getCurrentProfile output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/bci/getcurrentprofile.md. */
    readonly getCurrentProfile: {
        readonly "name"?: string;
        readonly "loadedByThisApp"?: boolean;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native getDemographicAttributes output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/subjects/getdemographicattributes.md. */
    readonly getDemographicAttributes: readonly ({
        readonly "name"?: string;
        readonly "value"?: readonly (string)[];
        readonly [nativeField: string]: CortexJson | undefined;
    })[];
    /** Native getDetectionInfo output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/bci/getdetectioninfo.md. */
    readonly getDetectionInfo: {
        readonly "actions"?: readonly (string)[];
        readonly "controls"?: readonly (string)[];
        readonly "events"?: readonly (string)[];
        readonly "signature"?: readonly (string)[];
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native getLicenseInfo output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/authentication/getlicenseinfo.md. */
    readonly getLicenseInfo: {
        readonly "isOnline"?: boolean;
        readonly "license"?: {
            readonly "applications"?: readonly (string)[];
            readonly "billingFrom"?: string;
            readonly "billingTo"?: string;
            readonly "deviceInfo"?: {
                readonly "deviceLimit"?: number;
                readonly "devicesPerSeat"?: number;
                readonly "sessionLimit"?: {
                    readonly "day"?: null;
                    readonly "month"?: null;
                    readonly "year"?: null;
                    readonly [nativeField: string]: CortexJson | undefined;
                };
                readonly [nativeField: string]: CortexJson | undefined;
            };
            readonly "expired"?: boolean;
            readonly "extenderLimit"?: number;
            readonly "hardLimitTime"?: string;
            readonly "isCommercial"?: boolean;
            readonly "licenseId"?: string;
            readonly "licenseName"?: string;
            readonly "localQuota"?: number;
            readonly "maxDebit"?: null;
            readonly "scopes"?: readonly (string)[];
            readonly "seatCount"?: number;
            readonly "sessionCount"?: number;
            readonly "softLimitTime"?: string;
            readonly "totalDebit"?: number;
            readonly "totalRegisteredDevices"?: number;
            readonly "validFrom"?: string;
            readonly "validTo"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        };
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native getRecordInfos output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/getrecordinfos.md. */
    readonly getRecordInfos: readonly CortexRecord[];
    /** Native getTrainedSignatureActions output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/gettrainedsignatureactions.md. */
    readonly getTrainedSignatureActions: {
        readonly "totalTimesTraining"?: number;
        readonly "trainedActions"?: readonly ({
            readonly "action"?: string;
            readonly "times"?: number;
            readonly [nativeField: string]: CortexJson | undefined;
        })[];
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native getTrainingTime output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/gettrainingtime.md. */
    readonly getTrainingTime: {
        readonly "time"?: number;
        readonly "detection"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native getUserInformation output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/authentication/getuserinformation.md. */
    readonly getUserInformation: CortexUserInformation;
    /** Native getUserLogin output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/authentication/getuserlogin.md. */
    readonly getUserLogin: readonly CortexUserLogin[];
    /** Native hasAccessRight output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/authentication/hasaccessright.md. */
    readonly hasAccessRight: CortexAccess;
    /** Native injectMarker output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/markers/injectmarker.md. */
    readonly injectMarker: CortexObject & {
        readonly marker?: CortexRecordMarker;
        readonly sessionId?: string;
        readonly recordId?: string;
    };
    /** Native loadGuestProfile output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/bci/loadguestprofile.md. */
    readonly loadGuestProfile: {
        readonly "action"?: string;
        readonly "name"?: string;
        readonly "message"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native mentalCommandActionSensitivity output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandactionsensitivity.md. */
    readonly mentalCommandActionSensitivity: readonly (number)[] | string;
    /** Native mentalCommandActiveAction output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandactiveaction.md. */
    readonly mentalCommandActiveAction: readonly (string)[] | {
        readonly "actions"?: readonly (string)[];
        readonly "message"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native mentalCommandBrainMap output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandbrainmap.md. */
    readonly mentalCommandBrainMap: readonly ({
        readonly "action"?: string;
        readonly "coordinates"?: readonly (number)[];
        readonly [nativeField: string]: CortexJson | undefined;
    })[];
    /** Native mentalCommandGetSkillRating output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandgetskillrating.md. */
    readonly mentalCommandGetSkillRating: number;
    /** Native mentalCommandTrainingThreshold output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/advanced-bci/mentalcommandtrainingthreshold.md. */
    readonly mentalCommandTrainingThreshold: {
        readonly "currentThreshold"?: number;
        readonly "lastTrainingScore"?: number;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native queryHeadsets output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/headset/queryheadsets.md. */
    readonly queryHeadsets: readonly CortexHeadset[];
    /** Native queryProfile output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/bci/queryprofile.md. */
    readonly queryProfile: readonly CortexProfile[];
    /** Native queryRecords output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/queryrecords.md. */
    readonly queryRecords: CortexRecordQueryResult;
    /** Native querySessions output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/session/querysessions.md. */
    readonly querySessions: readonly CortexSession[];
    /** Native querySubjects output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/subjects/querysubjects.md. */
    readonly querySubjects: CortexSubjectQueryResult;
    /** Native requestAccess output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/authentication/requestaccess.md. */
    readonly requestAccess: CortexAccess;
    /** Native requestToDownloadRecordData output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/requesttodownloadrecorddata.md. */
    readonly requestToDownloadRecordData: {
        readonly "failure"?: readonly ({
            readonly "code"?: number;
            readonly "message"?: string;
            readonly "recordId"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        })[];
        readonly "success"?: readonly ({
            readonly "recordId"?: string;
            readonly [nativeField: string]: CortexJson | undefined;
        })[];
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native setupProfile output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/bci/setupprofile.md. */
    readonly setupProfile: {
        readonly "action"?: string;
        readonly "message"?: string;
        readonly "name"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native stopRecord output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/stoprecord.md. */
    readonly stopRecord: CortexObject & {
        readonly record?: CortexRecord;
        readonly sessionId?: string;
    };
    /** Native subscribe output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/data-subscription/subscribe.md. */
    readonly subscribe: CortexSubscribeResult;
    /** Native syncWithHeadsetClock output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/headset/syncwithheadsetclock.md. */
    readonly syncWithHeadsetClock: {
        readonly "adjustment"?: number;
        readonly "headset"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native training output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/bci/training.md. */
    readonly training: {
        readonly "action"?: string;
        readonly "message"?: string;
        readonly "status"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native unsubscribe output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/data-subscription/unsubscribe.md. */
    readonly unsubscribe: CortexUnsubscribeResult;
    /** Native updateHeadset output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/headset/updateheadset.md. */
    readonly updateHeadset: {
        readonly "headsetId"?: string;
        readonly "message"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native updateHeadsetCustomInfo output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/headset/updateheadsetcustominfo.md. */
    readonly updateHeadsetCustomInfo: {
        readonly "customName"?: string;
        readonly "headbandPosition"?: string;
        readonly "headsetId"?: string;
        readonly "message"?: string;
        readonly [nativeField: string]: CortexJson | undefined;
    };
    /** Native updateMarker output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/markers/updatemarker.md. */
    readonly updateMarker: CortexObject & {
        readonly marker?: CortexRecordMarker;
        readonly sessionId?: string;
        readonly recordId?: string;
    };
    /** Native updateRecord output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/records/updaterecord.md. */
    readonly updateRecord: CortexRecord;
    /** Native updateSession output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/session/updatesession.md. */
    readonly updateSession: CortexSession;
    /** Native updateSubject output. Preserve unknown extensions/version differences; seehttps://emotiv.gitbook.io/cortex-api/subjects/updatesubject.md. */
    readonly updateSubject: CortexSubject;
}
export type CortexMethod = keyof CortexParams;
