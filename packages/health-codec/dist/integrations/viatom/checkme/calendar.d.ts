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
/** Internal shared civil validation:integer Gregorian fields only,no Date/Intl/timezone allocation per record. */
export declare function validCheckmeCalendar(value: Omit<ViatomCheckmeCalendar, "valid">): boolean;
/** Internal shared Gregorian validation of classic Checkme record dates. Callers validate row bounds first. */
export declare function checkmeCalendar(b: Uint8Array): ViatomCheckmeCalendar;
