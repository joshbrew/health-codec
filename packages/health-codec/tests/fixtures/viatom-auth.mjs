import { fileFixture } from "./viatom-files.mjs";
export function authFixture({
  branch = "2D010002",
  authReply,
  autoStatus,
  resetStatus,
  configuration,
  firmware,
  clear = true,
  quietMs = 100,
  ...other
} = {}) {
  const f = fileFixture("oxy2", {
    ...other,
    respond: ({ command, body }) => {
      if (command === 225) {
        const b = body.slice();
        b.set(new TextEncoder().encode(branch), 9);
        if (firmware) b.set([...firmware].reverse(), 1);
        return b;
      }
      if (command === 255)
        return authReply === undefined
          ? { noReply: true }
          : { payload: authReply };
      if (command === 0 && configuration !== undefined) return configuration;
      if (command === 16)
        return { payload: new Uint8Array(), status: autoStatus };
      if (command === 244 && resetStatus !== undefined)
        return { payload: new Uint8Array(), status: resetStatus };
    },
  });
  return {
    ...f,
    options: {
      ...f.options,
      fileAccess: {
        mode: "t8520-no-reply",
        expectedBranch: branch,
        transport: {
          deviceId: "selected",
          attMtu: 517,
          notificationMode: "notification",
        },
        autoRtSwitch: 0,
        quietMs,
        clearFileReadState: clear,
        unixSeconds: 1700000000,
      },
    },
  };
}
