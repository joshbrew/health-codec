import { join } from "node:path";
import { lstatSync, realpathSync, mkdtempSync } from "node:fs";
import {
  open,
  link,
  unlink,
  rmdir,
  realpath,
  lstat,
  readdir,
} from "node:fs/promises";
import { createHash } from "node:crypto";
/** Explicit local setup only. Native SDK writes into a unique host-owned directory, never the public target. */
export function createRecordingFile(o, ErrorType) {
  let root, stagingDirectory;
  try {
    root = realpathSync(o.directory);
    if (!lstatSync(root).isDirectory()) throw new Error();
    const target = join(root, o.fileName);
    try {
      lstatSync(target);
      throw new ErrorType("ownership");
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    stagingDirectory = mkdtempSync(join(root, ".health-codec-recording-"));
  } catch (e) {
    throw e instanceof ErrorType ? e : new ErrorType("input");
  }
  const path = join(stagingDirectory, o.fileName),
    target = join(root, o.fileName);
  return {
    path,
    async finish(clean) {
      const unpublished = (reason) =>
        Object.freeze({
          status: "unpublished",
          stagingPath: path,
          stagingDirectory,
          reason,
        });
      if (!clean) return unpublished("unclean-close");
      let file;
      try {
        if (
          (await realpath(o.directory)) !== root ||
          (await realpath(stagingDirectory)) !== stagingDirectory
        )
          return unpublished("ownership");
        const entries = await readdir(stagingDirectory);
        if (entries.length !== 1 || entries[0] !== o.fileName)
          return unpublished("format");
        const admitted = await lstat(path);
        if (!admitted.isFile()) return unpublished("ownership");
        file = await open(path, "r");
        const info = await file.stat();
        if (admitted.ino !== info.ino || admitted.dev !== info.dev)
          return unpublished("ownership");
        if (!info.isFile() || info.size < 1 || info.size > o.maxBytes)
          return unpublished("capacity");
        const magic = Buffer.alloc(16);
        await file.read(magic, 0, 16, 0);
        if (
          !(o.container === "ros1-bag"
            ? magic.subarray(0, 13).equals(Buffer.from("#ROSBAG V2.0\n"))
            : magic.equals(Buffer.from("SQLite format 3\0")))
        )
          return unpublished("format");
        const digest = createHash("sha256"),
          chunk = Buffer.alloc(65536);
        let position = 0;
        while (position < info.size) {
          const { bytesRead } = await file.read(
            chunk,
            0,
            Math.min(chunk.length, info.size - position),
            position,
          );
          if (!bytesRead) return unpublished("format");
          digest.update(chunk.subarray(0, bytesRead));
          position += bytesRead;
        }
        const after = await file.stat();
        if (after.size !== info.size || after.mtimeMs !== info.mtimeMs)
          return unpublished("ownership");
        const named = await lstat(path);
        if (!named.isFile() || named.ino !== info.ino || named.dev !== info.dev)
          return unpublished("ownership");
        await file.close();
        file = undefined;
        // Atomic no-replace publication. Unsupported filesystems reject explicitly.
        await link(path, target);
        let stagingRemoved = true;
        try {
          await unlink(path);
          await rmdir(stagingDirectory);
        } catch {
          stagingRemoved = false;
        }
        return Object.freeze({
          status: "published",
          path: target,
          container: o.container,
          bytes: info.size,
          sha256: digest.digest("hex"),
          stagingRemoved,
        });
      } catch (e) {
        return unpublished(e.code === "EEXIST" ? "ownership" : "backend");
      } finally {
        await file?.close();
      }
    },
  };
}
