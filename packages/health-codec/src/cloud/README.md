# Shared cloud machinery and compatibility entries

Provider implementations and expected wire models live in [their own integration folders](../integrations/README.md), such as `../integrations/oura/cloud` or `../integrations/polar/cloud`.

This folder owns the [polling and account engine](engine.ts), [shared request helpers](helpers.ts), [Node store client](node.mjs) and [SQLite worker](store-worker.mjs). A provider subpath uses the shared helpers directly. Import `health-codec/cloud` when composing the engine and `health-codec/cloud/node` when selecting the Node store. The engine, providers and store use the same `CloudError` class.

Provider-named entries forward to their integration source. Add vendor logic in the integration folder. See [repository layout](../../docs/reference/INTEGRATIONS.md).
