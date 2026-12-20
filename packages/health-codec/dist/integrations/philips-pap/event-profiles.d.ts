/** Selected actual header families,not properties aliases or model/firmware acceptance. F0V3 duration ambiguity remains separately audited. */
export declare const philipsEventProfiles: Readonly<{
    readonly f0v2: Readonly<{
        headerType: 0;
        family: 0;
        fileVersion: 2;
        familyVersion: 2;
        framing: "fixed";
        durationMultiplier: 1;
    }>;
    readonly f0v4: Readonly<{
        headerType: 0;
        family: 0;
        fileVersion: 2;
        familyVersion: 4;
        framing: "fixed";
        durationMultiplier: 2;
    }>;
    readonly f0v6: Readonly<{
        headerType: 0;
        family: 0;
        fileVersion: 3;
        familyVersion: 6;
        framing: "header-map";
        durationMultiplier: 2;
    }>;
    readonly f5v0: Readonly<{
        headerType: 0;
        family: 5;
        fileVersion: 2;
        familyVersion: 0;
        framing: "fixed";
        pressureGain: 0.1;
        durationMultiplier: 2;
    }>;
    readonly f5v1: Readonly<{
        headerType: 0;
        family: 5;
        fileVersion: 2;
        familyVersion: 1;
        framing: "fixed";
        pressureGain: 0.1;
        durationMultiplier: 2;
    }>;
    readonly f5v2: Readonly<{
        headerType: 0;
        family: 5;
        fileVersion: 2;
        familyVersion: 2;
        framing: "fixed";
        pressureGain: 0.125;
        durationMultiplier: 2;
    }>;
    readonly f5v3: Readonly<{
        headerType: 0;
        family: 5;
        fileVersion: 3;
        familyVersion: 3;
        framing: "header-map";
        pressureGain: 0.125;
        durationMultiplier: 2;
    }>;
    readonly f3v0: Readonly<{
        headerType: 1;
        family: 3;
        fileVersion: 2;
        familyVersion: 0;
        framing: "interval";
        pressureGain: 0.1;
    }>;
    readonly f3v3: Readonly<{
        headerType: 1;
        family: 3;
        fileVersion: 2;
        familyVersion: 3;
        framing: "interval";
        pressureGain: 0.1;
    }>;
    readonly f3v6: Readonly<{
        headerType: 0;
        family: 3;
        fileVersion: 3;
        familyVersion: 6;
        framing: "header-map";
        pressureGain: 0.125;
        durationMultiplier: 2;
    }>;
}>;
