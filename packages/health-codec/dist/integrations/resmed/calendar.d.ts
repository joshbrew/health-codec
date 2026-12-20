import type { EdfHeader } from "../../files/edf.js";
import type { ResmedCardItem, ResmedCardInspection } from "./card.js";
/** Internal Gregorian ordinal,0001-01-01=0; never an epoch or timezone conversion. */
export declare function resmedCivilDay(date: string): number;
export declare function resmedCivilSeconds(date: string, time: string): number;
export declare function resmedPrintedDate(date: string): string;
/** Compare declarations only;filename's full year never repairs a disagreeing header. */
export declare function resmedHeaderCalendarComparison(item: ResmedCardItem, header: EdfHeader): ResmedCardInspection["filenameHeaderCalendar"];
