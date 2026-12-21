# Checkme Pro list-to-recording names

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)
<!-- end guide navigation -->

ECG, daily-check and sleep list rows now expose **`recordingName:string|null`**, matching the selected SDK1.3.9 civil filename construction. Use the chosen row's name directly with the existing native reader or compact recording factory. Invalid calendars remain readable with their original bytes/fields and `recordingName:null`.

```js
import {
  createViatomCheckmePro,
  openViatomCheckmeProLog,
} from 'health-codec/local/viatom';

const session = createViatomCheckmePro(reviewedNativeSetup);
let index;

try {
  await session.ready;
  const file = await session.readLog({ kind: 'ecg' });
  index = openViatomCheckmeProLog(file.bytes, {
    profile: 'checkme-pro-fixed-records-v1',
    selection: { kind: 'ecg' },
    checksum: 'preserve',
  });
  const row = chooseRecord(index.readBlock().records); // application selection
  if (row.recordingName === null)
    throw new Error('Invalid native recording date');
  const recording = await session.readFile(row.recordingName);
  consumeRecordingBytes(recording.bytes);
} finally {
  index?.close();
  await session.close();
}
```

The `recording` above contains opaque original bytes; [recording readers](VIATOM-CHECKME-PRO-RECORDINGS.md) decode the selected body. Alternatively, after closing the list session, pass `native:{...reviewedNativeSource,fileName:row.recordingName}` to `viatomCheckmeProRecordingDevice` for ECG/daily-check ECG bodies or `viatomCheckmeProSleepDevice` for sleep points. The existing INFO/download/END/close workflow completes before finite getters are exposed. Do not open a second session on the same active link.

The native helper's ECG/sleep file-type argument selects the SDK's body interpretation; it is not an extra filename prefix or a reason to change the shared file wire format. Our explicit recording profile selects interpretation. Native download keeps bytes separate from decoding.

## Exact name and validation

`viatomCheckmeProRecordingName(calendar)` formats the same civil fields independently when needed. It takes `{year,month,day,hour,minute,second}`; it does not take a Date, epoch milliseconds or a string. It validates fields rather than trusting a caller's optional `valid` flag. Invalid input throws `ViatomError('input')` before any I/O.

The name is decimal **year without padding**, then two-digit month, day, hour, minute, second. There are no separators, extension, device-user prefix, timezone adjustment or UTC conversion. For example, 2024-02-29 23:59:59 yields`20240229235959`; year1 at January 1 midnight yields`10101000000`, not a silently padded fourteen-character name. The selected Gregorian range is 1..9999; raw list years outside it remain preserved but have no derived name.

Years/months/days/times must be integers. Month1..12, valid Gregorian day, hour0..23, minute/second0..59. Leap years use divisible-by 4 except centuries not divisible-by 400. Invalid dates are not normalized into a different recording. LE/Pod/Pro list readers now share arithmetic calendar validation without per-record Date/Intl allocation. Parsed civil values and validity semantics remain intact.

ECG, daily-check and sleep have established list-to-file usage in the manufacturer example. Other list kinds retain their raw calendars/summaries without claiming a standalone downloadable recording. There is one public field `recordingName`, one formatter and no SDK-name alias.

The name proves neither file existence nor unique recording/person identity. Duplicate civil fields yield the same name; raw rows and indices remain separate. A daily-check list still requires an explicit device-user ID for its list filename, while the recording name itself does not embed that ID. App account IDs never become device-user IDs. Host authorization, pinned device selection and explicit row choice remain required by the existing source workflow.

## Types,workers and evidence

Specific ECG/daily-check/sleep row hints include nullable `recordingName`; other row kinds do not. Existing common getters/raw event/list payloads carry the same typed rows. Native/loader recording factories retain their canonical `fileName` string input and exact profile choice; no additional source mode or download backend is introduced.

Focused checks cover formatting/low years/leap centuries/invalid values, sentinel calendars, duplicate names, device-user independence, no Date/Intl work, native list-to-file downloads and compact ECG/sleep acquisition. Independent Python calendar/struct/format checks exercise239,976 month-end/invalid-next-day rows across all years1..9999 and verify119,988 derived names. Browser-worker, authenticated acquisition-worker HTTP and isolated installed-package proofs use names derived from lists to open the intended body. These are synthetic checks; physical acceptance remains priority 1, last.

Primary source:[manufacturer Checkme example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/CheckmeActivity.kt), which forwards ECG/daily-check/sleep `recordName` to file download, and read-only SDK1.3.9 `StringUtilsKt.getTimeString`/`doad.doel`/`doad.dofj`/`doad.doei` inspection. Source/archive/class hashes and current checks are in `viatom-coverage.json`. No SDK/source execution or redistribution.

See [Viatom support audit](../VIATOM-SUPPORT.md) for the supported routes and remaining vendor-family work. This increment resolves Pro recording-name derivation; it does not complete the whole Wellue/Viatom target.
