/** The six subsampling modes exposed by the audited Core pyuvc/pyndsi TurboJPEG bindings. */
export type PupilCoreYuvSubsampling = "444" | "422" | "420" | "gray" | "440" | "411";
export interface PupilCoreYuvProfile {
    /** Explicit source assertion:contiguous Y,Cb,Cr planes,each row aligned to4 bytes. Not packed YUYV/NV12. */
    readonly layout: "turbojpeg-planar";
    /** Must come from the selected source configuration/JPEG header,not guessed from native format:'yuv' or byte length. */
    readonly subsampling: PupilCoreYuvSubsampling;
    /** Omit to inspect planes only. Explicit display policy,not camera color calibration or a native metadata claim. */
    readonly rgba?: Readonly<{
        matrix: "jpeg-bt601";
        range: "full";
        chromaReconstruction: "nearest";
    }>;
}
export interface PupilCoreYuvPlane<Channel extends "y" | "cb" | "cr" = "y" | "cb" | "cr"> {
    readonly channel: Channel;
    /** Relative to the one unchanged native YUV attachment. */ readonly offset: number;
    readonly stride: number;
    /** Visible plane dimensions. Chroma uses ceil(image/subsampling). */ readonly width: number;
    readonly height: number;
    /** TurboJPEG's padded sample dimensions before4-byte row alignment. */ readonly codedWidth: number;
    readonly codedHeight: number;
    /** Owned native subview,including all source row/edge padding. Padding is never interpreted as visible pixels. */
    readonly bytes: Uint8Array;
}
export interface PupilCorePlanarYuv {
    readonly profile: PupilCoreYuvProfile;
    readonly planes: readonly [PupilCoreYuvPlane<"y">] | readonly [
        PupilCoreYuvPlane<"y">,
        PupilCoreYuvPlane<"cb">,
        PupilCoreYuvPlane<"cr">
    ];
}
/** Internal strict serializable profile snapshot;source inference is intentionally outside this codec. */
export declare function coreYuvProfile(input: PupilCoreYuvProfile): PupilCoreYuvProfile;
/** Internal layout reader after native message/dimension/byte validation. No pixel copies or plane repacking. */
export declare function coreReadYuv(bytes: Uint8Array, width: number, height: number, profile: PupilCoreYuvProfile): PupilCorePlanarYuv;
/** Explicit full-range JPEG/BT.601 display conversion with nearest chroma and fixed16-bit coefficients.
 * Does not match TurboJPEG fancy interpolation pixel-for-pixel or infer physical camera colorimetry.
 */
export declare function coreYuvToRgba(image: PupilCorePlanarYuv, width: number, height: number, maxOutputBytes: number): Uint8Array;
