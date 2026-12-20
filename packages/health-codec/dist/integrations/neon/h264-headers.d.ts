/** Header subset needed for progressive AVC picture boundaries,not a full SPS/VUI/HRD validator. */
export interface NeonH264SequenceHeader {
    readonly id: number;
    readonly profileIdc: 66 | 77 | 88 | 100;
    readonly constraints: number;
    readonly levelIdc: number;
    /** RFC6381 string derived from the actual SPS prefix,not SDP or a support claim. */
    readonly codec: string;
    readonly frameNumBits: number;
    readonly picOrderCntType: 0 | 1 | 2;
    readonly picOrderCntLsbBits: number | undefined;
    readonly deltaPicOrderAlwaysZero: boolean;
    readonly codedWidth: number;
    readonly codedHeight: number;
    /** Luma crop rectangle from SPS;does not apply VUI sample-aspect-ratio/display transforms. */
    readonly crop: Readonly<{
        left: number;
        top: number;
        width: number;
        height: number;
    }>;
    readonly macroblocks: number;
    readonly frameMbsOnly: true;
    readonly chromaFormatIdc: 1;
    readonly bitDepth: 8;
}
/** PPS prefix through redundant_pic_cnt_present_flag;remaining extension syntax stays native. */
export interface NeonH264PictureHeader {
    readonly id: number;
    readonly sequenceId: number;
    readonly bottomFieldPicOrderInFramePresent: boolean;
    readonly entropyCodingMode: boolean;
    readonly redundantPicCntPresent: false;
}
/** Slice prefix through picture-order fields. Entropy-coded macroblocks and reference marking are untouched. */
export interface NeonH264SliceHeader {
    readonly firstMacroblock: number;
    readonly sliceType: number;
    readonly pictureId: number;
    readonly frameNum: number;
    readonly reference: boolean;
    readonly idr: boolean;
    readonly idrPictureId: number | undefined;
    readonly picOrderCntType: 0 | 1 | 2;
    readonly picOrderCntLsb: number | undefined;
    readonly deltaPicOrderBottom: number;
    readonly deltaPicOrder0: number;
    readonly deltaPicOrder1: number;
}
/** Read only the bounded SPS prefix needed by this assembler. Supports progressive8-bit4:2:0 Baseline/Main/Extended/High.
 * Field/MBAFF,other profiles/chroma/bit-depths and extensions reject explicitly. Native VUI/HRD remain unparsed.
 */
export declare function readNeonH264SequenceHeader(bytes: Uint8Array): NeonH264SequenceHeader;
/** Read a bounded PPS prefix. FMO/slice groups and redundant coded pictures are unsupported. */
export declare function readNeonH264PictureHeader(bytes: Uint8Array): NeonH264PictureHeader;
/** The initial three Exp-Golomb fields identify the required PPS before the context-dependent prefix is read. */
export declare function readNeonH264SlicePictureId(bytes: Uint8Array): number;
/** Read a progressive primary slice prefix against its explicit active PPS/SPS. This does not validate entropy data. */
export declare function readNeonH264SliceHeader(bytes: Uint8Array, picture: NeonH264PictureHeader, sequence: NeonH264SequenceHeader): NeonH264SliceHeader;
/** ITU H2647.4.1.2.4 comparison for this progressive/no-redundant subset. first_mb_in_slice alone is not a picture boundary. */
export declare function neonH264StartsNewPicture(a: NeonH264SliceHeader, b: NeonH264SliceHeader): boolean;
