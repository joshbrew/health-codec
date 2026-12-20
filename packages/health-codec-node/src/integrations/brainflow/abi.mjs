const error = (message, code = "BRAINFLOW_VERSION") =>
  Object.assign(new Error(message), { code });
function version(value) {
  const match =
    typeof value === "string" &&
    /^([0-9]+)\.([0-9]+)\.([0-9]+)(?:[-+][A-Za-z0-9.-]+)?$/.exec(value);
  if (!match) throw error("Unrecognized BrainFlow SDK version");
  const parts = match.slice(1).map(Number);
  if (parts.some((n) => !Number.isSafeInteger(n) || n > 65535))
    throw error("Invalid BrainFlow SDK version");
  return parts;
}
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
export function brainFlowVersionAtLeast(actual, required) {
  return compare(version(actual), version(required)) >= 0;
}
/** Query the stable version entry first. BrainFlow5.22 added max_len to get_board_descr;
 * calling the legacy signature on5.22+ is an ABI error,not a recoverable JSON error.
 * Only header-audited5.19..5.23 families are admitted;another minor ABI break must be reviewed first. */
export function bindBrainFlowMetadata(lib, { minimumLibraryVersion } = {}) {
  const readVersion = lib.func(
      "int get_version_board_controller(void *version,void *length,int max)",
    ),
    buffer = Buffer.alloc(256),
    length = new Int32Array(1),
    status = readVersion(buffer, length, buffer.length);
  if (status !== 0)
    throw error("BrainFlow native version query failed", "BRAINFLOW_" + status);
  if (
    !Number.isInteger(length[0]) ||
    length[0] < 1 ||
    length[0] >= buffer.length
  )
    throw error("Invalid BrainFlow SDK version length");
  const libraryVersion = buffer.toString("utf8", 0, length[0]),
    actual = version(libraryVersion);
  if (actual[0] !== 5 || actual[1] < 19 || actual[1] > 23)
    throw error("Unaudited BrainFlow SDK ABI version");
  if (
    minimumLibraryVersion !== undefined &&
    compare(actual, version(minimumLibraryVersion)) < 0
  )
    throw error(
      "Loaded BrainFlow SDK is older than this device profile requires",
    );
  const bounded = actual[1] >= 22,
    raw = lib.func(
      bounded
        ? "int get_board_descr(int boardId,int preset,void *json,void *length,int maxLength)"
        : "int get_board_descr(int boardId,int preset,void *json,void *length)",
    );
  const sessionRate = bounded
    ? lib.func(
        "int get_board_sampling_rate(int preset,void *rate,int boardId,const char *params)",
      )
    : undefined;
  return Object.freeze({
    libraryVersion,
    descriptionAbi: bounded ? "bounded-5.22" : "legacy-5.x",
    describe(board, preset, json, len) {
      len[0] = 0;
      return bounded
        ? raw(board, preset, json, len, json.length)
        : raw(board, preset, json, len);
    },
    sessionRate,
  });
}
