/** Actual native header/layout facts;not a model or properties alias registry. Each factory pins one profile before host I/O. */
export declare const philipsReportProfiles: Readonly<{
    readonly f0v2: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 0;
        familyVersion: 2;
        framing: "fixed";
        kinds: readonly ["summary", "compliance"];
    }>;
    readonly f0v3: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 0;
        familyVersion: 3;
        framing: "fixed";
        kinds: readonly ["summary", "compliance"];
    }>;
    readonly f0v4: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 0;
        familyVersion: 4;
        framing: "fixed";
        kinds: readonly ["summary", "compliance"];
    }>;
    readonly f0v5: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 0;
        familyVersion: 5;
        framing: "fixed";
        kinds: readonly ["compliance"];
    }>;
    readonly f0v6: Readonly<{
        fileVersion: 3;
        headerType: 0;
        family: 0;
        familyVersion: 6;
        framing: "header-map";
        kinds: readonly ["summary", "compliance"];
        minimumSummaryBytes: 51;
        minimumComplianceBytes: 82;
    }>;
    readonly f5v0: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 5;
        familyVersion: 0;
        framing: "fixed";
        kinds: readonly ["summary"];
    }>;
    readonly f5v1: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 5;
        familyVersion: 1;
        framing: "fixed";
        kinds: readonly ["summary"];
    }>;
    readonly f5v2: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 5;
        familyVersion: 2;
        framing: "fixed";
        kinds: readonly ["summary"];
    }>;
    readonly f5v3: Readonly<{
        fileVersion: 3;
        headerType: 0;
        family: 5;
        familyVersion: 3;
        framing: "header-map";
        kinds: readonly ["summary"];
    }>;
    readonly f3v0: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 3;
        familyVersion: 0;
        framing: "fixed";
        kinds: readonly ["summary"];
    }>;
    readonly f3v3: Readonly<{
        fileVersion: 2;
        headerType: 0;
        family: 3;
        familyVersion: 3;
        framing: "fixed";
        kinds: readonly ["summary"];
    }>;
    readonly f3v6: Readonly<{
        fileVersion: 3;
        headerType: 0;
        family: 3;
        familyVersion: 6;
        framing: "header-map";
        kinds: readonly ["summary"];
    }>;
}>;
