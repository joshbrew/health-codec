import { ViatomError } from "../types.js";
import {
  validCheckmeCalendar,
  type ViatomCheckmeCalendar,
} from "./calendar.js";
const two = (n: number) => (n < 10 ? `0${n}` : String(n));
/** Shared SDK civil filename:un-padded decimal year + MMDDhhmmss;no epoch,time zone,extension,user prefix or ownership inference. */
export function viatomCivilRecordingName(
  calendar: Omit<ViatomCheckmeCalendar, "valid">,
): string {
  if (!validCheckmeCalendar(calendar)) throw new ViatomError("input");
  return `${calendar.year}${two(calendar.month)}${two(calendar.day)}${two(calendar.hour)}${two(calendar.minute)}${two(calendar.second)}`;
}
