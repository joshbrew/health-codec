/** Functional field declarations independently transcribed from the pinned ROS2 .msg/.srv sources. */
export declare const haptxRosSchema: Readonly<{
    readonly Time: {
        readonly sec: "int32";
        readonly nanosec: "nanosec";
    };
    readonly Header: {
        readonly stamp: "Time";
        readonly frame_id: "string";
    };
    readonly Vector3: {
        readonly x: "float64";
        readonly y: "float64";
        readonly z: "float64";
    };
    readonly Quaternion: {
        readonly x: "float64";
        readonly y: "float64";
        readonly z: "float64";
        readonly w: "float64";
    };
    readonly Transform: {
        readonly translation: "Vector3";
        readonly rotation: "Quaternion";
    };
    readonly TransformStamped: {
        readonly header: "Header";
        readonly child_frame_id: "string";
        readonly transform: "Transform";
    };
    readonly BiotacNormalized: {
        readonly side: "string";
        readonly values: "float64[5]";
        readonly header: "Header";
    };
    readonly FingerBrakeState: {
        readonly name: "string[]";
        readonly activated: "bool[]";
        readonly header: "Header";
    };
    readonly FullHandState: {
        readonly brakes: "FingerBrakeState";
        readonly tactors: "TactorState";
        readonly tactor_groups: "TactorGroupState";
    };
    readonly HaptxState: {
        readonly th: "TransformStamped";
        readonly ff: "TransformStamped";
        readonly mf: "TransformStamped";
        readonly rf: "TransformStamped";
        readonly lf: "TransformStamped";
    };
    readonly TactorGroupState: {
        readonly tactor_group: "string[]";
        readonly inflation: "float64[]";
    };
    readonly TactorState: {
        readonly tactor_id: "int32[]";
        readonly inflation: "float64[]";
        readonly header: "Header";
    };
    readonly SetProfileRequest: {
        readonly length: "float64";
        readonly breadth: "float64";
    };
    readonly SetProfileResponse: {
        readonly message: "string";
    };
}>;
