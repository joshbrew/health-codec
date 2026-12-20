import { createSource } from "../../core/index.js";
import {
  TrignoError,
  TrignoReplyDecoder,
  TrignoDataDecoder,
  trignoPorts,
  trignoQueryCommand,
  trignoSensorCommand,
  trignoChannelCommand,
} from "./protocol.js";
import type {
  TrignoPort,
  TrignoQuery,
  TrignoSensorQuery,
  TrignoChannelQuery,
} from "./protocol.js";
import type {
  TrignoClientOptions,
  TrignoConnection,
  TrignoBytePort,
  TrignoReply,
  TrignoSensorInfo,
  TrignoChannelInfo,
  TrignoDescriptor,
  TrignoBatch,
  TrignoCloseReport,
  TrignoPortDescriptor,
  TrignoQueryValues,
  TrignoSensorValues,
  TrignoChannelValues,
} from "./types.js";
function fail(code: ConstructorParameters<typeof TrignoError>[0]): never {
  throw new TrignoError(code);
}
const positive = (text: string, integer = false) => {
  if (!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text.trim()))
    fail("protocol");
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0 || (integer && !Number.isSafeInteger(n)))
    fail("protocol");
  return n;
};
const yes = (text: string) => {
  if (!["YES", "NO"].includes(text.trim())) fail("protocol");
  return text.trim() === "YES";
};
/** Independent owned Trigno coordinator. Native transport runs outside the browser when TCP is required. */
export function createTrignoConnection(
  input: TrignoClientOptions,
): TrignoConnection {
  const source = createSource(input.source),
    ports = [...(input.ports ?? ["primary"])],
    slots = [...(input.slots ?? [])],
    maxPending = input.maxPendingBlocks ?? 64,
    timeout = input.timeoutMs ?? 30000,
    connectControl = input.connectControl,
    connectData = input.connectData,
    externalSignal = input.signal,
    legacyRates = { ...input.legacySampleRates };
  const maxMetadata = input.maxMetadataBytes ?? 1048576,
    clockPrefix = "trigno-received:" + globalThis.crypto.randomUUID();
  if (
    !Number.isSafeInteger(maxMetadata) ||
    maxMetadata < 1 ||
    maxMetadata > 8388608
  )
    fail("input");
  let indexing = true,
    metadataBytes = 0;
  if (input.ownership !== "exclusive") fail("ownership");
  if (
    !ports.length ||
    ports.length > 4 ||
    new Set(ports).size !== ports.length ||
    ports.some((port) => !Object.hasOwn(trignoPorts, port)) ||
    new Set(slots).size !== slots.length ||
    slots.length > 16 ||
    slots.some((v) => !Number.isInteger(v) || v < 1 || v > 16) ||
    !Number.isInteger(maxPending) ||
    maxPending < 1 ||
    maxPending > 1024 ||
    !Number.isInteger(timeout) ||
    timeout < 1 ||
    timeout > 120000 ||
    typeof connectControl !== "function" ||
    typeof connectData !== "function"
  )
    fail("input");
  const maxRows = input.maxRows ?? 1024;
  if (!Number.isSafeInteger(maxRows) || maxRows < 1 || maxRows > 65536)
    fail("input");
  for (const port of ports)
    if (port === "legacyPrimary" || port === "legacyAux") {
      const rate = legacyRates[port];
      if (!Number.isFinite(rate) || rate! <= 0 || rate! > 1000000)
        fail("input");
    }
  const replies = new TrignoReplyDecoder(input.maxReplyBytes),
    replyQueue: string[] = [],
    life = new AbortController();
  const owned = new Map<TrignoBytePort, TrignoPort | "control">();
  const streams = new Map<
    TrignoPort,
    {
      socket: TrignoBytePort;
      decoder: TrignoDataDecoder;
      meta: TrignoPortDescriptor;
      blocks: TrignoBatch[];
      reading: boolean;
    }
  >();
  let starting: Promise<TrignoReply> | undefined,
    lastStartReply: TrignoReply | undefined;
  let lastStopReply:
    { readonly command: string; readonly text: string } | undefined;
  let control: TrignoBytePort | undefined,
    descriptor: TrignoDescriptor,
    closed = false,
    commandBusy = false,
    started = false,
    startPending = false,
    everStarted = false,
    closePromise: Promise<TrignoCloseReport> | undefined;
  const abort = () => {
    void close();
  };
  externalSignal?.addEventListener("abort", abort, { once: true });
  const check = () => {
    if (externalSignal?.aborted) fail("aborted");
    if (closed) fail("closed");
  };
  async function own(
    open: () => TrignoBytePort | Promise<TrignoBytePort>,
    kind: TrignoPort | "control",
  ) {
    check();
    const p = await open();
    owned.set(p, kind);
    try {
      if (closed || life.signal.aborted) fail("closed");
      await p.ready;
      if (closed) fail("closed");
      return p;
    } catch (e) {
      await p.close();
      throw e;
    }
  }
  async function frame(signal: AbortSignal) {
    while (!replyQueue.length) {
      const bytes = await control!.read({ signal }),
        messages = replies.push(bytes.bytes);
      replyQueue.push(...messages);
    }
    return replyQueue.shift()!;
  }
  async function timed<T>(fn: (signal: AbortSignal) => Promise<T>) {
    const call = new AbortController(),
      abort = () => call.abort();
    life.signal.addEventListener("abort", abort, { once: true });
    let expired = false;
    let rejectAbort: () => void = () => {};
    const interrupted = new Promise<never>((_resolve, reject) => {
      rejectAbort = () =>
        reject(
          new TrignoError(
            expired
              ? "deadline"
              : externalSignal?.aborted
                ? "aborted"
                : "closed",
          ),
        );
      call.signal.addEventListener("abort", rejectAbort, { once: true });
    });
    const timer = setTimeout(() => {
      expired = true;
      call.abort();
    }, timeout);
    try {
      if (life.signal.aborted) fail("closed");
      const v = await Promise.race([fn(call.signal), interrupted]);
      if (expired) fail("deadline");
      return v;
    } catch (e) {
      if (expired) fail("deadline");
      if (externalSignal?.aborted) fail("aborted");
      if (e instanceof TrignoError) throw e;
      throw new TrignoError("transport");
    } finally {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
      call.signal.removeEventListener("abort", rejectAbort);
    }
  }
  async function request(
    command: string,
    closing = false,
  ): Promise<TrignoReply> {
    if (!closing) check();
    if (commandBusy) fail("busy");
    commandBusy = true;
    try {
      return await timed(async (signal) => {
        await control!.write(new TextEncoder().encode(command + "\r\n\r\n"), {
          signal,
        });
        for (let i = 0; i < 32; i++) {
          const text = await frame(signal);
          if (text === "STOPPED") {
            started = false;
            continue;
          }
          if (text === "INVALID COMMAND" || text === "CANNOT COMPLETE")
            throw new TrignoError("native-rejected", { command, text });
          if (indexing) {
            metadataBytes += (text.length + command.length) * 2;
            if (metadataBytes > maxMetadata) fail("bounds");
          }
          return Object.freeze({
            command,
            text,
            value: text,
            lines: Object.freeze(text.split("\r\n")),
          });
        }
        throw new TrignoError("bounds");
      });
    } finally {
      commandBusy = false;
    }
  }
  function numberText(text: string) {
    if (
      !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text.trim()) ||
      !Number.isFinite(Number(text))
    )
      fail("protocol");
    return Number(text);
  }
  async function query<Q extends TrignoQuery>(
    q: Q,
  ): Promise<TrignoReply<TrignoQueryValues[Q]>> {
    const reply = await request(trignoQueryCommand(q));
    let value: unknown = reply.text;
    if (q === "master" || q === "slave") value = yes(reply.text);
    else if (["frameInterval", "maxSamplesEmg", "maxSamplesAux"].includes(q))
      value = numberText(reply.text);
    else if (q === "endianness") {
      value = reply.text.trim();
      if (value !== "LITTLE" && value !== "BIG") fail("protocol");
    }
    if (
      !indexing &&
      [
        "endianness",
        "frameInterval",
        "maxSamplesEmg",
        "maxSamplesAux",
        "backwardsCompatibility",
        "upsampling",
      ].includes(q)
    ) {
      const old = descriptor.raw[q];
      if (old && old.value !== value) {
        await close();
        fail("protocol");
      }
    }
    return Object.freeze({ ...reply, value }) as TrignoReply<
      TrignoQueryValues[Q]
    >;
  }
  async function sensorQuery<Q extends TrignoSensorQuery>(
    slot: number,
    q: Q,
  ): Promise<TrignoReply<TrignoSensorValues[Q]>> {
    const reply = await request(trignoSensorCommand(slot, q)),
      value =
        q === "paired" || q === "active"
          ? yes(reply.text)
          : [
                "emgChannelCount",
                "auxChannelCount",
                "startIndex",
                "channelCount",
              ].includes(q)
            ? numberText(reply.text)
            : reply.text;
    return Object.freeze({ ...reply, value }) as TrignoReply<
      TrignoSensorValues[Q]
    >;
  }
  async function channelQuery<Q extends TrignoChannelQuery>(
    slot: number,
    ch: number,
    q: Q,
  ): Promise<TrignoReply<TrignoChannelValues[Q]>> {
    const reply = await request(trignoChannelCommand(slot, ch, q)),
      value = q === "units" ? reply.text : numberText(reply.text);
    return Object.freeze({ ...reply, value }) as TrignoReply<
      TrignoChannelValues[Q]
    >;
  }
  async function sensor(slot: number): Promise<TrignoSensorInfo> {
    const raw: Partial<Record<TrignoSensorQuery, TrignoReply<unknown>>> = {
      paired: await sensorQuery(slot, "paired"),
    };
    if (!yes(raw.paired!.text))
      return Object.freeze({ slot, paired: false, raw: Object.freeze(raw) });
    for (const key of [
      "type",
      "serial",
      "firmware",
      "active",
      "emgChannelCount",
      "auxChannelCount",
      "startIndex",
      "channelCount",
      "mode",
    ] as const)
      raw[key] = await sensorQuery(slot, key);
    const count = positive(raw.channelCount!.text, true);
    if (!yes(raw.active!.text))
      return Object.freeze({
        slot,
        paired: true,
        active: false,
        type: raw.type!.text,
        serial: raw.serial!.text,
        firmware: raw.firmware!.text,
        mode: raw.mode!.text,
        raw: Object.freeze(raw),
      });
    if (count > 16) fail("bounds");
    const channels: TrignoChannelInfo[] = [];
    for (let ch = 1; ch <= count; ch++) {
      const gain = await channelQuery(slot, ch, "gain"),
        samples = await channelQuery(slot, ch, "samples"),
        rate = await channelQuery(slot, ch, "rate"),
        units = await channelQuery(slot, ch, "units");
      channels.push(
        Object.freeze({
          index: ch,
          gain: positive(gain.text),
          nativeSamplesPerFrame: positive(samples.text, true),
          nativeRateHz: positive(rate.text),
          unit: units.text,
          raw: Object.freeze({ gain, samples, rate, units }),
        }),
      );
    }
    const start = positive(raw.startIndex!.text, true),
      emg = positive(raw.emgChannelCount!.text, true),
      aux = positive(raw.auxChannelCount!.text, true);
    if (start + emg > 16 || start * 9 + aux > 144 || count !== emg + aux)
      fail("protocol");
    return Object.freeze({
      slot,
      paired: true,
      active: yes(raw.active!.text),
      type: raw.type!.text,
      serial: raw.serial!.text,
      firmware: raw.firmware!.text,
      mode: raw.mode!.text,
      startIndex: start,
      emgChannelCount: emg,
      auxChannelCount: aux,
      channels: Object.freeze(channels),
      raw: Object.freeze(raw),
    });
  }
  const ready = (async () => {
    try {
      check();
      control = await own(() => connectControl(life.signal), "control");
      const greeting = await timed((signal) => frame(signal)),
        raw: Partial<Record<TrignoQuery, TrignoReply<unknown>>> = {};
      metadataBytes += greeting.length * 2;
      if (metadataBytes > maxMetadata) fail("bounds");
      raw.master = await query("master");
      if (!yes(raw.master.text)) fail("ownership");
      const queries: TrignoQuery[] = [
        "version",
        "baseSerial",
        "baseFirmware",
        "endianness",
        "frameInterval",
        "backwardsCompatibility",
        "upsampling",
      ];
      if (ports.some((p) => p === "primary" || p === "legacyPrimary"))
        queries.push("maxSamplesEmg");
      if (ports.some((p) => p === "aux" || p === "legacyAux"))
        queries.push("maxSamplesAux");
      for (const q of queries) raw[q] = await query(q);
      const endian = raw.endianness!.text.trim();
      if (endian !== "LITTLE" && endian !== "BIG") fail("protocol");
      const interval = positive(raw.frameInterval!.text);
      if (!interval || interval > 10) fail("protocol");
      const sensors: TrignoSensorInfo[] = [];
      for (const slot of slots) sensors.push(await sensor(slot));
      const portDescriptors = ports.map((port) => {
        const maxSamples = positive(
          (port === "primary" || port === "legacyPrimary"
            ? raw.maxSamplesEmg
            : raw.maxSamplesAux)!.text,
          true,
        );
        if (maxSamples < 1 || maxSamples > 65536) fail("protocol");
        const rate =
          port === "legacyPrimary" || port === "legacyAux"
            ? legacyRates[port]!
            : maxSamples / interval;
        return Object.freeze({
          port,
          channelCount: trignoPorts[port].channels,
          littleEndian: endian === "LITTLE",
          sampleRateHz: rate,
          frameIntervalSeconds: interval,
          maxSamplesPerFrame: maxSamples,
          clockId: clockPrefix + ":" + port,
        });
      });
      descriptor = Object.freeze({
        source,
        greeting,
        version: raw.version!.text,
        baseSerial: raw.baseSerial!.text,
        baseFirmware: raw.baseFirmware!.text,
        ports: Object.freeze(portDescriptors),
        backwardsCompatibility: raw.backwardsCompatibility!.text,
        upsampling: raw.upsampling!.text,
        sensors: Object.freeze(sensors),
        raw: Object.freeze(raw),
      });
      for (const meta of portDescriptors) {
        const socket = await own(
          () => connectData(meta.port, life.signal),
          meta.port,
        );
        streams.set(meta.port, {
          socket,
          meta,
          decoder: new TrignoDataDecoder(
            meta.port,
            meta.littleEndian,
            meta.sampleRateHz,
            maxRows,
          ),
          blocks: [],
          reading: false,
        });
      }
      indexing = false;
      return descriptor;
    } catch (e) {
      await close();
      if (e instanceof TrignoError) throw e;
      throw new TrignoError("transport");
    }
  })();
  void ready.catch(() => {});
  async function start(): Promise<TrignoReply> {
    await ready;
    check();
    if (started) return lastStartReply!;
    if (starting) return starting;
    if (everStarted) throw new TrignoError("stopped");
    starting = (async () => {
      startPending = true;
      try {
        const reply = await request("START");
        if (reply.text !== "OK") throw new TrignoError("protocol");
        started = true;
        everStarted = true;
        startPending = false;
        lastStartReply = reply;
        return reply;
      } catch (error) {
        if (
          error instanceof TrignoError &&
          (error.code === "native-rejected" || error.code === "busy")
        )
          startPending = false;
        throw error;
      }
    })();
    try {
      return await starting;
    } finally {
      starting = undefined;
    }
  }
  async function stop() {
    await ready;
    check();
    if ([...streams.values()].some((s) => s.reading))
      throw new TrignoError("busy");
    if (!started) throw new TrignoError("stopped");
    const reply = await request("STOP");
    if (reply.text !== "OK") throw new TrignoError("protocol");
    lastStopReply = { command: reply.command, text: reply.text };
    started = false;
    return reply;
  }
  function close(): Promise<TrignoCloseReport> {
    if (closePromise) return closePromise;
    closed = true;
    externalSignal?.removeEventListener("abort", abort);
    closePromise = (async () => {
      const reports: { port: TrignoPort | "control"; report: unknown }[] = [];
      async function dispose(port: TrignoBytePort) {
        try {
          reports.push({ port: owned.get(port)!, report: await port.close() });
        } catch {
          reports.push({
            port: owned.get(port)!,
            report: { error: "transport" },
          });
        }
        owned.delete(port);
      }
      for (const [socket, kind] of [...owned])
        if (kind !== "control") await dispose(socket);
      let stop: TrignoCloseReport["stop"] = everStarted
          ? "already-stopped"
          : "not-started",
        stopError: string | undefined;
      if (started || startPending) {
        stop = "failed";
        stopError = commandBusy ? "command-busy" : "transport-closed";
        if (control && !control.closed && !commandBusy) {
          try {
            const reply = await request("STOP", true);
            lastStopReply = { command: reply.command, text: reply.text };
            if (reply.text === "OK") {
              stop = "acknowledged";
              started = false;
              startPending = false;
              stopError = undefined;
            }
          } catch (error) {
            if (error instanceof TrignoError) {
              stopError = error.code;
              if (error.reply) lastStopReply = error.reply;
            } else stopError = "transport";
          }
        }
      }
      life.abort();
      for (const [socket] of [...owned]) await dispose(socket);
      for (const stream of streams.values()) stream.blocks.length = 0;
      return Object.freeze({
        stop,
        stopReply: lastStopReply,
        stopError,
        portReports: Object.freeze(reports),
        trailingBytes: Object.freeze(
          Object.fromEntries(
            [...streams].map(([port, state]) => [
              port,
              state.decoder.pendingRaw,
            ]),
          ),
        ),
      });
    })();
    return closePromise;
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    start,
    stop,
    close,
    async query<Q extends TrignoQuery>(q: Q) {
      await ready;
      return query(q);
    },
    async querySensor<Q extends TrignoSensorQuery>(slot: number, q: Q) {
      await ready;
      return sensorQuery(slot, q);
    },
    async queryChannel<Q extends TrignoChannelQuery>(
      slot: number,
      ch: number,
      q: Q,
    ) {
      await ready;
      return channelQuery(slot, ch, q);
    },
    async read(port: TrignoPort) {
      await ready;
      check();
      const stream = streams.get(port);
      if (!stream) throw new TrignoError("input");
      if (stream.reading) throw new TrignoError("busy");
      stream.reading = true;
      try {
        if (!started) await start();
        while (!stream.blocks.length) {
          const packet = await timed((signal) =>
            stream.socket.read({ signal }),
          );
          check();
          const decoded = stream.decoder.push(packet.bytes);
          if (decoded.length > maxPending) fail("bounds");
          for (const b of decoded)
            stream.blocks.push({
              ...b,
              source,
              clockId: stream.meta.clockId,
              descriptor,
              portDescriptor: stream.meta,
            });
        }
        return stream.blocks.shift()!;
      } catch (error) {
        await close();
        if (error instanceof TrignoError) throw error;
        throw new TrignoError("transport");
      } finally {
        stream.reading = false;
      }
    },
  });
}
