import {
  SdcError,
  type SdcDecoded,
  type SdcObservation,
  type SdcVersionGroup,
} from "./types.js";
/** Report-order observations,not an MDIB cache or proof of lossless acquisition. Version jumps can be legal when subscriptions are selective. */
export class SdcVersionTracker {
  #current: SdcVersionGroup | null = null;
  #baselineRequired = true;
  get current() {
    return this.#current;
  }
  get baselineRequired() {
    return this.#baselineRequired;
  }
  reset() {
    this.#current = null;
    this.#baselineRequired = true;
  }
  observe(decoded: SdcDecoded): SdcObservation {
    const previous = this.#current,
      v = decoded.version;
    if (!v) throw new SdcError("schema");
    let status: SdcObservation["status"];
    if (decoded.name === "GetMdibResponse") {
      this.#current = v;
      this.#baselineRequired = false;
      status = "baseline";
    } else if (this.#baselineRequired || !previous) {
      status = "needs-snapshot";
    } else if (
      v.sequenceId !== previous.sequenceId ||
      v.instanceId !== previous.instanceId
    ) {
      this.#baselineRequired = true;
      status = "needs-snapshot";
    } else if (v.mdibVersion < previous.mdibVersion) {
      status = "stale";
    } else {
      status =
        v.mdibVersion === previous.mdibVersion ? "same-version" : "forward";
      this.#current = v;
    }
    return Object.freeze({
      status,
      previous,
      current: v,
      baselineRequired: this.#baselineRequired,
    });
  }
}
