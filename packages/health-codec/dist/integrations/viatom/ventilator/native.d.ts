import { ViatomError } from "../types.js";
import { type ViatomVentilatorOptions, type ViatomVentilatorModel, type ViatomVentilatorConnection, type ViatomVentilatorReading } from "./types.js";
export declare const viatomVentilatorGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Native source response retained on the explicit query error;generic failures use the existing sanitized envelope. */
export declare class ViatomVentilatorQueryError extends ViatomError {
    readonly response: ViatomVentilatorReading;
    constructor(response: ViatomVentilatorReading);
}
export declare function snapshotVentilator<M extends ViatomVentilatorModel>(input: ViatomVentilatorOptions<M>): ViatomVentilatorOptions<M>;
/** Selected plaintext read-only metadata/settings/telemetry plus passive complete events/raw waves. */
export declare function createViatomVentilator<const M extends ViatomVentilatorModel>(input: ViatomVentilatorOptions<M>): ViatomVentilatorConnection<M>;
