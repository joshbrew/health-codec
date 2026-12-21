# Garmin coverage and access

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Personal is available now](#personal-is-available-now)
- [Business account controls and remaining feed access](#business-account-controls-and-remaining-feed-access)
- [Device boundaries](#device-boundaries)
- [Validation](#validation)

</details>
<!-- end guide navigation -->

Updated 2026-10-21. Requested order: **Personal, then Business**.
The independent [Personal cloud provider](GARMIN-PERSONAL.md) and [FIT wire reader](../files/FIT.md)
are implemented. [Business OAuth/account controls](GARMIN-BUSINESS.md) are now implemented from the public specification; Business sensor feeds and Garmin native bindings remain gated/unimplemented.
The audits are [Garmin coverage](../../evidence/coverage/garmin-coverage.json), the [Personal inventory](../../evidence/coverage/garmin-personal-coverage.json) and the [Business account/feed-gap inventory](../../evidence/coverage/garmin-business-coverage.json).

| Route | Scope and delivery | Implementation/access |
| --- | --- | --- |
| Personal | Own-account activity JSON/FIT, health and women's health JSON; pull | All 26 documented GETs plus token exchange; 23 pollable branches. Live auth/settings/subject verified; other live data/exports/quotas pending |
| Business Starter | Activity, health, women's health, courses/training; push only | Approval required; up to 1,000 connected users, no historical backfill. OAuth/account controls fixture-tested; sensor feeds not implemented |
| Business Enterprise | Business products plus Golf; push or ping/pull | Approved tailored contract; historical access advertised as one month+, unlimited users/support. OAuth/account controls fixture-tested; sensor feeds not implemented |
| Native Health SDKs | Separate Android/iOS Standard/Companion direct-device streams | Licensed SDK/docs/binaries/model testing required; no Garmin native binding implemented |
| Connect IQ | Separate watch applications and permitted sensors | Candidate; no Garmin watch app/sensor bridge implemented |
| FIT files | Host-provided historical fitness/health/sport messages | Independent raw wire/worker imports. No bundled complete Global FIT Profile semantic layer |

Tier sources: [current overview](https://developer.garmin.com/gc-developer-program/overview/)
and [developer portal](https://developerportal.garmin.com/developer-programs/connect-developer-api).
Older indexed business-only/no-fee Health/FAQ statements are not applied as a current
Personal/Starter/Enterprise contract; some earlier URLs now return 404.

## Personal is available now

The public [guide](https://developer.garmin.com/gc-developer-program/personal/personal-api),
[FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/)
and [Swagger](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/)
provide the actual wire contract. The Personal landing page redirects through
client-side JavaScript; its initial HTML originally hid these paths during the audit.
The reference is public; creating the key requires [Garmin Connect sign-in](https://connect.garmin.com/app/settings/personalApiToken).

The key exchanges for a plain-text temporary JWT on the fixed Personal origin.
GETs use Bearer authentication. Tokens last at most 24 hours, no refresh-token grant
is advertised, and the provider renews them from the host-managed key when needed.
The engine encrypts the key at rest; the bounded bearer cache is memory-only.
Account identity comes from the upstream numeric daily-summary subject, not a
display name, key suffix, supplied participant ID or unverified JWT claim.

All original sensor series, units, logs/status, quality, dates/clocks, metadata,
large IDs and unknown future fields returned by the documented endpoints remain
accessible. Polling/history/corrections, explicit activity details/workouts and
bounded file transport are explained in [the complete Personal guide](GARMIN-PERSONAL.md).
There are no undocumented quota amounts or invented Personal webhook/deletion APIs.
Conservative local budgets and server Retry-After are enforced through the cloud engine.

No account is persistently connected by this development smoke check. Recurring
polling and sharing require explicit host setup/authorization. Personal keys are
for the user's own data, not commercial applications serving multiple users.

## Business account controls and remaining feed access

The supplied [developer portal](https://developerportal.garmin.com/developer-programs/connect-developer-api)
links its [Start Guide / documentation](https://developerportal.garmin.com/developer-programs/programs-docs).
The overview is public; the documentation returned HTTP403 without an approved
portal session. Personal keys do not grant access to that documentation or product.

The [public OAuth reference](https://developerportal.garmin.com/sites/default/files/OAuth2PKCE.pdf) now supports implemented PKCE/account/permission/rotation/deletion helpers. Full Business data ingestion still needs the approved application's actual reference and
entitlements. Starter's push-only/no-history behavior differs from Personal polling;
Enterprise ping/pull and backfill must match its contract. Verify official token,
signature/authentication, replay, acknowledgement, retry, account-binding and quota
rules before accepting notifications. OAuth/account endpoints follow the public specification. No sensor-feed routes or
webhook signature scheme are guessed. Training/course writes remain separate
explicit controls rather than implied read access.

## Device boundaries

The [Health SDK overview](https://developer.garmin.com/health-sdk/) describes separate
Standard and Companion native products. Direct data/control and Garmin Connect
compatibility differ; licensed docs, binaries and compatible device testing are
prerequisites. Raw optical/electrical/beat streams are not promised by generic
browser BLE. Existing standard HR support applies only to a device exposing that
service; it is not Garmin-wide BLE compatibility.

[Connect IQ](https://developer.garmin.com/connect-iq/overview/) and
[FIT](https://developer.garmin.com/fit/articles/fit-protocol/fit_protocol.html)
are separate routes. A decoded activity file is historical data, not a live raw
sensor connection. FIT file/serial/developer identifiers, task shares and Google
Drive shares do not grant health-data consent or credential access.

## Validation

Current full suite: **461 tests**, including **20 Business account-control checks**.
Business OAuth/consent, sensor feeds, callbacks and hardware remain unverified;
the account module uses synthetic data and actual encrypted SQLite workers.

Personal validation baseline:

441 JavaScript tests passed: 23 Garmin Personal checks plus 418 existing. Strict zero-runtime-dependency ESM/declarations and public consumers passed. All 26 Swagger GETs plus token POST audited across 109 schemas; 23 polling branches tested with synthetic wire responses and actual encrypted SQLite workers. Live smoke made exactly 3 documented requests (token, settings, daily-summary identity), all HTTP200, numeric subject verified, no key/token/health payload persisted. Other live metrics/history/exports/renewal/quota behavior and Business/native Garmin remain unverified.

The official FIT Activity sample was separately read locally with valid CRCs and
intact developer fields and is excluded from distribution. Two other official
fixtures with header byte 0x02 remain explicitly rejected by the strict protocol-1/2
wire reader; see [FIT limitations](../files/FIT.md). No vendor runtime/code was imported.
