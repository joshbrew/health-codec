import type { HomeAssistantHttpOptions, HomeAssistantHttpResult, HomeAssistantRestClose } from "./rest-types.js";
export declare const httpKeys: string[];
/** Native base path remains fixed. API and auth requests cannot choose a caller-supplied origin or redirect destination. */
export declare function homeAssistantHttpBase(value: string, insecure?: boolean): string;
export declare function createHomeAssistantHttp<F extends typeof fetch>(input: HomeAssistantHttpOptions<F>): Readonly<{
    base: string;
    fetch: F;
    readonly closed: boolean;
    readonly closeResult: HomeAssistantRestClose | undefined;
    request: <T>(path: string, validate: (value: unknown) => unknown, options?: {
        signal?: AbortSignal;
        token?: string | (() => string | Promise<string>);
        form?: URLSearchParams;
        empty?: boolean;
    }) => Promise<HomeAssistantHttpResult<T>>;
    close: () => Promise<HomeAssistantRestClose>;
}>;
