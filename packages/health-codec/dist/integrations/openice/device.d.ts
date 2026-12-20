import { healthGetters } from "../../api/index.js";
import type { HealthOperationContext, HealthMetric, HealthPayload } from "../../api/types.js";
import type { OpenIceConnection, OpenIceMetricReaders, OpenIceReadRequest, OpenIceBatch } from "./types.js";
type Topic<R, K extends keyof R> = R[K] extends {
    readonly topic: infer T;
} ? T extends import("./model.js").OpenIceTopic ? T : never : never;
type Payload<R, K extends keyof R> = HealthPayload<OpenIceBatch<Topic<R, K>>, OpenIceBatch<Topic<R, K>>>;
export type OpenIceDefinition<Input, R extends OpenIceMetricReaders, C extends OpenIceConnection<R> = OpenIceConnection<R>> = {
    readonly id: "openice";
    readonly transport: "native";
    readonly api: {
        readonly connection: () => C | undefined;
    };
    setup(input: Input, context: HealthOperationContext): Promise<{
        status: "ready";
        session: C;
    }>;
    disconnect(context: HealthOperationContext<C>): Promise<void>;
    readonly streams: {
        readonly [K in keyof R & HealthMetric]: (request: OpenIceReadRequest | undefined, context: HealthOperationContext<C>) => AsyncIterable<Payload<R, K>>;
    };
} & {
    readonly [K in keyof R & HealthMetric as (typeof healthGetters)[K]]: (request: OpenIceReadRequest | undefined, context: HealthOperationContext<C>) => Promise<Payload<R, K>>;
};
/** Declare the familiar getters you support. Each uses a separate selected reader with its own native topic/output hints. */
export declare function openIceDevice<Input, const R extends OpenIceMetricReaders, C extends OpenIceConnection<R> = OpenIceConnection<R>>(options: {
    readonly readers: R;
    readonly connect: (input: Input, readers: R, signal: AbortSignal) => Promise<C>;
}): OpenIceDefinition<Input, R, C>;
export {};
