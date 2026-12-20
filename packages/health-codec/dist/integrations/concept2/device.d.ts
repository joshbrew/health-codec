import type { createConcept2DataClient, Concept2ResultQuery } from './cloud/concept2.js';
/** Concept2 result/stroke history; stroke t/d/p keep their documented tenth-unit scale and interval resets. */
export declare function concept2Device(client: ReturnType<typeof createConcept2DataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: import("../../cloud/types.js").CloudTypedClient<Readonly<{
        user(): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        results(input?: Concept2ResultQuery): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        result(resultId: string | number, include?: readonly import("./cloud/concept2.js").Concept2Include[]): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        strokes(resultId: string | number): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
    }>, {
        user: import("./cloud/expected-concept2.js").Concept2WireResponses['user'];
        results: import("./cloud/expected-concept2.js").Concept2WireResponses['results'];
        result: import("./cloud/expected-concept2.js").Concept2WireResponses['result'];
        strokes: import("./cloud/expected-concept2.js").Concept2WireResponses['strokes'];
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: import("../../cloud/types.js").CloudTypedClient<Readonly<{
            user(): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            results(input?: Concept2ResultQuery): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            result(resultId: string | number, include?: readonly import("./cloud/concept2.js").Concept2Include[]): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            strokes(resultId: string | number): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
        }>, {
            user: import("./cloud/expected-concept2.js").Concept2WireResponses['user'];
            results: import("./cloud/expected-concept2.js").Concept2WireResponses['results'];
            result: import("./cloud/expected-concept2.js").Concept2WireResponses['result'];
            strokes: import("./cloud/expected-concept2.js").Concept2WireResponses['strokes'];
        }>;
    };
    getActivity: (query?: Concept2ResultQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-concept2.js").Concept2Wireresults & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-concept2.js").Concept2Wireresults & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-concept2.js").Concept2Wireuser & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-concept2.js").Concept2Wireuser & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
}>;
