# Interson optional receive-only TCP source

[Guide](../../../../health-codec/docs/imaging/INTERSON-SOURCE.md) · [route manifest](../../../../health-codec/src/integrations/interson/integration.json).

`health-codec-node/interson` exports `connectIntersonOpenIgtLink` and `intersonOpenIgtLinkDevice`. `client.mjs` owns exact host-pinned IP/port/IMAGE-name/format selection over the canonical OpenIGTLink/TCP owner. Core `intersonRfDevice` owns RF/native DTO snapshots,one-reader/deadline/cleanup lifecycle and common handles. Original protocol tools remain concrete under the source's `.api.connection()`.

This is an already-configured gateway receive path,not a direct USB/.NET SDK driver. Selected full-frame INT16 RF normalizes pixel endian only;original wire/geometry/clocks/metadata remain intact. Unselected/opaque native messages remain events. No backend discovery,SDK/PLUS install,reconnect or control writes occur. Native dependencies remain optional;only Node built-ins and the selected core modules are required.

Selected software scope3/3 is audited;direct SDK acquisition remains gated. Competing low-level reads reject busy without affecting the active owner;abort listeners are scoped to one call. Independent header-v2 TCP fixtures verify full RF/metadata/geometry/clocks. [Final evidence](../../../../health-codec/evidence/audits/interson-final-audit.json).
