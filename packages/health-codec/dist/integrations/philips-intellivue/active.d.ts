import type { IntellivueActiveOptions, IntellivueActiveSession } from "./active-types.js";
/** Internal canonical IP comparison,never DNS. */
export declare function intellivuePeerAddress(value: unknown): string;
/** One source-owned read-only association. Maintenance writes run only while a consumer is waiting;no background reader,reconnect or automatic discovery. */
export declare function openIntellivueSession(input: IntellivueActiveOptions): Promise<IntellivueActiveSession>;
