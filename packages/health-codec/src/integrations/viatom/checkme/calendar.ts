/** Native seven-byte civil date;never an inferred UTC timestamp. */
export interface ViatomCheckmeCalendar {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly valid: boolean;
}
const monthDays = [31,28,31,30,31,30,31,31,30,31,30,31] as const;
/** Internal shared civil validation:integer Gregorian fields only,no Date/Intl/timezone allocation per record. */
export function validCheckmeCalendar(value:Omit<ViatomCheckmeCalendar,"valid">):boolean{
  if(!value||!Number.isInteger(value.year)||value.year<1||value.year>9999||
    !Number.isInteger(value.month)||value.month<1||value.month>12||
    !Number.isInteger(value.day)||value.day<1||
    !Number.isInteger(value.hour)||value.hour<0||value.hour>23||
    !Number.isInteger(value.minute)||value.minute<0||value.minute>59||
    !Number.isInteger(value.second)||value.second<0||value.second>59)return false;
  const leap=value.year%4===0&&(value.year%100!==0||value.year%400===0);
  return value.day<=(value.month===2&&leap?29:monthDays[value.month-1]);
}
/** Internal shared Gregorian validation of classic Checkme record dates. Callers validate row bounds first. */
export function checkmeCalendar(b: Uint8Array): ViatomCheckmeCalendar {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength),
    year = d.getUint16(0, true),
    month = b[2],
    day = b[3],
    hour = b[4],
    minute = b[5],
    second = b[6];
  const value = {
    year,
    month,
    day,
    hour,
    minute,
    second,
    valid:false,
  };
  value.valid=validCheckmeCalendar(value);
  return value;
}
