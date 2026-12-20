import { snapshotTmsiApexStructure as snapshot } from "health-codec/local/tmsi/apex";
import { nativeObject, nativeInteger } from "../native-requests.mjs";
/** One canonical read-only diagnostics surface for acquisition and idle management. */
export function apexDiagnostics(c, o, E, selectInterface = false) {
  return {
    getStatus: () =>
      c.request("getStatus", (v) => {
        const r = nativeObject(
          v,
          [
            "info",
            "nativeReads",
            "deliveredChunks",
            "emptyReads",
            "allocatedValues",
            "hostQueueChunks",
            "receivedTimeNs",
          ],
          E,
        );
        r.info = snapshot(r.info, "TMSiDevInfoReport");
        if (r.info.SerialNumber !== o.expectedSerial) throw new E("ownership");
        for (const k of [
          "nativeReads",
          "deliveredChunks",
          "emptyReads",
          "allocatedValues",
          "hostQueueChunks",
        ])
          nativeInteger(r[k], 0, Number.MAX_SAFE_INTEGER, E);
        if (typeof r.receivedTimeNs !== "bigint" || r.receivedTimeNs < 0n)
          throw new E("format");
        return r;
      }),
    getPowerStatus: () =>
      c.request("getPowerStatus", (v) => snapshot(v, "TMSiDevPowerStatus")),
    getInterfaceStatus: (...selection) => {
      if (
        selection.length > 1 ||
        (selection.length && !selectInterface) ||
        (selection.length && ![1, 6].includes(selection[0]))
      )
        throw new E("input");
      return c.request(
        "getInterfaceStatus",
        (v) => snapshot(v, "TMSiInterfaceStatus"),
        selection.length ? { interface: selection[0] } : {},
      );
    },
    getClock: () => c.request("getClock", (v) => snapshot(v, "TMSiTime")),
    getCardStatus: () =>
      c.request("getCardStatus", (v) => snapshot(v, "TMSiDevCardStatus")),
  };
}
