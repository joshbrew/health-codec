import type { AndroidVibratorManagerPlay, AndroidVibratorTarget } from "./manager-types.js";
export declare function managerTarget(v: unknown, openedIds?: readonly number[]): AndroidVibratorTarget;
export declare function managerPlay(input: unknown, sdk: number, openedIds: readonly number[] | undefined, sdkFull?: number): AndroidVibratorManagerPlay;
