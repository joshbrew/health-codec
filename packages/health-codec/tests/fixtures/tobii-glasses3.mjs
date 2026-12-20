/** Original synthetic G3API peer. No vendor SDK/code,recordings or observed device identifiers. */
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "glasses3-test",
  deviceId: "selected-unit",
  transport: "websocket",
};
export const serial = "G3-SYNTHETIC-ONLY",
  firmware = "2.2.4";
export const gaze = {
  gaze2d: [0.25, 0.75],
  gaze3d: [1, 2, 3],
  eyeleft: {
    gazeorigin: [0, 1, 2],
    gazedirection: [0, 0, 1],
    pupildiameter: 3.5,
  },
  eyeright: null,
  extension: { native: true },
};
export const imu = {
  accelerometer: [1, 2, 3],
  gyroscope: [4, 5, 6],
  magnetometer: [7, 8, 9],
};
export function createPeer(send, options = {}) {
  const requests = [],
    subs = new Map();
  let next = 0;
  const reply = (id, body) => send(JSON.stringify({ id, body })),
    error = (id, message = "unsupported") =>
      send(JSON.stringify({ id, error: 404, message }));
  const emit = (path, body) => {
    for (const [id, p] of subs)
      if (p === path) send(JSON.stringify({ signal: id, body }));
  };
  const signal = (path) =>
    path === "/rudimentary:gaze"
      ? [12.5, options.gaze ?? gaze]
      : path === "/rudimentary:imu"
        ? [12.499, options.imu ?? imu]
        : path === "/rudimentary:event"
          ? [12.5, { tag: "trial-🙂", object: { value: 7 } }]
          : path === "/rudimentary:sync-port"
            ? [12.5, { direction: "in", value: 1 }]
            : [12.5, "JPEG"];
  return {
    requests,
    subs,
    emit,
    receive(text) {
      const r = JSON.parse(text);
      requests.push(r);
      if (options.handle?.(r, { reply, error, emit }) === true) return;
      if (r.method === "GET") {
        const value = {
          "/system.recording-unit-serial": options.serial ?? serial,
          "/system.version": firmware,
          "/settings.gaze-frequency": 50,
          "/system/battery.level": 0.75,
          "/rudimentary.gaze-sample": {
            type: "gaze",
            timestamp: 12.5,
            data: gaze,
          },
          "/rudimentary.imu-sample": {
            type: "imu",
            timestamp: 12.499,
            data: imu,
          },
        }[r.path];
        if (value !== undefined) reply(r.id, value);
        else error(r.id);
        return;
      }
      if (r.path.includes(":")) {
        if (r.body === null) {
          const id = ++next;
          subs.set(id, r.path);
          reply(r.id, id);
          if (options.earlySignals) emit(r.path, signal(r.path));
        } else {
          const found = subs.delete(r.body);
          reply(r.id, found);
        }
        return;
      }
      if (r.path === "/rudimentary!keepalive") {
        reply(r.id, options.keepalive !== false);
        if (options.autoSignals !== false)
          for (const path of new Set(subs.values())) emit(path, signal(path));
        return;
      }
      if (r.path === "/rudimentary!send-event") {
        reply(r.id, true);
        emit("/rudimentary:event", [
          12.5,
          { tag: r.body[0], object: r.body[1] },
        ]);
        return;
      }
      if (r.method === "POST") {
        reply(r.id, true);
        return;
      }
      error(r.id);
    },
  };
}
export class FakeGlasses3Socket extends EventTarget {
  readyState = 0;
  bufferedAmount = 0;
  protocol = "g3api";
  closes = 0;
  constructor(url, protocol, options = {}) {
    super();
    this.url = url;
    this.options = options;
    this.peer = createPeer((text) => this.receive(text), options);
    if (!options.noOpen) queueMicrotask(() => this.open(protocol));
  }
  open(protocol = "g3api") {
    this.readyState = 1;
    this.protocol = protocol;
    this.dispatchEvent(new Event("open"));
  }
  receive(text) {
    this.dispatchEvent(new MessageEvent("message", { data: text }));
  }
  send(text) {
    if (this.readyState !== 1) throw Error("Closed socket");
    this.peer.receive(text);
  }
  close() {
    this.closes++;
    if (this.options.noClose) return;
    this.readyState = 3;
    this.dispatchEvent(new Event("close"));
  }
}
export function connectionOptions(options = {}) {
  let socket;
  return {
    options: {
      url: "ws://selected.test/websocket",
      timeoutMs: 100,
      closeTimeoutMs: 20,
      socketFactory: (url, protocol) =>
        (socket = new FakeGlasses3Socket(url, protocol, options)),
      ...options.client,
    },
    get socket() {
      return socket;
    },
  };
}
