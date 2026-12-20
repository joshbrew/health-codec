import {
  HealthImportError,
  importInteger,
  checkImportAbort,
  type BinaryFileSource,
} from "./binary.js";
import { LocalDeviceError } from "../api/callback.js";
import {
  createOwnedInputSession,
  type OwnedInputOptions,
} from "../api/owned-input.js";
/** File-specific input/error policy over the canonical structural owner;paths are never interpreted. */
export interface OwnedFileInput<
  Payload = Uint8Array | Blob | BinaryFileSource,
> {
  readonly input: Payload;
  readonly close?: () => unknown | Promise<unknown>;
}
export function createOwnedFileSession<
  Input,
  State,
  Payload = OwnedFileInput["input"],
>(
  input: Input,
  configuration: OwnedInputOptions<Input, State, Payload>,
  signal: AbortSignal,
) {
  checkImportAbort(signal);
  return createOwnedInputSession(
    input,
    {
      ...configuration,
      timeoutMs: importInteger(configuration.timeoutMs ?? 5000, 1, 300000),
      closeTimeoutMs: importInteger(
        configuration.closeTimeoutMs ?? 2000,
        1,
        30000,
      ),
    },
    signal,
    {
      create: (code) =>
        code === "closed" || code === "busy" || code === "source-error"
          ? new LocalDeviceError(code)
          : new HealthImportError(code),
      sanitize: (error) =>
        error instanceof HealthImportError || error instanceof LocalDeviceError
          ? error
          : new LocalDeviceError("source-error"),
    },
  );
}
