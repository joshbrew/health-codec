import { type MentalabRecordingOptions, type MentalabWireConnection } from "./types.js";
/** One owned finite binary recording cursor. Header/trailer index is checked once;each packet is decoded only on demand. No file path,filesystem or runtime dependency. */
export declare function openMentalabRecording(input: MentalabRecordingOptions): MentalabWireConnection;
