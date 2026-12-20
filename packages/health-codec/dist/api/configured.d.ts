/** Inert activation of a host-configured client; owns neither credentials nor a polling job. */
export declare const configured: <Client extends object>(id: string, client: Client) => {
    id: string;
    transport: 'cloud';
    api: Client;
    setup: () => {
        readonly status: 'ready';
        readonly session: Client;
    };
};
export declare const reading: <Raw>(result: Promise<Raw>) => Promise<import("./types.js").HealthPayload<Awaited<Raw>, Awaited<Raw>, import("./types.js").HealthStandardProjection>>;
