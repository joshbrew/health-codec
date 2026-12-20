import type {
  IntellivueDecimal,
  IntellivueMeasurementState,
  IntellivueObject,
} from "./types.js";
/** Exact code units/terminators/private-use characters are retained. No HTML rendering,trim,BOM stripping or replacement of lone surrogates. */
export interface IntellivueText {
  readonly text: string;
  readonly bytes: Uint8Array;
  readonly terminalNul: boolean;
}
export interface IntellivueLabel {
  readonly bytes: Uint8Array;
  /** null for non-ASCII bytes;original bytes always present. */ readonly ascii:
    string | null;
}
export interface IntellivueAlertInfo {
  readonly choice: number;
  readonly payload: Uint8Array;
  readonly decoded:
    | {
        readonly kind: "general";
        readonly instanceNumber: number;
        readonly textId: number;
        readonly priority: number;
        readonly flags: number;
      }
    | {
        readonly kind: "string";
        readonly instanceNumber: number;
        readonly textId: number;
        readonly priority: number;
        readonly flags: number;
        readonly label: IntellivueText;
      }
    | { readonly kind: "opaque" };
}
export interface IntellivueAlarm {
  readonly source: number;
  readonly code: number;
  readonly alertType: number;
  readonly alertState: number;
  readonly object: IntellivueObject;
  readonly info: IntellivueAlertInfo;
  readonly raw: Uint8Array;
}
export type IntellivueMetadataAttributeValue =
  | { readonly kind: "text-id-list"; readonly values: readonly number[] }
  | { readonly kind: "text"; readonly value: IntellivueText }
  | { readonly kind: "byte-string"; readonly bytes: Uint8Array }
  | { readonly kind: "unsigned-16"; readonly value: number }
  | { readonly kind: "unsigned-32"; readonly value: number }
  | { readonly kind: "signed-16"; readonly value: number }
  | {
      readonly kind: "display-resolution";
      readonly prePoint: number;
      readonly postPoint: number;
    }
  | {
      readonly kind: "metric-spec";
      readonly updatePeriodTicks125us: number;
      readonly category: number;
      readonly access: number;
      readonly structure: number;
      readonly componentCount: number;
      readonly relevance: number;
    }
  | {
      readonly kind: "scaled-range";
      readonly lowerScaled: number;
      readonly upperScaled: number;
    }
  | {
      readonly kind: "sample-fixed-values";
      readonly entries: readonly Readonly<{ id: number; value: number }>[];
    }
  | {
      readonly kind: "visual-grid";
      readonly entries: readonly Readonly<{
        absoluteValue: IntellivueDecimal;
        scaledValue: number;
        level: number;
      }>[];
    }
  | {
      readonly kind: "sample-calibration";
      readonly lowerAbsolute: IntellivueDecimal;
      readonly upperAbsolute: IntellivueDecimal;
      readonly lowerScaled: number;
      readonly upperScaled: number;
      readonly increment: number;
      readonly calibrationType: number;
    }
  | {
      readonly kind: "patient-measurement";
      readonly value: IntellivueDecimal;
      readonly unitCode: number;
    }
  | {
      readonly kind: "enum-observation";
      readonly physioId: number;
      readonly state: IntellivueMeasurementState;
      readonly choice: number;
      readonly payload: Uint8Array;
      readonly value:
        | { readonly kind: "object-id"; readonly objectId: number }
        | {
            readonly kind: "object-value";
            readonly objectId: number;
            readonly numericValue: IntellivueDecimal;
            readonly unitCode: number;
          }
        | { readonly kind: "opaque" };
    }
  | {
      readonly kind: "system-model";
      readonly manufacturer: IntellivueLabel;
      readonly modelNumber: IntellivueLabel;
    }
  | {
      readonly kind: "localization";
      readonly textCatalogRevision: number;
      readonly language: number;
      readonly format: number;
    }
  | {
      readonly kind: "system-spec";
      readonly entries: readonly Readonly<{
        componentId: number;
        payload: Uint8Array;
        objectSupport:
          | readonly Readonly<{
              partition: number;
              code: number;
              maxInstances: number;
            }>[]
          | null;
      }>[];
    }
  | {
      readonly kind: "general-system-info";
      readonly entries: readonly Readonly<{
        choice: number;
        payload: Uint8Array;
        systemPulse: Readonly<{
          source: IntellivueObject;
          alarmSource: IntellivueObject;
        }> | null;
      }>[];
    }
  | {
      readonly kind: "production-spec";
      readonly entries: readonly Readonly<{
        specType: number;
        componentId: number;
        label: IntellivueLabel;
      }>[];
    }
  | {
      readonly kind: "device-alert";
      readonly state: number;
      readonly changeCount: number;
      readonly maxPatientAlarm: number;
      readonly maxTechnicalAlarm: number;
      readonly maxAudibleAlarm: number;
    }
  | {
      readonly kind: "alarm-list";
      readonly category: "patient" | "technical";
      readonly alarms: readonly IntellivueAlarm[];
    }
  | {
      readonly kind: "protocol-support";
      readonly entries: readonly Readonly<{
        applicationProtocol: number;
        transportProtocol: number;
        port: number;
        options: number;
      }>[];
    }
  | {
      readonly kind: "network-address";
      readonly mac: Uint8Array;
      readonly ip: Uint8Array;
      readonly subnetMask: Uint8Array;
    };
