export interface SourceIdentity {
    readonly targetUserId: string;
    readonly connectionId: string;
    readonly deviceId: string;
    readonly transport: string;
}
export declare function createSource(source: SourceIdentity): Readonly<SourceIdentity>;
