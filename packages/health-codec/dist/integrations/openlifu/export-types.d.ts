import type { LosslessJsonValue } from "../../files/json.js";
/** Python-export JSON values;unsafe lexical integers retain bigint and explicit NaN/Infinity tokens retain numbers.
 * No invented defaults,timezone conversion,unit conversion or planner execution. Unknown object fields survive. */
export type OpenLifuJsonValue = LosslessJsonValue;
export type OpenLifuJsonObject = {
    readonly [key: string]: OpenLifuJsonValue;
};
type Native<T> = Readonly<T> & OpenLifuJsonObject;
export type OpenLifuInteger = number | bigint;
export type OpenLifuVec3 = readonly [number, number, number];
export type OpenLifuMatrix4 = readonly [
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number],
    readonly [number, number, number, number]
];
/** Native ndarray JSON nesting;rank/shape are not inferred or reshaped. */
export type OpenLifuNumericArray = readonly (number | bigint | OpenLifuNumericArray)[];
export type OpenLifuTransform = Native<{
    matrix?: OpenLifuMatrix4;
    units?: string;
}>;
export type OpenLifuPoint = Native<{
    id?: string;
    name?: string;
    color?: OpenLifuJsonValue;
    radius?: number;
    position?: OpenLifuVec3;
    dims?: readonly [string, string, string];
    units?: string;
}>;
/** Serialized pulse:frequency Hz,amplitude AU,duration seconds. Values are not range/clinical approvals. */
export type OpenLifuPulse = Native<{
    frequency?: number;
    amplitude?: number;
    duration?: number;
}>;
/** Native seconds and integer counts;no reciprocal frequency or pulse-train default inference. */
export type OpenLifuSequence = Native<{
    pulse_interval?: number;
    pulse_count?: OpenLifuInteger;
    pulse_train_interval?: number;
    pulse_train_count?: OpenLifuInteger;
}>;
export type OpenLifuParameterConstraint = Native<{
    operator?: string;
    warning_value?: number | bigint | readonly [number | bigint, number | bigint] | null;
    error_value?: number | bigint | readonly [number | bigint, number | bigint] | null;
}>;
export type OpenLifuTargetConstraint = Native<{
    dim?: string;
    name?: string;
    units?: string;
    min?: number;
    max?: number;
}>;
/** Extensible native method record. Class-specific algorithms/parameters remain JSON,never dynamically imported. */
export type OpenLifuMethod = Native<{
    class?: string;
    units?: string;
    target_pressure?: number;
}>;
export type OpenLifuSimSetup = Native<{
    spacing?: number;
    units?: string;
    x_extent?: readonly [number, number];
    y_extent?: readonly [number, number];
    z_extent?: readonly [number, number];
    dt?: number;
    t_end?: number;
    c0?: number;
    cfl?: number;
    options?: Readonly<Record<string, string>>;
}>;
export type OpenLifuAnalysisOptions = Native<{
    standoff_sound_speed?: number;
    standoff_density?: number;
    ref_sound_speed?: number;
    ref_density?: number;
    mainlobe_aspect_ratio?: OpenLifuVec3;
    mainlobe_radius?: number;
    beamwidth_radius?: number;
    sidelobe_radius?: number;
    sidelobe_zmin?: number;
    distance_units?: string;
    param_constraints?: Readonly<Record<string, OpenLifuParameterConstraint>>;
}>;
export type OpenLifuVirtualFitOptions = Native<{
    units?: string;
    transducer_steering_center_distance?: number;
    steering_limits?: readonly [
        readonly [number, number],
        readonly [number, number],
        readonly [number, number]
    ];
    pitch_range?: readonly [number, number];
    pitch_step?: number;
    yaw_range?: readonly [number, number];
    yaw_step?: number;
    planefit_dyaw_extent?: number;
    planefit_dyaw_step?: number;
    planefit_dpitch_extent?: number;
    planefit_dpitch_step?: number;
    top_n_candidates?: OpenLifuInteger;
}>;
export type OpenLifuTrackingResult = Native<{
    photoscan_id?: string;
    transducer_to_volume_transform?: OpenLifuTransform;
    photoscan_to_volume_transform?: OpenLifuTransform;
    transducer_to_volume_tracking_approved?: boolean;
    photoscan_to_volume_tracking_approved?: boolean;
}>;
/** Run metadata and notes,including native success_flag false/null. Not a verified treatment result. */
export type OpenLifuRun = Native<{
    id?: string | null;
    name?: string | null;
    success_flag?: boolean | null;
    note?: string | null;
    session_id?: string | null;
    solution_id?: string | null;
}>;
/** Canonical Session.to_dict arrays and ISO text. Missing values remain absent;native dates remain unparsed strings. */
export type OpenLifuSession = Native<{
    id?: string | null;
    subject_id?: string | null;
    name?: string | null;
    date_created?: string;
    date_modified?: string;
    protocol_id?: string | null;
    volume_id?: string | null;
    transducer_id?: string | null;
    array_transform?: OpenLifuTransform;
    targets?: readonly OpenLifuPoint[];
    markers?: readonly OpenLifuPoint[];
    attrs?: OpenLifuJsonObject;
    virtual_fit_results?: Readonly<Record<string, readonly (readonly [boolean, OpenLifuTransform])[]>>;
    transducer_tracking_results?: readonly OpenLifuTrackingResult[];
}>;
export type OpenLifuProtocol = Native<{
    id?: string;
    name?: string;
    description?: string;
    allowed_roles?: readonly string[];
    pulse?: OpenLifuPulse;
    sequence?: OpenLifuSequence;
    focal_pattern?: OpenLifuMethod;
    sim_setup?: OpenLifuSimSetup;
    delay_method?: OpenLifuMethod;
    apod_method?: OpenLifuMethod;
    seg_method?: OpenLifuMethod;
    param_constraints?: Readonly<Record<string, OpenLifuParameterConstraint>>;
    target_constraints?: readonly OpenLifuTargetConstraint[];
    analysis_options?: OpenLifuAnalysisOptions;
    virtual_fit_options?: OpenLifuVirtualFitOptions;
}>;
export type OpenLifuSensitivity = number | readonly (readonly [number, number])[];
export type OpenLifuElement = Native<{
    index?: OpenLifuInteger;
    position?: OpenLifuVec3;
    orientation?: OpenLifuVec3;
    size?: readonly number[];
    sensitivity?: OpenLifuSensitivity;
    pin?: OpenLifuInteger;
    units?: string;
}>;
export type OpenLifuTransducer = Native<{
    id?: string;
    name?: string;
    elements?: readonly OpenLifuElement[];
    frequency?: number;
    units?: string;
    attrs?: OpenLifuJsonObject;
    registration_surface_filename?: string | null;
    transducer_body_filename?: string | null;
    standoff_transform?: OpenLifuMatrix4;
    sensitivity?: OpenLifuSensitivity;
    crosstalk_frac?: number;
    crosstalk_dist?: number;
    module_invert?: readonly boolean[];
}>;
/** Simulation_result is native base64 NetCDF text,not decoded/allocated or interpreted as sensor samples. */
export type OpenLifuSolution = Native<{
    id?: string;
    name?: string;
    protocol_id?: string | null;
    transducer?: OpenLifuTransducer | null;
    date_created?: string;
    description?: string;
    delays?: OpenLifuNumericArray | null;
    apodizations?: OpenLifuNumericArray | null;
    pulse?: OpenLifuPulse;
    voltage?: number;
    sequence?: OpenLifuSequence;
    foci?: readonly OpenLifuPoint[];
    target?: OpenLifuPoint | null;
    simulation_result?: string;
    approved?: boolean;
}>;
export type OpenLifuSubject = Native<{
    id?: string | null;
    name?: string | null;
    attrs?: OpenLifuJsonObject;
}>;
/** Native roles/password hash are imported metadata,not application authorization or login. */
export type OpenLifuUser = Native<{
    id?: string;
    password_hash?: string;
    roles?: readonly string[];
    name?: string;
    description?: string;
}>;
export type OpenLifuVolume = Native<{
    id?: string;
    name?: string;
    data_filename?: string;
}>;
export type OpenLifuPhotoscan = Native<{
    id?: string;
    name?: string;
    model_filename?: string | null;
    texture_filename?: string | null;
    mtl_filename?: string | null;
    photoscan_approved?: boolean;
}>;
export type OpenLifuIndexKey = "protocol_ids" | "user_ids" | "subject_ids" | "transducer_ids" | "session_ids" | "run_ids" | "volume_ids" | "solution_ids" | "photoscan_ids" | "reference_numbers";
export type OpenLifuDatabaseIndex = Native<Partial<Readonly<Record<OpenLifuIndexKey, readonly string[]>>>>;
export interface OpenLifuExportMap {
    run: OpenLifuRun;
    session: OpenLifuSession;
    protocol: OpenLifuProtocol;
    solution: OpenLifuSolution;
    subject: OpenLifuSubject;
    user: OpenLifuUser;
    volume: OpenLifuVolume;
    photoscan: OpenLifuPhotoscan;
    transducer: OpenLifuTransducer;
    index: OpenLifuDatabaseIndex;
}
export type OpenLifuExportKind = keyof OpenLifuExportMap;
export interface OpenLifuExportOptions {
    /** Default4MiB,max64MiB,measured UTF8 bytes before parsing. */ readonly maxBytes?: number;
    /** Default200000,max1000000;counts object keys as well as values. */ readonly maxValues?: number;
    /** Default32,max128. */ readonly maxDepth?: number;
    /** Optional caller-selected metadata filename,used only for native companion naming. No filesystem access. */ readonly fileName?: string;
}
export interface OpenLifuBinaryReference {
    readonly field: string;
    readonly storage: "external" | "embedded-base64" | "conventional-companion";
    /** Original filename/base64 field reference. No fetch,filesystem resolution,decoder or permission inference. */ readonly nativePath?: string;
    /** Present only for conservative relative POSIX paths;not a filesystem/symlink containment guarantee. */ readonly relativePath?: string;
    readonly format: "volume-unparsed" | "mesh-unparsed" | "texture-unparsed" | "material-unparsed" | "netcdf-unparsed";
}
export interface OpenLifuExport<K extends OpenLifuExportKind = OpenLifuExportKind> {
    readonly profile: "openlifu-planning-b3440921";
    readonly kind: K;
    readonly native: OpenLifuExportMap[K];
    /** Exact original text,including whitespace/number spelling. Never rewritten or normalized. */ readonly raw: string;
    readonly references: readonly OpenLifuBinaryReference[];
}
export interface OpenLifuLogLine {
    readonly line: number;
    readonly text: string;
    readonly eol: "" | "\n" | "\r\n" | "\r";
}
export {};
