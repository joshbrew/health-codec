/** Callback completion preserves demand: the next batch is requested only after
 * this callback settles. Returning false stops this consumer; throwing rejects
 * the consumer after the iterator's normal cleanup. Native batches are not copied.
 * Inspect failure results in the callback just as in a for-await loop.
 */
export type HealthStreamCallback<Reading> = (
  reading: Reading,
) => void | boolean | Promise<void | boolean>;

/** Consume any local/remote health stream with an awaited callback and no queue,
 * timer, background task or extra worker. Normal stopping returns the iterator;
 * disconnect the handle separately when native acquisition should also close.
 * For cancellation, pass an AbortSignal to the device's stream request. A callback
 * must honor its own cancellation; this helper cannot interrupt arbitrary work.
 */
export async function consumeHealthStream<Reading>(
  stream: AsyncIterable<Reading>,
  onReading: HealthStreamCallback<Reading>,
): Promise<Readonly<{ readings: number; reason: "done" | "stopped" }>> {
  if (typeof onReading !== "function")
    throw new TypeError("A stream callback is required");
  let readings = 0;
  for await (const reading of stream) {
    readings++;
    if ((await onReading(reading)) === false)
      return Object.freeze({ readings, reason: "stopped" });
  }
  return Object.freeze({ readings, reason: "done" });
}
