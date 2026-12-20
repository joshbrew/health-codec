import { neurosityBrainFlowProfiles } from "../neurosity/brainflow.mjs";
import { emotibitBrainFlowProfiles } from "../emotibit/brainflow.mjs";
import { brainbitBrainFlowProfiles } from "../brainbit/brainflow.mjs";
import { callibriBrainFlowProfiles } from "../callibri/brainflow.mjs";
import { unicornBrainFlowProfiles } from "../unicorn/brainflow.mjs";
import { mentalabBrainFlowProfiles } from "../mentalab/brainflow.mjs";
import { shimmerBrainFlowProfiles } from "../shimmer/brainflow.mjs";
import { museBrainFlowProfiles } from "../muse/brainflow.mjs";
import { galeaBrainFlowProfiles } from "../galea/brainflow.mjs";
import { antNeuroBrainFlowProfiles } from "../ant-neuro/brainflow.mjs";
import { pieegBrainFlowProfiles } from "../pieeg/brainflow.mjs";
import { oymotionBrainFlowProfiles } from "../oymotion/brainflow.mjs";
import { enophoneBrainFlowProfiles } from "../enophone/brainflow.mjs";
import { synchroniBrainFlowProfiles } from "../synchroni/brainflow.mjs";
import { ironBciBrainFlowProfiles } from "../ironbci/brainflow.mjs";
import { neuroPawnBrainFlowProfiles } from "../neuropawn/brainflow.mjs";
import { bioListenerBrainFlowProfiles } from "../biolistener/brainflow.mjs";
import { brainFlowVersionAtLeast } from "./abi.mjs";
import { createBrainFlowSession } from "./session.mjs";
import { pullDevice } from "health-codec/api/local";
import { nativeCommand } from "../../native/device.mjs";
const freeze = (value) => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const field of Object.values(value)) freeze(field);
  }
  return value;
};
/** Model families own their protocol metadata; this coordinator owns descriptor validation/lifecycle. */
export const brainFlowProfiles = freeze(
  Object.fromEntries(
    Object.entries({
      ...neurosityBrainFlowProfiles,
      ...emotibitBrainFlowProfiles,
      ...brainbitBrainFlowProfiles,
      ...callibriBrainFlowProfiles,
      ...unicornBrainFlowProfiles,
      ...mentalabBrainFlowProfiles,
      ...shimmerBrainFlowProfiles,
      ...museBrainFlowProfiles,
      ...galeaBrainFlowProfiles,
      ...antNeuroBrainFlowProfiles,
      ...pieegBrainFlowProfiles,
      ...oymotionBrainFlowProfiles,
      ...enophoneBrainFlowProfiles,
      ...synchroniBrainFlowProfiles,
      ...ironBciBrainFlowProfiles,
      ...neuroPawnBrainFlowProfiles,
      ...bioListenerBrainFlowProfiles,
    }).map(([id, value]) => [id, { id, ...value }]),
  ),
);
const specFor = (id) => {
  if (!Object.hasOwn(brainFlowProfiles, id))
    throw Error("Unknown BrainFlow model profile");
  return brainFlowProfiles[id];
};
const selectedMetrics = (spec, metrics) => {
  const selected = metrics ?? Object.keys(spec.metrics);
  if (
    !Array.isArray(selected) ||
    !selected.length ||
    selected.length > 16 ||
    new Set(selected).size !== selected.length ||
    selected.some((metric) => !Object.hasOwn(spec.metrics, metric))
  )
    throw Error("Unsupported BrainFlow model metric");
  return [...selected];
};
/** Resolve semantic routes from the actually loaded BoardController descriptors, never hard-coded row numbers. */
export function bindBrainFlowProfile(profileId, descriptors, metrics) {
  const spec = specFor(profileId),
    selected = selectedMetrics(spec, metrics);
  if (
    !Array.isArray(descriptors) ||
    !descriptors.length ||
    descriptors.length > 3 ||
    new Set(descriptors.map((d) => d.id)).size !== descriptors.length
  )
    throw Error("Invalid BrainFlow descriptor set");
  const bindings = {};
  for (const metric of selected) {
    const route = spec.metrics[metric],
      descriptor = descriptors.find(
        (d) => d.id === `brainflow:${route.preset}`,
      );
    const description = descriptor?.metadata?.description,
      rows = description?.[route.field];
    const nominal = descriptor?.metadata?.samplingRate;
    if (
      nominal &&
      (nominal.source !== "native-session-integer" ||
        !Number.isInteger(nominal.reportedHz) ||
        nominal.reportedHz < 1 ||
        nominal.reportedHz > 1000000 ||
        nominal.descriptorHz !== description?.sampling_rate ||
        descriptor.sampleRateHz !== nominal.reportedHz)
    )
      throw Error("Invalid BrainFlow session-rate provenance");
    if (
      spec.minimumLibraryVersion &&
      !brainFlowVersionAtLeast(
        descriptor?.metadata?.libraryVersion,
        spec.minimumLibraryVersion,
      )
    )
      throw Error("BrainFlow model requires a newer SDK");
    if (
      !descriptor ||
      descriptor.kind !== "brainflow" ||
      descriptor.metadata.metadataBoard !== spec.boardId ||
      ![spec.boardId, -3].includes(descriptor.metadata.boardId) ||
      descriptor.metadata.preset !== route.preset ||
      descriptor.metadata.timestampRow !== description?.timestamp_channel ||
      !Number.isInteger(description?.num_rows) ||
      description.num_rows < 1 ||
      description.num_rows > 256 ||
      !Array.isArray(descriptor.channels) ||
      descriptor.channels.length !== description.num_rows ||
      descriptor.channels.some((c, index) => c.key !== `row:${index}`) ||
      descriptor.sampleRateHz !==
        (nominal?.reportedHz ?? description.sampling_rate) ||
      !Number.isFinite(descriptor.sampleRateHz) ||
      descriptor.sampleRateHz <= 0 ||
      !Array.isArray(rows) ||
      !rows.length ||
      rows.length > 256 ||
      new Set(rows).size !== rows.length ||
      rows.some(
        (row) =>
          !Number.isInteger(row) ||
          row < 0 ||
          row >= description.num_rows ||
          row === description.timestamp_channel ||
          row === description.marker_channel ||
          row === description.package_num_channel ||
          !descriptor.channels.some((c) => c.key === `row:${row}`),
      )
    )
      throw Error("BrainFlow model descriptor mismatch");
    if (route.fieldCount !== undefined && rows.length !== route.fieldCount)
      throw Error("BrainFlow model source field layout changed");
    const positions = route.positions;
    if (
      positions !== undefined &&
      (!Array.isArray(positions) ||
        !positions.length ||
        positions.length > rows.length ||
        new Set(positions).size !== positions.length ||
        positions.some(
          (p) => !Number.isInteger(p) || p < 0 || p >= rows.length,
        ))
    )
      throw Error("Invalid BrainFlow source field positions");
    bindings[metric] = {
      preset: route.preset,
      channels: (positions ? positions.map((p) => rows[p]) : rows).map(
        (row) => `row:${row}`,
      ),
      sampleRateHz: descriptor.sampleRateHz,
      clockId: descriptor.clockId,
    };
  }
  return freeze({ profileId, boardId: spec.boardId, metrics: bindings });
}
/** Group every selected metric present in this one native preset. Arrays/timestamps stay shared with raw; no synchronized cross-preset record is invented. */
export function groupBrainFlowProfileBatch(batch, binding) {
  const data = {};
  for (const [metric, route] of Object.entries(binding.metrics)) {
    if (batch.streamId !== `brainflow:${route.preset}`) continue;
    if (
      batch.sampleRateHz !== route.sampleRateHz ||
      batch.clockId !== route.clockId
    )
      throw Error("BrainFlow batch format changed");
    const channels = route.channels.map((key) => {
      const value = batch.channels.find((c) => c.key === key);
      if (!value) throw Error("BrainFlow native row missing");
      return value;
    });
    data[metric] = { ...batch, channels };
  }
  if (!Object.keys(data).length) throw Error("Unselected BrainFlow preset");
  return { data, raw: batch };
}
/** Device setup/getters with model-derived presets and semantic rows. All acquisition remains in the existing isolated native process.
 * Only selected presets are exposed/read; the native driver can still acquire other board streams.
 * No idle read/prefetch or cloud transport is added. Same-preset getters consume that preset's native ring.
 */
export function brainFlowProfileDevice(profileId, options = {}) {
  options = { ...options };
  const spec = specFor(profileId),
    metrics = selectedMetrics(spec, options.metrics),
    presets = [
      ...new Set(metrics.map((metric) => spec.metrics[metric].preset)),
    ];
  if (
    options.createSession !== undefined &&
    typeof options.createSession !== "function"
  )
    throw Error("Invalid native session factory");
  const bindings = new WeakMap(),
    versionFloors = new WeakMap();
  const device = pullDevice({
    id: profileId,
    transport: "brainflow",
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    async connect(input) {
      if (
        !input ||
        typeof input !== "object" ||
        input.boardId !== undefined ||
        input.presets !== undefined ||
        (input.playback !== undefined && typeof input.playback !== "boolean") ||
        (input.allowDiscovery !== undefined &&
          typeof input.allowDiscovery !== "boolean")
      )
        throw Error("Model profile owns board and preset selection");
      const { playback = false, allowDiscovery = false, ...native } = input,
        params = { ...(input.params ?? {}) };
      if (playback) {
        const fields = ["file", "file_aux", "file_anc"];
        if (
          presets.some(
            (p) => typeof params[fields[p]] !== "string" || !params[fields[p]],
          )
        )
          throw Error("Selected playback preset needs its own file");
        params.master_board = spec.boardId;
      } else {
        if (
          ["master_board", "file", "file_aux", "file_anc"].some(
            (key) => params[key] !== undefined,
          )
        )
          throw Error("Playback must be explicit");
        // Some vendor wrappers always choose the first discovered device. Never imply that an ignored selector constrained discovery.
        if (
          !spec.identityFields.length &&
          ["mac_address", "serial_number", "serial_port", "ip_address"].some(
            (field) =>
              params[field] !== undefined &&
              spec.localListener?.addressField !== field,
          )
        )
          throw Error(
            "This native model does not support a device selector; explicitly allow discovery without identity fields",
          );
        if (
          (!allowDiscovery || spec.allowDiscovery === false) &&
          !spec.identityFields.some(
            (field) =>
              typeof params[field] === "string" && params[field].trim(),
          )
        )
          throw Error(
            "Provide the model selector or explicitly allow native discovery",
          );
      }
      spec.validateParams?.(params, playback);
      let floor = spec.minimumLibraryVersion;
      if (input.minimumLibraryVersion !== undefined) {
        // Validate before creating a native process, and never lower a host's stricter SDK floor.
        brainFlowVersionAtLeast(
          input.minimumLibraryVersion,
          input.minimumLibraryVersion,
        );
        if (
          !floor ||
          brainFlowVersionAtLeast(input.minimumLibraryVersion, floor)
        )
          floor = input.minimumLibraryVersion;
      }
      const session = await (options.createSession ?? createBrainFlowSession)({
        ...native,
        boardId: playback ? -3 : spec.boardId,
        presets,
        params,
        ...(floor ? { minimumLibraryVersion: floor } : {}),
      });
      if (floor) versionFloors.set(session, floor);
      return session;
    },
    async validate(session) {
      const { descriptors } = await session.ready;
      const floor = versionFloors.get(session);
      if (
        floor &&
        descriptors.some(
          (d) => !brainFlowVersionAtLeast(d.metadata?.libraryVersion, floor),
        )
      )
        throw Error("Native session is older than the requested SDK floor");
      bindings.set(
        session,
        bindBrainFlowProfile(profileId, descriptors, metrics),
      );
    },
    routes: Object.fromEntries(
      metrics.map((metric) => [
        metric,
        {
          read: (session) => session.read(spec.metrics[metric].preset),
          select: (batch, session) =>
            groupBrainFlowProfileBatch(batch, bindings.get(session)).data[
              metric
            ],
        },
      ]),
    ),
  });
  return Object.freeze({
    ...device,
    api: Object.freeze(
      Object.defineProperties(
        {
          profile() {
            const session = device.api.connection();
            const binding = bindings.get(session);
            if (!binding) throw Error("Profile not ready");
            return binding;
          },
        },
        Object.getOwnPropertyDescriptors(device.api),
      ),
    ),
    commands: Object.freeze({
      describe: (_input, context) =>
        nativeCommand(context, (session) => session.ready),
      insertMarker: (input, context) =>
        nativeCommand(context, (session) =>
          session.insertMarker(input.value, input.preset),
        ),
    }),
  });
}
