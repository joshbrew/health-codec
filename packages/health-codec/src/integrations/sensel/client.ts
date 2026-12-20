import { createSource } from "../../core/index.js";
import type { SerialBytePort } from "../../transports/serial/byte-port.js";
import {
  senselBound,
  senselContext,
  decodeSenselFrameChecked,
  decodeSenselReply,
  senselReadCommand,
  senselWriteCommand,
} from "./codec.js";
import {
  SenselError,
  senselProfile,
  type SenselOptions,
  type SenselConnection,
  type SenselMetadata,
  type SenselSampleReading,
  type SenselCloseReport,
} from "./types.js";
const leases = new WeakSet<object>();
/** Exclusive synchronous CDC request/reply session. Acquisition is consumer-driven;USB/serial can be moved into a host worker. */
export function createSensel(input: SenselOptions): SenselConnection {
  const o = { ...input },
    source = createSource(o.source),
    timeout = senselBound(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = senselBound(o.closeTimeoutMs ?? 2000, 1, 30000);
  if (
    o.profile !== senselProfile ||
    (o.serial !== undefined &&
      (typeof o.serial !== "string" ||
        !/^[\x20-\x7e]{1,64}$/.test(o.serial))) ||
    typeof o.openPort !== "function" ||
    ![0, 1].includes(o.detail)
  )
    throw new SenselError("input");
  senselBound(o.contentMask, 1, 15);
  senselBound(o.contactMask, 0, 15);
  if (o.signal?.aborted) throw new SenselError("aborted");
  const life = new AbortController(),
    pending = new Set<Promise<unknown>>(),
    transactions = new Set<Promise<unknown>>();
  let port: SerialBytePort | undefined,
    owned = false,
    closed = false,
    live = true,
    healthy = true,
    cleaning = false,
    busy = false,
    frames = 0,
    operations = 0,
    previous: number | undefined,
    metadata: SenselMetadata | undefined,
    closing: Promise<SenselCloseReport> | undefined,
    scanAttempted = false,
    initialScanStopped = false;
  let buffer = new Uint8Array(0),
    cursor = 0,
    receivedTimeMs = 0;
  const dirty: { address: number; old: Uint8Array }[] = [];
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const check = () => {
    if (!live) throw new SenselError("closed");
  };
  const normalize = (e: unknown) =>
    e instanceof SenselError ? e : new SenselError("transport");
  async function call<T>(fn: () => Promise<T>): Promise<T> {
    check();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        track(
          Promise.resolve().then(() => {
            check();
            return fn();
          }),
        ),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            healthy = false;
            live = false;
            reject(new SenselError("deadline"));
            void close();
          }, timeout);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  async function bytes(n: number) {
    const out = new Uint8Array(n);
    let i = 0;
    while (i < n) {
      check();
      if (cursor === buffer.length) {
        const part = await call(() => port!.read());
        check();
        if (
          !(part.bytes instanceof Uint8Array) ||
          !part.bytes.length ||
          part.bytes.length > 65536 ||
          (typeof SharedArrayBuffer !== "undefined" &&
            part.bytes.buffer instanceof SharedArrayBuffer) ||
          !Number.isFinite(part.receivedTimeMs)
        )
          throw new SenselError("capacity");
        buffer = new Uint8Array(part.bytes);
        cursor = 0;
        receivedTimeMs = part.receivedTimeMs;
      }
      const count = Math.min(n - i, buffer.length - cursor);
      out.set(buffer.subarray(cursor, cursor + count), i);
      cursor += count;
      i += count;
    }
    return out;
  }
  async function exchange(
    address: number,
    size: number,
    write?: Uint8Array,
  ): Promise<Uint8Array> {
    if(closed&&!cleaning)throw new SenselError('closed');
    try {
      return await call(async () => {
        check();
        operations++;
        await call(() =>
          port!.write(
            write
              ? senselWriteCommand(address, write)
              : senselReadCommand(address, size),
          ),
        );
        if (write) {
          const ack = await bytes(2);
          if (ack[0] !== 5 || ack[1] !== address)
            throw new SenselError("device");
          return new Uint8Array(0);
        }
        const h = await bytes(size === 0 ? 5 : 4),
          header = size === 0 ? 5 : 4;
        if (
          h[0] !== (size === 0 ? 3 : 1) ||
          h[1] !== address ||
          (size === 0 && h[2] !== 0)
        )
          throw new SenselError("format");
        const n = h[header - 2] | (h[header - 1] << 8);
        if (size !== 0 && n !== size) throw new SenselError("format");
        const tail = await bytes(n + 1),
          raw = new Uint8Array(header + n + 1);
        raw.set(h);
        raw.set(tail, header);
        return decodeSenselReply(raw, address, size);
      });
    } catch (e) {
      healthy = false;
      throw normalize(e);
    }
  }
  const reg = (a: number, n: number) => exchange(a, n),
    write = (a: number, b: Uint8Array) => exchange(a, b.length, b);
  async function set(address: number, value: number) {
    const old = await reg(address, 1);
    dirty.push({ address, old });
    await write(address, Uint8Array.of(value));
    if ((await reg(address, 1))[0] !== value) throw new SenselError("device");
  }
  const aborted = () => {
    void close();
  };
  o.signal?.addEventListener("abort", aborted, { once: true });
  const ready = (async () => {
    port = await call(async () => {
      const candidate = await o.openPort(life.signal);
      if (closed) {
        if (candidate && !leases.has(candidate)) await candidate.close();
        throw new SenselError("closed");
      }
      return candidate;
    });
    if (
      !port ||
      typeof port.read !== "function" ||
      typeof port.write !== "function" ||
      typeof port.close !== "function" ||
      port.closed
    )
      throw new SenselError("input");
    if (leases.has(port)) throw new SenselError("ownership");
    leases.add(port);
    owned = true;
    if (closed) {
      await port.close();
      throw new SenselError("closed");
    }
    await call(() => port!.ready);
    if (new TextDecoder().decode(await reg(0, 6)) !== "S3NS31")
      throw new SenselError("unsupported");
    const fw = await reg(6, 9),
      fv = new DataView(fw.buffer),
      serialBytes = await reg(15, 0);
    let end = serialBytes.findIndex((b) => b === 0 || b === 255);
    if (end < 0) end = serialBytes.length;
    if (
      end < 1 ||
      serialBytes.length > 64 ||
      serialBytes.subarray(end).some((b) => b !== 0 && b !== 255) ||
      serialBytes.subarray(0, end).some((b) => b < 32 || b > 126) ||
      (o.serial !== undefined &&
        new TextDecoder().decode(serialBytes.subarray(0, end)) !== o.serial)
    )
      throw new SenselError("ownership");
    if (fw[0] !== 1 || fv.getUint16(6, true) !== 3)
      throw new SenselError("unsupported");
    const u16 = async (a: number) => {
        const b = await reg(a, 2);
        return b[0] | (b[1] << 8);
      },
      u32 = async (a: number) => {
        const b = await reg(a, 4);
        return new DataView(b.buffer).getUint32(0, true);
      };
    const cols = await u16(16),
      rows = await u16(18),
      width = await u32(20),
      height = await u32(24),
      maxContacts = (await reg(64, 1))[0],
      supported = (await reg(40, 1))[0],
      shift = new Uint8Array(5);
    for (let i = 0; i < 5; i++) shift[i] = (await reg(160 + i, 1))[0];
    if (
      cols !== 185 ||
      rows !== 105 ||
      !width ||
      !height ||
      maxContacts < 1 ||
      maxContacts > 16 ||
      o.contentMask & ~supported
    )
      throw new SenselError("unsupported");
    if ((await reg(37, 1))[0] !== 0) throw new SenselError("ownership");
    initialScanStopped = true;
    for (const b of shift) senselBound(b, 0, 15);
    if (closed) throw new SenselError("closed");
    await set(34, 0);
    if (closed) throw new SenselError("closed");
    await set(35, o.detail);
    if (closed) throw new SenselError("closed");
    await set(36, o.contentMask);
    if (closed) throw new SenselError("closed");
    await set(75, o.contactMask);
    if (closed) throw new SenselError("closed");
    const context = senselContext({
      profile: senselProfile,
      compression: await reg(28, 0),
      shifts: {
        dims: shift[0],
        force: shift[1],
        area: shift[2],
        angle: shift[3],
        time: shift[4],
      },
    });
    if (closed) throw new SenselError("closed");
    scanAttempted = true;
    await write(37, Uint8Array.of(1));
    if ((await reg(37, 1))[0] !== 1) throw new SenselError("device");
    if(closed)throw new SenselError('closed');
    metadata = {
      profile: senselProfile,
      serial: new TextDecoder().decode(serialBytes.subarray(0, end)),
      serialBytes,
      firmware: {
        protocol: 1,
        major: fw[1],
        minor: fw[2],
        build: fv.getUint16(3, true),
        release: fw[5],
        deviceId: 3,
        revision: fw[8],
        raw: fw,
      },
      sensor: {
        columns: 185,
        rows: 105,
        widthMicrometers: width,
        heightMicrometers: height,
        maxContacts,
      },
      supportedContentMask: supported,
      context,
      configuration: {
        detail: o.detail,
        contentMask: o.contentMask,
        contactMask: o.contactMask,
        bufferControl: 0,
        scanMode: 1,
      },
    };
  })();
  void ready.catch(() => {
    void close();
  });
  function close(): Promise<SenselCloseReport> {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", aborted);
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (r: SenselCloseReport) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(r);
      };
      const timer = setTimeout(() => {
        live = false;
        if (owned || !port) life.abort();
        void (owned ? port?.close() : undefined);
        finish({
          forced: true,
          portClosed: false,
          nativeAcquisitionStopped: false,
          settingsRestored: false,
        });
      }, closeTimeout);
      void (async () => {
        await ready.catch(() => {});
        await Promise.allSettled([...transactions]);
        let stopped = initialScanStopped && !scanAttempted,
          restored = dirty.length === 0;
        if (owned && healthy && live) {
          cleaning=true;
          try {
            if (scanAttempted) {
              await write(37, Uint8Array.of(0));
              stopped = (await reg(37, 1))[0] === 0;
            }
            if (stopped) {
              restored = true;
              for (const setting of [...dirty].reverse()) {
                await write(setting.address, setting.old);
                const check = await reg(setting.address, 1);
                if (check[0] !== setting.old[0]) restored = false;
              }
            }
          } catch {
            restored = false;
          }
        }
        live = false;
        if (owned || !port) life.abort();
        let portClosed = !port && pending.size === 0,
          forced = pending.size > 0;
        if (owned && port) {
          try {
            const r = await port.close();
            forced = r.forced;
            portClosed = !r.forced && port.closed;
          } catch {
            forced = true;
          }
        }
        if (owned && port && portClosed) {
          await Promise.allSettled([...pending]);
          leases.delete(port);
        }
        finish({
          forced,
          portClosed,
          nativeAcquisitionStopped: stopped,
          settingsRestored: restored,
        });
      })().catch(() =>
        finish({
          forced: true,
          portClosed: false,
          nativeAcquisitionStopped: false,
          settingsRestored: false,
        }),
      );
    });
    return closing;
  }
  function operation<T>(fn: () => Promise<T>): Promise<T> {
    if (closed)
      return Promise.reject(
        new SenselError(o.signal?.aborted ? "aborted" : "closed"),
      );
    if (busy) return Promise.reject(new SenselError("busy"));
    busy = true;
    let p: Promise<T>;
    p = (async () => {
      await ready;
      if (closed) throw new SenselError("closed");
      return fn();
    })().finally(() => {
      busy = false;
      transactions.delete(p);
    });
    transactions.add(p);
    void p.catch(() => {
      void close();
    });
    return p;
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    metadata() {
      if (!metadata) throw new SenselError("closed");
      return structuredClone(metadata);
    },
    stats: () => ({ frames, operations }),
    close,
    readRegister(address: number, size: number) {
      senselBound(address, 0, 255);
      senselBound(size, 0, 255);
      if (address === 38) throw new SenselError("input");
      return operation(() => reg(address, size));
    },
    read: () =>
      operation(async (): Promise<SenselSampleReading> => {
        const payload = await reg(38, 0),
          frame = decodeSenselFrameChecked(payload, metadata!.context);
        if (
          frame.contentMask !== o.contentMask ||
          (frame.contacts && frame.contactMask !== o.contactMask) ||
          (frame.contacts &&
            frame.contacts.length > metadata!.sensor.maxContacts)
        )
          throw new SenselError("device");
        const delta =
          previous === undefined
            ? null
            : (frame.rollingCounter - previous + 256) & 255;
        previous = frame.rollingCounter;
        return {
          kind: "frame",
          source,
          frame,
          receivedTimeMs,
          index: frames++,
          continuity: {
            counterDelta: delta,
            skippedLowerBound: delta === null || delta === 0 ? null : delta - 1,
            ambiguous: delta === null || delta === 0,
          },
          clock: {
            kind: "device",
            value: frame.timestamp,
            unit: "native-tick",
            clockId: `sensel:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId])}`,
          },
        };
      }),
  });
}
