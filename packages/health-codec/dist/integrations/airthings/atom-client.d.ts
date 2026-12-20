import type { AirthingsAtomModel, AirthingsAtomOptions, AirthingsAtomConnection } from './atom-types.js';
export declare function airthingsAtomOptions<M extends AirthingsAtomModel>(input: AirthingsAtomOptions<M>): AirthingsAtomOptions<M>;
/** Dedicated Atom session;no Wave layouts/cloud/SDK imports. Service must be observed by the host. */
export declare function connectAirthingsAtom<const M extends AirthingsAtomModel>(input: AirthingsAtomOptions<M>): Promise<AirthingsAtomConnection<M>>;
