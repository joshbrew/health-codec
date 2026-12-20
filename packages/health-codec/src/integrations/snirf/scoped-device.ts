import {
  snirfDevice,
  scopeSnirfRecording,
  validateSnirfSelection,
  SnirfError,
} from "../../files/snirf.js";
import type { SnirfDeviceOptions, SnirfSelection } from "../../files/snirf.js";
/** Internal shared subject-scoped family route;not another recording format. */
export type ScopedSnirfOptions<Input> = SnirfDeviceOptions<Input> & {
  readonly expected: SnirfSelection["expected"];
};
export function scopedSnirfDevice<Input>(options: ScopedSnirfOptions<Input>) {
  const selection = validateSnirfSelection({
      expected: options.expected,
      ...(options.subject === undefined ? {} : { subject: options.subject }),
    }),
    open = options.open;
  if (typeof open !== "function") throw new SnirfError("input");
  return snirfDevice<Input>({
    ...options,
    open: async (input, signal) =>
      scopeSnirfRecording(await open(input, signal), selection),
  });
}
