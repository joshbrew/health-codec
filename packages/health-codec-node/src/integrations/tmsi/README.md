# TMSi native registration

`device.mjs` pins the selected UID/source and full publisher XML on the existing isolated liblsl inlet. It does not start the vendor SDK/publisher or load a backend on import. Core profile and common getter contracts live in `health-codec/src/integrations/tmsi`; see `health-codec/TMSI.md` and `integration.json` for source and protocol pointers.

APEX raw C acquisition is now implemented alongside SAGA. See [TMSI-APEX.md](../../../../health-codec/docs/eeg/TMSI-APEX.md) for full raw/typed API,USB/Bluetooth selection and acceptance limits.
