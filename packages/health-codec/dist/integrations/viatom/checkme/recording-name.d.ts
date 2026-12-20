import { type ViatomCheckmeCalendar } from "./calendar.js";
/** Shared SDK civil filename:un-padded decimal year + MMDDhhmmss;no epoch,time zone,extension,user prefix or ownership inference. */
export declare function viatomCivilRecordingName(calendar: Omit<ViatomCheckmeCalendar, "valid">): string;
