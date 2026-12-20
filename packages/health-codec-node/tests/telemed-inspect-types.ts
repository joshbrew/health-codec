import {
  inspectTelemedWrapper,
  type TelemedWrapperInspection,
} from "health-codec-node/telemed-inspect";
async function hints() {
  const r: TelemedWrapperInspection = await inspectTelemedWrapper({
    libraryPath: "C:/explicit/usgfw2wrapper.dll",
  });
  const loaded: false = r.libraryLoaded,
    access: false = r.nativeDeviceAccess,
    clock: string = r.blockers[0];
  void [loaded, access, clock];
  // @ts-expect-error File inspection exposes no live RF getter.
  r.getImaging();
  // @ts-expect-error Inspection cannot be turned into native execution.
  inspectTelemedWrapper({ libraryPath: "C:/a.dll", load: true });
  // @ts-expect-error A hash pin is a string,not an API token or number.
  inspectTelemedWrapper({ libraryPath: "C:/a.dll", expectedSha256: 1 });
}
void hints;
