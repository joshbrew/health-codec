import {
  EyeLinkError,
  eyeLinkConfiguration,
  eyeLinkControlObject,
  snapshotEyeLinkControl,
} from "health-codec/local/eyelink";
export function eyeLinkControlClient({ pipe, ready, options: o, failed }) {
  const permission = {
    configure: "configuration",
    message: "messages",
    calibrate: "calibration",
    driftCorrect: "calibration",
    openDataFile: "files",
    closeDataFile: "files",
    transferDataFile: "files",
  };
  const invoke = async (method, args) => {
    const grant = permission[method];
    if (grant && !o.controls.includes(grant))
      throw new EyeLinkError("ownership");
    let value = null;
    if (method === "configure") {
      if (args.length !== 1) throw new EyeLinkError("input");
      value = { commands: eyeLinkConfiguration(args[0]) };
    } else if (method === "message") {
      if (
        args.length !== 1 ||
        typeof args[0] !== "string" ||
        !/^[\x20-\x7e]{1,255}$/.test(args[0])
      )
        throw new EyeLinkError("input");
      value = args[0];
    } else if (method === "driftCorrect") {
      if (args.length !== 1) throw new EyeLinkError("input");
      value = eyeLinkControlObject(args[0], ["x", "y"]);
      if (
        ![value.x, value.y].every(
          (n) => Number.isSafeInteger(n) && Math.abs(n) <= 32767,
        )
      )
        throw new EyeLinkError("input");
    } else if (args.length) throw new EyeLinkError("input");
    if (method === "calibrate" && !o.graphicsModulePath)
      throw new EyeLinkError("unsupported");
    if (
      ["openDataFile", "closeDataFile", "transferDataFile"].includes(method) &&
      !o.edf
    )
      throw new EyeLinkError("unsupported");
    await ready;
    let response, rejected;
    try {
      response = await pipe.request("control", { method, value });
      if (
        response?.rejected &&
        Object.keys(response).length === 1 &&
        ["input", "ownership", "unsupported"].includes(response.rejected)
      ) {
        rejected = response.rejected;
        throw new EyeLinkError(rejected);
      }
      const r = snapshotEyeLinkControl(method, response);
      if (
        method === "configure" &&
        (r.commands.length !== value.commands.length ||
          r.commands.some(
            (c, i) => c.command !== value.commands[i] || c.result !== 0,
          ))
      )
        throw new EyeLinkError("format");
      if (
        method === "transferDataFile" &&
        (r.remoteName !== o.edf.remoteName || r.bytes > o.edf.maxBytes)
      )
        throw new EyeLinkError("format");
      return r;
    } catch (e) {
      if (e.code === "busy" || (rejected && rejected === e.code)) throw e;
      return failed(e);
    }
  };
  return Object.freeze(
    Object.fromEntries(
      [
        "status",
        "configure",
        "message",
        "startRecording",
        "stopRecording",
        "calibrate",
        "driftCorrect",
        "openDataFile",
        "closeDataFile",
        "transferDataFile",
      ].map((method) => [method, (...args) => invoke(method, args)]),
    ),
  );
}
