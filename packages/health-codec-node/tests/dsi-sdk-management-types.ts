import {
  openDsiSdk,
  dsiSdkSourceSelections,
  type DsiSdkManagementOptions,
  type DsiSdkMessageBatch,
} from "health-codec-node/dsi/sdk";
declare const options: DsiSdkManagementOptions;
async function hints() {
  const d = openDsiSdk(options);
  await d.ready;
  const z = await d.getImpedance();
  const v: number = z.sources[0].value;
  const c: number = z.commonModeFault.value;
  const logs: DsiSdkMessageBatch = await d.readMessages();
  const bytes: Uint8Array | null = logs.records[0].message.bytes;
  const lost: bigint = logs.droppedMessages;
  const observed = await d.setMontage({
    montage: "C3",
    reference: "A2",
    autoswap: false,
  });
  const name: string | null = observed.observed.channels[0].name.utf8;
  const native: number = (await d.addSourceAliases({ aliases: "native" }))
    .nativeResult;
  const mask: 65535 = dsiSdkSourceSelections.everything;
  void [v, c, logs, bytes, lost, name, native, mask];
  // @ts-expect-error Explicit battery selection avoids a guessed pack count.
  await d.getBattery();
  // @ts-expect-error Idle management cannot silently start a common live acquisition stream.
  await d.read();
  // @ts-expect-error No arbitrary native pointer/custom callback crosses JSON.
  d.addProcessingStage(() => {});
  // @ts-expect-error Explicit autoswap choice is required.
  await d.setMontage({ montage: "C3", reference: "A2" });
  const close = await d.close();
  const pending: bigint | undefined =
    close.messages?.bufferedRecords === 0
      ? close.messages?.droppedMessages
      : undefined;
  void pending;
}
void hints;
