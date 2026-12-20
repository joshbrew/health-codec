# Optional SDC backend

The canonical public import is `health-codec-node/sdc`. [The integration manifest](../../../../health-codec/src/integrations/sdc/integration.json) points to the core schema/codec and this process backend. [SDC.md](../../../../health-codec/docs/clinical/SDC.md) covers setup,native methods,typed getters,read-only subscriptions,TLS,limits and validation boundaries.

An absolute interpreter containing sdc11073==3.0.0 is required only on connection. SDK networking/parsing runs in an owned process;no runtime installer or dynamic SDK path is supplied through remote requests. All backends retain one canonical `.api` handle.
