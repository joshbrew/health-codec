import { join } from "node:path";
/** Test-only interpreter selection. Production connectPlux always requires an explicit absolute path. */
export const pythonPath =
  process.env.HEALTH_CODEC_PLUX_TEST_PYTHON ??
  (process.platform === "win32"
    ? join(
        process.env.LOCALAPPDATA ?? "",
        "Programs",
        "Python",
        "Python311",
        "python.exe",
      )
    : "/usr/bin/python3");
