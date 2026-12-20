# Viatom Node cipher provider

Public import: `health-codec-node/viatom`. Core device, Bluetooth/HID framing, key-reply negotiation, native/common data and lifecycle remain in [the canonical Viatom folder](../../../../health-codec/src/integrations/viatom/README.md).

`cipher.mjs` owns the optional lazy Node built-in AES-128-ECB/PKCS7 provider and its JavaScript key copy. No runtime package, native HID/serial driver, browser crypto or implicit download is added. See [the key-reply guide](../../../../health-codec/docs/home-health/viatom/VIATOM-CIPHER.md) for exact limits, provider ownership, cleanup uncertainty, unedited responses and firmware acceptance gates.
