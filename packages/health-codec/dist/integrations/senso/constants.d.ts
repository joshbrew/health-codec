/** Effect labels/IDs observed in the official DK3 cross-platform sample,not a universal firmware table.
 * Names (including None and duration-like labels) do not establish actuator cancellation/completion guarantees.
 */
export declare const sensoDk3Effects: Readonly<{
    readonly VibroNone: 0;
    readonly VibroLongBuzzStrong: 58;
    readonly VibroLongBuzzNormal: 69;
    readonly VibroLongBuzzWeak: 64;
    readonly VibroMediumBuzzStrong: 47;
    readonly VibroMediumBuzzNormal: 50;
    readonly VibroMediumBuzzWeak: 51;
    readonly VibroShortBuzzStrong: 7;
    readonly VibroShortBuzzNormal: 8;
    readonly VibroShortBuzzWeak: 9;
    readonly VibroClickStrong: 17;
    readonly VibroClickNormal: 19;
    readonly VibroClickWeak: 20;
    readonly VibroTickStrong: 4;
    readonly VibroTickNormal: 5;
    readonly VibroTickWeak: 6;
    readonly VibroLongDblClickStrong: 10;
    readonly VibroLongDblClickWeak: 11;
    readonly VibroNormalDblClickStrong: 27;
    readonly VibroNormalDblClickWeak: 30;
    readonly VibroShortDblClickStrong: 34;
    readonly VibroShortDblClickWeak: 36;
    readonly VibroPulsingSlow: 52;
    readonly VibroPulsingNormal: 54;
    readonly VibroPulsingFast: 56;
    readonly VibroTripleClick: 12;
    readonly VibroSlowRampUp: 82;
    readonly VibroSlowRampDn: 70;
    readonly VibroNormalRampUp: 84;
    readonly VibroNormalRampDn: 72;
    readonly VibroFastRampUp: 86;
    readonly VibroFastRampDn: 74;
    readonly Vibro_750_ms_Alert: 15;
    readonly Vibro_1000_ms_Alert: 16;
}>;
export type SensoDk3EffectId = (typeof sensoDk3Effects)[keyof typeof sensoDk3Effects];
