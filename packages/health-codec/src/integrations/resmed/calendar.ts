import { HealthImportError } from "../../files/binary.js";
import type { EdfHeader } from "../../files/edf.js";
import type { ResmedCardItem, ResmedCardInspection } from "./card.js";
/** Internal Gregorian ordinal,0001-01-01=0; never an epoch or timezone conversion. */
export function resmedCivilDay(date: string): number {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw new HealthImportError("format");
  const y = Number(date.slice(0, 4)),
    m = Number(date.slice(5, 7)),
    d = Number(date.slice(8, 10));
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0),
    days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (y < 1 || m < 1 || m > 12 || d < 1 || d > days[m - 1])
    throw new HealthImportError("format");
  let ordinal =
    (y - 1) * 365 +
    Math.floor((y - 1) / 4) -
    Math.floor((y - 1) / 100) +
    Math.floor((y - 1) / 400) +
    d -
    1;
  for (let i = 0; i < m - 1; i++) ordinal += days[i];
  return ordinal;
}
export function resmedCivilSeconds(date: string, time: string): number {
  const day = resmedCivilDay(date);
  if (typeof time !== "string" || !/^\d{2}:\d{2}:\d{2}$/.test(time))
    throw new HealthImportError("format");
  const h = Number(time.slice(0, 2)),
    m = Number(time.slice(3, 5)),
    s = Number(time.slice(6, 8));
  if (h > 23 || m > 59 || s > 59) throw new HealthImportError("format");
  return day * 86400 + h * 3600 + m * 60 + s;
}
export function resmedPrintedDate(date: string) {
  return date.slice(8, 10) + "." + date.slice(5, 7) + "." + date.slice(2, 4);
}
/** Compare declarations only;filename's full year never repairs a disagreeing header. */
export function resmedHeaderCalendarComparison(
  item: ResmedCardItem,
  header: EdfHeader,
): ResmedCardInspection["filenameHeaderCalendar"] {
  if (
    !item.filenameStart ||
    !/^\d{2}\.\d{2}\.\d{2}$/.test(header.startDate) ||
    !/^\d{2}\.\d{2}\.\d{2}$/.test(header.startTime)
  )
    return "unresolved";
  return header.startDate === resmedPrintedDate(item.filenameStart.date) &&
    header.startTime === item.filenameStart.time.replaceAll(":", ".")
    ? "same-printed-fields"
    : "different-printed-fields";
}
