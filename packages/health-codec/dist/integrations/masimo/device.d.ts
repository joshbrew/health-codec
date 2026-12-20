import { type MasimoOptions, type MasimoConnection, type MasimoBatch } from './types.js';
/** Common oxygen/heart-rate getters consume the next monitor record; full native values/status/calendar accompany raw.
 * For correlated families read once through .api.connection().read(). ASCII1 contains no raw optical samples.
 * Host-pinned source/port cannot be retargeted by setup; expected SN is an optional additional comparison.
 */
export declare function masimoAscii1Device(input: Omit<MasimoOptions, 'source' | 'openPort' | 'signal'> & Partial<Pick<MasimoOptions, 'source' | 'openPort'>>): import("../../api/pull.js").PullDeviceDefinition<Partial<Pick<MasimoOptions, "openPort" | "source">>, MasimoConnection, MasimoBatch, {
    heartRate: {
        read: (connection: MasimoConnection) => Promise<MasimoBatch>;
        select: (batch: MasimoBatch) => import("./types.js").MasimoValue<"beats/min">;
    };
    oxygenSaturation: {
        read: (connection: MasimoConnection) => Promise<MasimoBatch>;
        select: (batch: MasimoBatch) => import("./types.js").MasimoValue<"%">;
    };
}>;
