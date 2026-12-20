import type { CorosReadArguments, CorosReadTool, CorosToolResult, CorosToolPage } from './tools.js';
export * from './tools.js';
export declare const corosIssuers: Readonly<{
    readonly global: 'https://mcp.coros.com';
    readonly cn: 'https://mcpcn.coros.com';
    readonly eu: 'https://mcpeu.coros.com';
    readonly us: 'https://mcpus.coros.com';
}>;
export type CorosRegion = keyof typeof corosIssuers;
export interface CorosRpc {
    request(method: 'tools/list' | 'tools/call', params: Readonly<Record<string, unknown>>, options?: {
        signal?: AbortSignal;
    }): Promise<unknown>;
    close?(): Promise<void>;
    readonly closed?: boolean;
}
type RequestArgs<K extends CorosReadTool> = {} extends CorosReadArguments[K] ? [input?: CorosReadArguments[K], options?: {
    signal?: AbortSignal;
}] : [input: CorosReadArguments[K], options?: {
    signal?: AbortSignal;
}];
export type CorosNativeTools = {
    readonly [K in CorosReadTool]: (...args: RequestArgs<K>) => Promise<CorosToolResult>;
};
/** Independent typed read-only COROS tool tree. An injected SDK MCP client can supply this structural RPC interface; no SDK is a required runtime dependency. */
export declare function createCorosClient(options: {
    readonly rpc: CorosRpc;
    readonly allowFiles?: boolean;
}): Readonly<{
    call: <K extends CorosReadTool>(name: K, ...args: RequestArgs<K>) => Promise<CorosToolResult>;
    tools: Readonly<CorosNativeTools>;
    /** One bounded native page. nextCursor is explicit; no hidden discovery loop, and discovered writes never enter the read allowlist. */
    listTools(input?: {
        cursor?: string;
        signal?: AbortSignal;
    }): Promise<CorosToolPage>;
    readonly closed: boolean;
    close(): Promise<void>;
}>;
export interface CorosHttpOptions {
    readonly region?: CorosRegion;
    readonly accessToken: string | (() => string | Promise<string>);
    readonly fetch?: typeof fetch;
    readonly timeoutMs?: number;
    readonly maxResponseBytes?: number;
    readonly signal?: AbortSignal;
    readonly allowFiles?: boolean;
}
/** Minimal Streamable HTTP request transport for this read-only integration. Supports JSON and bounded SSE POST responses; no background GET, resumption, server sampling/elicitation or automatic retries. */
export declare function createCorosHttpTransport(options: CorosHttpOptions): CorosRpc;
export declare function createCorosHttpClient(options: CorosHttpOptions & {
    readonly allowFiles?: boolean;
}): Readonly<{
    call: <K extends CorosReadTool>(name: K, ...args: RequestArgs<K>) => Promise<CorosToolResult>;
    tools: Readonly<CorosNativeTools>;
    /** One bounded native page. nextCursor is explicit; no hidden discovery loop, and discovered writes never enter the read allowlist. */
    listTools(input?: {
        cursor?: string;
        signal?: AbortSignal;
    }): Promise<CorosToolPage>;
    readonly closed: boolean;
    close(): Promise<void>;
}>;
export interface CorosOAuthToken {
    readonly accessToken: string;
    readonly refreshToken?: string;
    readonly tokenType: 'Bearer';
    readonly expiresInSeconds: number;
    readonly scope: readonly string[];
}
/** Official public-client registration + S256 code/refresh flow. No password flow, browser automation, disk cache or implicit registration. Host owns state, callback and token storage. */
export declare function createCorosOAuth(options: {
    readonly region?: CorosRegion;
    readonly fetch?: typeof fetch;
    readonly timeoutMs?: number;
    readonly maxResponseBytes?: number;
}): Readonly<{
    register(input: {
        clientName: string;
        redirectUri: string;
    }): Promise<{
        clientId: string;
    }>;
    authorizationUrl(input: {
        clientId: string;
        redirectUri: string;
        state: string;
        verifier: string;
    }): Promise<string>;
    exchange(input: {
        clientId: string;
        code: string;
        redirectUri: string;
        verifier: string;
    }): Promise<CorosOAuthToken>;
    refresh(input: {
        clientId: string;
        refreshToken: string;
    }): Promise<CorosOAuthToken>;
}>;
