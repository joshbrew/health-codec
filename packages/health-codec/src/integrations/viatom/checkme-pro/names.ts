import { viatomCivilRecordingName } from "../checkme/recording-name.js";
import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
/** Selected SDK1.3.9 civil recording filename:decimal year (not padded),then MMDDhhmmss.
 * Requires integer Gregorian year1..9999 and valid civil fields;no timezone/epoch,extension,user prefix or filesystem access.
 * Parsed ECG/daily-check/sleep rows expose the same name or null for an invalid calendar.
 * A valid name does not prove file existence,unique recording identity or person ownership.
 */
export function viatomCheckmeProRecordingName(
  calendar: Omit<ViatomCheckmeCalendar, "valid"> & { readonly valid?: boolean },
): string {
  return viatomCivilRecordingName(calendar);
}
