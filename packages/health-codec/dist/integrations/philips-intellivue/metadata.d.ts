import { type IntellivueMetadataAttributeValue } from "./types.js";
import { Cursor } from "./binary.js";
/** Additional native layouts pinned to guide453564588011. Unknown enum/flag values remain numeric. */
export declare const intellivueMetadataDefinitions: Readonly<{
    readonly 2306: {
        readonly name: "NOM_ATTR_AL_MON_P_AL_LIST";
        readonly layout: "alarms";
    };
    readonly 2308: {
        readonly name: "NOM_ATTR_AL_MON_T_AL_LIST";
        readonly layout: "alarms";
    };
    readonly 2316: {
        readonly name: "NOM_ATTR_ALTITUDE";
        readonly layout: "i16";
    };
    readonly 2317: {
        readonly name: "NOM_ATTR_AREA_APPL";
        readonly layout: "u16";
    };
    readonly 2321: {
        readonly name: "NOM_ATTR_COLOR";
        readonly layout: "u16";
    };
    readonly 2326: {
        readonly name: "NOM_ATTR_DEV_AL_COND";
        readonly layout: "device-alert";
    };
    readonly 2327: {
        readonly name: "NOM_ATTR_DISP_RES";
        readonly layout: "resolution";
    };
    readonly 2330: {
        readonly name: "NOM_ATTR_GRID_VIS_I16";
        readonly layout: "grid";
    };
    readonly 2333: {
        readonly name: "NOM_ATTR_ID_ASSOC_NO";
        readonly layout: "u16";
    };
    readonly 2334: {
        readonly name: "NOM_ATTR_ID_BED_LABEL";
        readonly layout: "text";
    };
    readonly 2337: {
        readonly name: "NOM_ATTR_ID_HANDLE";
        readonly layout: "u16";
    };
    readonly 2340: {
        readonly name: "NOM_ATTR_ID_LABEL";
        readonly layout: "u32";
    };
    readonly 2343: {
        readonly name: "NOM_ATTR_ID_LABEL_STRING";
        readonly layout: "text";
    };
    readonly 2344: {
        readonly name: "NOM_ATTR_ID_MODEL";
        readonly layout: "model";
    };
    readonly 2349: {
        readonly name: "NOM_ATTR_ID_PROD_SPECN";
        readonly layout: "production";
    };
    readonly 2357: {
        readonly name: "NOM_ATTR_LINE_FREQ";
        readonly layout: "u16";
    };
    readonly 2359: {
        readonly name: "NOM_ATTR_LOCALIZN";
        readonly layout: "localization";
    };
    readonly 2364: {
        readonly name: "NOM_ATTR_METRIC_INFO_LABEL";
        readonly layout: "u32";
    };
    readonly 2365: {
        readonly name: "NOM_ATTR_METRIC_INFO_LABEL_STR";
        readonly layout: "text";
    };
    readonly 2367: {
        readonly name: "NOM_ATTR_METRIC_SPECN";
        readonly layout: "metric";
    };
    readonly 2368: {
        readonly name: "NOM_ATTR_METRIC_STAT";
        readonly layout: "u16";
    };
    readonly 2373: {
        readonly name: "NOM_ATTR_MODE_MSMT";
        readonly layout: "u16";
    };
    readonly 2374: {
        readonly name: "NOM_ATTR_MODE_OP";
        readonly layout: "u16";
    };
    readonly 2376: {
        readonly name: "NOM_ATTR_NOM_VERS";
        readonly layout: "u32";
    };
    readonly 2390: {
        readonly name: "NOM_ATTR_PT_BSA";
        readonly layout: "measure";
    };
    readonly 2391: {
        readonly name: "NOM_ATTR_PT_DEMOG_ST";
        readonly layout: "u16";
    };
    readonly 2394: {
        readonly name: "NOM_ATTR_PT_LIFETIME_ID";
        readonly layout: "text";
    };
    readonly 2396: {
        readonly name: "NOM_ATTR_PT_NAME_FAMILY";
        readonly layout: "text";
    };
    readonly 2397: {
        readonly name: "NOM_ATTR_PT_NAME_GIVEN";
        readonly layout: "text";
    };
    readonly 2401: {
        readonly name: "NOM_ATTR_PT_SEX";
        readonly layout: "u16";
    };
    readonly 2402: {
        readonly name: "NOM_ATTR_PT_TYPE";
        readonly layout: "u16";
    };
    readonly 2404: {
        readonly name: "NOM_ATTR_SA_CALIB_I16";
        readonly layout: "calibration";
    };
    readonly 2410: {
        readonly name: "NOM_ATTR_SA_RANGE_PHYS_I16";
        readonly layout: "range";
    };
    readonly 2436: {
        readonly name: "NOM_ATTR_SYS_ID";
        readonly layout: "bytes";
    };
    readonly 2437: {
        readonly name: "NOM_ATTR_SYS_SPECN";
        readonly layout: "system-spec";
    };
    readonly 2462: {
        readonly name: "NOM_ATTR_VAL_ENUM_OBS";
        readonly layout: "enum";
    };
    readonly 2471: {
        readonly name: "NOM_ATTR_VMS_MDS_STAT";
        readonly layout: "u16";
    };
    readonly 2520: {
        readonly name: "NOM_ATTR_PT_AGE";
        readonly layout: "measure";
    };
    readonly 2524: {
        readonly name: "NOM_ATTR_PT_HEIGHT";
        readonly layout: "measure";
    };
    readonly 2527: {
        readonly name: "NOM_ATTR_PT_WEIGHT";
        readonly layout: "measure";
    };
    readonly 2582: {
        readonly name: "NOM_ATTR_SA_FIXED_VAL_SPECN";
        readonly layout: "fixed";
    };
    readonly 2590: {
        readonly name: "NOM_ATTR_PT_PACED_MODE";
        readonly layout: "u16";
    };
    readonly 61696: {
        readonly name: "NOM_ATTR_NET_ADDR_INFO";
        readonly layout: "network";
    };
    readonly 61697: {
        readonly name: "NOM_ATTR_PCOL_SUPPORT";
        readonly layout: "protocol";
    };
    readonly 61737: {
        readonly name: "NOM_ATTR_PT_NOTES1";
        readonly layout: "text";
    };
    readonly 61738: {
        readonly name: "NOM_ATTR_PT_NOTES2";
        readonly layout: "text";
    };
    readonly 61758: {
        readonly name: "NOM_ATTR_TIME_PD_POLL";
        readonly layout: "u32";
    };
    readonly 61932: {
        readonly name: "NOM_ATTR_PT_BSA_FORMULA";
        readonly layout: "u16";
    };
    readonly 61946: {
        readonly name: "NOM_ATTR_MDS_GEN_INFO";
        readonly layout: "general";
    };
    readonly 61992: {
        readonly name: "NOM_ATTR_POLL_OBJ_PRIO_NUM";
        readonly layout: "u16";
    };
    readonly 62009: {
        readonly name: "NOM_ATTR_POLL_NU_PRIO_LIST";
        readonly layout: "text-ids";
    };
    readonly 62010: {
        readonly name: "NOM_ATTR_POLL_RTSA_PRIO_LIST";
        readonly layout: "text-ids";
    };
    readonly 62100: {
        readonly name: "NOM_ATTR_METRIC_MODALITY";
        readonly layout: "u16";
    };
}>;
export declare function metadataAttribute(id: number, c: Cursor): IntellivueMetadataAttributeValue | undefined;
