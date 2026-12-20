import { readXml } from "../../../files/xml.js";
import { HealthImportError as E, utf8 } from "../../../files/binary.js";
import type { NeuroelectricsNedfHeader } from "./types.js";
export const NEDF_HEADER_BYTES = 10240;
interface Node {
  name: string;
  text: string;
  children: Node[];
}
/** Strict pinned1.2/1.4 native framing facts;no default version,XML repair,calibration or timestamp synthesis. */
export async function readNeuroelectricsNedfHeader(
  input: Uint8Array,
  options: { readonly maxSamples?: number; readonly signal?: AbortSignal } = {},
): Promise<Readonly<NeuroelectricsNedfHeader>> {
  if (
    !(input instanceof Uint8Array) ||
    !(input.buffer instanceof ArrayBuffer) ||
    input.length !== NEDF_HEADER_BYTES
  )
    throw new E("input");
  const bytes = new Uint8Array(input),
    nul = bytes.indexOf(0),
    end = nul < 0 ? bytes.length : nul;
  // Padding after the XML terminator is reserved,not sensor data. Preserve it
  // through headerBytes() without inventing a zero-fill requirement.
  const xml = utf8(bytes.subarray(0, end)),
    stack: Node[] = [];
  let root: Node | undefined;
  for await (const e of readXml(xml, {
    maxBytes: 10240,
    maxTokenChars: 10240,
    maxDepth: 16,
    maxAttributes: 16,
    maxEvents: 4096,
    signal: options.signal,
  })) {
    if (e.kind === "start") {
      if (e.namespaceURI || e.attributes.some((a) => a.namespaceURI))
        throw new E("unsupported");
      const n = { name: e.localName, text: "", children: [] as Node[] };
      if (stack.length) stack.at(-1)!.children.push(n);
      else root = n;
      stack.push(n);
    } else if (e.kind === "text") {
      if (stack.length) stack.at(-1)!.text += e.text;
    } else if (e.kind === "end") stack.pop();
  }
  if (!root) throw new E("format");
  const child = (n: Node, name: string, required = false): Node | undefined => {
    const found = n.children.filter((c) => c.name === name);
    if (found.length > 1 || (required && !found.length)) throw new E("format");
    return found[0];
  };
  const value = (
    n: Node,
    name: string,
    required = false,
  ): string | undefined => {
    const c = child(n, name, required);
    if (!c) return undefined;
    if (c.children.length) throw new E("format");
    return c.text.trim();
  };
  const number = (v: string | undefined, maximum = 1000000000): number => {
    if (!v || !/^\d+$/.test(v)) throw new E("format");
    const n = Number(v);
    if (!Number.isSafeInteger(n) || n < 0 || n > maximum)
      throw new E("capacity");
    return n;
  };
  const version = value(root, "NEDFversion", true);
  if (version !== "1.2" && version !== "1.4") throw new E("unsupported");
  const eeg = version === "1.4" ? child(root, "EEGSettings") : root,
    stim = child(root, "STIMSettings"),
    details = child(root, "StepDetails");
  if (!eeg) throw new E("unsupported");
  const additional = value(root, "AdditionalChannelStatus");
  if (additional !== undefined && additional !== "OFF")
    throw new E("unsupported");
  if (
    version === "1.2" &&
    (stim ||
      child(root, "EEGSettings") ||
      (value(root, "AccelerometerData") !== undefined &&
        value(root, "AccelerometerData") !== "OFF"))
  )
    throw new E("unsupported");
  if (number(value(eeg, "EEGSamplingRate", true)) !== 500)
    throw new E("unsupported");
  const count = number(value(eeg, "TotalNumberOfChannels", true), 256);
  if (count < 1) throw new E("format");
  const maxSamples = options.maxSamples ?? 1000000;
  if (
    !Number.isSafeInteger(maxSamples) ||
    maxSamples < 0 ||
    maxSamples > 1000000000
  )
    throw new E("input");
  const sampleCount = number(
      value(eeg, "NumberOfRecordsOfEEG", true),
      maxSamples,
    ),
    montage = child(eeg, "EEGMontage", true)!;
  if (montage.children.length !== count) throw new E("format");
  const labels = new Map<number, string>();
  for (const c of montage.children) {
    if (
      !/^Channel[1-9]\d*$/.test(c.name) ||
      c.children.length ||
      !c.text.trim() ||
      c.text.trim().length > 256
    )
      throw new E("format");
    const i = number(c.name.slice(7), count);
    if (!i || labels.has(i)) throw new E("format");
    labels.set(i, c.text.trim());
  }
  const eegChannels = Object.freeze(
    Array.from({ length: count }, (_, i) => {
      const label = labels.get(i + 1);
      if (!label) throw new E("format");
      return Object.freeze({ channelIndex: i, label });
    }),
  );
  const accFlag = value(root, "AccelerometerData");
  if (accFlag !== undefined && !["ON", "OFF"].includes(accFlag))
    throw new E("unsupported");
  const hasAccelerometer = version === "1.4" && accFlag === "ON",
    accCount = value(root, "NumberOfChannelsOfAccelerometer");
  if (accCount !== undefined && hasAccelerometer && number(accCount, 256) !== 3)
    throw new E("format");
  if (stim) {
    const n = value(stim, "TotalNumberOfChannels"),
      records = value(stim, "NumberOfRecordsOfStimulation"),
      rate = value(stim, "StimulationSamplingRate");
    if (
      (n !== undefined && number(n, 256) !== count) ||
      (records !== undefined &&
        number(records, 2000000000) !== sampleCount * 2) ||
      (rate !== undefined && number(rate) !== 1000)
    )
      throw new E("unsupported");
  }
  const start =
    version === "1.4"
      ? details && value(details, "StartDate_firstEEGTimestamp")
      : value(root, "StartDateEEG");
  if (start !== undefined && !/^-?\d{1,24}$/.test(start)) throw new E("format");
  const fields: { path: string; value: string }[] = [];
  function visit(n: Node, path: string) {
    if (!n.children.length) fields.push(Object.freeze({ path, value: n.text }));
    for (const c of n.children) visit(c, path ? path + "/" + c.name : c.name);
  }
  for (const c of root.children) visit(c, c.name);
  const extras: Record<string, string> = {};
  if (details)
    for (const [key, name] of Object.entries({
      deviceClass: "DeviceClass",
      deviceId: "DeviceID",
      softwareVersion: "SoftwareVersion",
      firmwareVersion: "FirmwareVersion",
      communicationType: "CommunicationType",
      stepName: "StepName",
    })) {
      const v = value(details, name);
      if (v !== undefined) extras[key] = v;
    }
  const expectedFileBytes =
    NEDF_HEADER_BYTES +
    sampleCount * (count * (stim ? 9 : 3) + 4) +
    (hasAccelerometer ? Math.ceil(sampleCount / 5) * 6 : 0);
  if (!Number.isSafeInteger(expectedFileBytes)) throw new E("capacity");
  const filters: Record<string, string> = {};
  for (const [key, name] of Object.entries({
    line: "LineFilterStatus",
    fir: "FIRFilterStatus",
    eogCorrection: "EOGCorrectionStatus",
    reference: "ReferenceFilterStatus",
  })) {
    const v = value(eeg, name);
    if (v !== undefined) filters[key] = v;
  }
  for (const [key, name] of Object.entries({
    eegUnit: "EEGUnits",
    packetLoss: "NumberOfPacketsLost",
    recordingDuration: "EEGRecordingDuration",
  })) {
    const v = value(eeg, name);
    if (v !== undefined) extras[key] = v;
  }
  const triggerLabels: { code: number; label: string }[] = [],
    codes = new Set<number>(),
    triggerInfo = child(root, "TriggerInformation");
  for (const n of triggerInfo?.children ?? []) {
    const match = /^Trigger(\d+)$/.exec(n.name);
    if (!match) continue;
    const code = number(match[1], 4294967295);
    if (n.children.length || codes.has(code)) throw new E("format");
    codes.add(code);
    if (n.text.trim())
      triggerLabels.push(Object.freeze({ code, label: n.text }));
  }
  return Object.freeze({
    format: "neuroelectrics-nedf",
    version,
    xml,
    fields: Object.freeze(fields),
    eegChannels,
    sampleRateHz: 500,
    sampleCount,
    hasAccelerometer,
    hasStimulation: !!stim,
    startTimestampMs: start === undefined ? null : BigInt(start),
    expectedFileBytes,
    filters: Object.freeze(filters),
    triggerLabels: Object.freeze(triggerLabels),
    ...extras,
  });
}
