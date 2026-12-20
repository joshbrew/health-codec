import { type IsmrmrdXmlOptions, type IsmrmrdExperimentXml, type IsmrmrdImageMeta, type IsmrmrdMetaAttributeTypes } from "./xml-types.js";
export declare const ismrmrdXmlNamespace = "http://www.ismrm.org/ISMRMRD";
/** Parse the complete pinned experiment header profile. Unknown elements reject by default; opt-in preservation never substitutes for required fields. No DTD, entities, schema retrieval, I/O or calibration. */
export declare function parseIsmrmrdExperimentXml(input: string | Uint8Array, options?: IsmrmrdXmlOptions): Promise<IsmrmrdExperimentXml>;
/** Select the zero-based encoding_space_ref explicitly from the matching experiment. This checks index bounds, not scan identity; the host must associate the correct header/measurement. */
export declare function ismrmrdExperimentEncoding(header: IsmrmrdExperimentXml, encodingSpaceRef: number): import("./xml-header-types.js").IsmrmrdXmlEncodingType;
/** Parse native no-namespace image MetaContainer XML. Duplicate names/value order and custom names remain intact; no numeric coercion until explicitly requested. */
export declare function parseIsmrmrdImageMeta(input: string | Uint8Array, options?: IsmrmrdXmlOptions): Promise<IsmrmrdImageMeta>;
/** Aggregate an exact native name, including all duplicate entries, without mutating or overwriting them. */
export declare function ismrmrdMetaValues(meta: IsmrmrdImageMeta, name: string): readonly string[];
/** Explicit standard-attribute projection; absent returns undefined. Invalid lexical values/cardinality throw a value error. Raw data stays unchanged. ROI_* supports the same explicit projection as ROI. */
export declare function ismrmrdMetaAttribute<K extends keyof IsmrmrdMetaAttributeTypes>(meta: IsmrmrdImageMeta, name: K): IsmrmrdMetaAttributeTypes[K] | undefined;
export declare function ismrmrdMetaAttribute(meta: IsmrmrdImageMeta, name: `ROI_${string}`): readonly number[] | undefined;
