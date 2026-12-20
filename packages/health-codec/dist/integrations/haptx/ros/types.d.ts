/** The published research ROS2 schema. These types do not describe the proprietary HaptX C++ SDK ABI. */
export type HaptxRosSide = "rh" | "lh";
export type HaptxRosFinger = "th" | "ff" | "mf" | "rf" | "lf";
export type HaptxRosBrakeName = `${HaptxRosSide}_${HaptxRosFinger}`;
export type HaptxRosGroupName = `${HaptxRosSide}_${HaptxRosFinger | "palm_top" | "palm_th" | "palm_lf" | "palm_full"}`;
/** Source float64 sequences can be plain arrays or native Float64Array views. No conversion is performed. */
export type HaptxRosFloat64Sequence = readonly number[] | Float64Array;
export interface HaptxRosTime {
    /** Native ROS time seconds,full signed int32 range;negative times are valid. No UTC clock is inferred. */
    readonly sec: number;
    /** Native nanosecond component,0..999999999. Retained separately from sec. */
    readonly nanosec: number;
}
export interface HaptxRosHeader {
    readonly stamp: HaptxRosTime;
    readonly frame_id: string;
}
export interface HaptxRosVector3 {
    readonly x: number;
    readonly y: number;
    readonly z: number;
}
/** Native float64 quaternion order x,y,z,w. No normalization or axis conversion. */
export interface HaptxRosQuaternion extends HaptxRosVector3 {
    readonly w: number;
}
export interface HaptxRosTransform {
    readonly translation: HaptxRosVector3;
    readonly rotation: HaptxRosQuaternion;
}
/** Transform from header.frame_id to child_frame_id at header.stamp. Each finger retains its own source timestamp/frame. */
export interface HaptxRosTransformStamped {
    readonly header: HaptxRosHeader;
    readonly child_frame_id: string;
    readonly transform: HaptxRosTransform;
}
export interface HaptxRosFingerBrakeState {
    /** Source brake names;README documents rh_/lh_ names. Names do not establish physical ownership. */
    readonly name: readonly string[];
    /** Parallel to name. This is a command/state message,not measured brake force. */
    readonly activated: readonly boolean[];
    /** Present in the .msg declaration although omitted from the README example. */
    readonly header: HaptxRosHeader;
}
export interface HaptxRosTactorState {
    /** Native int32 IDs,not dense array indices. The source does not supply a machine-readable model inventory. */
    readonly tactor_id: readonly number[] | Int32Array;
    /** Parallel to tactor_id. Native float64 values are retained,including non-finite/out-of-range observations.
     * The README describes normalized requested inflation and driver clamping;decoding does not clamp or authorize output.
     */
    readonly inflation: HaptxRosFloat64Sequence;
    readonly header: HaptxRosHeader;
}
export interface HaptxRosTactorGroupState {
    readonly tactor_group: readonly string[];
    /** Parallel to tactor_group. No measured pressure/force unit is established by this schema. */
    readonly inflation: HaptxRosFloat64Sequence;
}
/** All three nested messages exist in ROS. An unused component has empty arrays;omitting a component is not this wire schema.
 * The README gives group requests precedence over conflicting individual tactors. No expansion/application occurs here.
 */
export interface HaptxRosFullHandState {
    readonly brakes: HaptxRosFingerBrakeState;
    readonly tactors: HaptxRosTactorState;
    readonly tactor_groups: HaptxRosTactorGroupState;
}
/** Five stamped finger transforms. joint_angles was removed in pinned commit7b75c2d;no replacement field is synthesized. */
export interface HaptxRosHaptxState {
    readonly th: HaptxRosTransformStamped;
    readonly ff: HaptxRosTransformStamped;
    readonly mf: HaptxRosTransformStamped;
    readonly rf: HaptxRosTransformStamped;
    readonly lf: HaptxRosTransformStamped;
}
/** External BioTac normalized input used by this research package;not evidence of BioTac sensors inside HaptX gloves.
 * The .msg supplies neither finger order nor physical units;side is an unconstrained source string.
 */
export interface HaptxRosBiotacNormalized {
    readonly side: string;
    readonly values: readonly [number, number, number, number, number] | Float64Array;
    readonly header: HaptxRosHeader;
}
/** Native request fields. Units,ranges,service endpoint and activation workflow require the deployed driver's documentation. */
export interface HaptxRosSetProfileRequest {
    readonly length: number;
    readonly breadth: number;
}
/** A textual native response,not a success boolean,acknowledgment or physical confirmation. */
export interface HaptxRosSetProfileResponse {
    readonly message: string;
}
export interface HaptxRosTypes {
    Time: HaptxRosTime;
    Header: HaptxRosHeader;
    Vector3: HaptxRosVector3;
    Quaternion: HaptxRosQuaternion;
    Transform: HaptxRosTransform;
    TransformStamped: HaptxRosTransformStamped;
    BiotacNormalized: HaptxRosBiotacNormalized;
    FingerBrakeState: HaptxRosFingerBrakeState;
    FullHandState: HaptxRosFullHandState;
    HaptxState: HaptxRosHaptxState;
    TactorGroupState: HaptxRosTactorGroupState;
    TactorState: HaptxRosTactorState;
    SetProfileRequest: HaptxRosSetProfileRequest;
    SetProfileResponse: HaptxRosSetProfileResponse;
}
export type HaptxRosRecordName = keyof HaptxRosTypes;
export interface HaptxRosDecodeOptions {
    /** Logical retained payload bound;default1MiB,max16MiB. Does not measure total heap allocation. */
    readonly maxBytes?: number;
    /** Counts known/unknown fields and sequence entries;default65536,max1000000. */
    readonly maxValues?: number;
    /** Default32,max64. */ readonly maxDepth?: number;
    /** Default4096,max65536 entries in any source sequence. Not a hardware tactor-count claim. */
    readonly maxArrayLength?: number;
}
export interface HaptxRosRecord<K extends HaptxRosRecordName> {
    readonly type: K;
    /** Checked typed view of the same owned tree as raw.value,with original names,arrays,clocks and unknown fields retained. */
    readonly data: HaptxRosTypes[K];
    readonly raw: {
        readonly value: unknown;
    };
}
