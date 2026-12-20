import {createMyFitnessPalDataClient,createMyFitnessPalProvider} from 'health-codec/cloud/myfitnesspal';
import type {MyFitnessPalUser,MyFitnessPalDiary,MyFitnessPalNutritionalContents,MyFitnessPalNumber} from 'health-codec/cloud/myfitnesspal';
import {createMyFitnessPalAdminClient,parseMyFitnessPalNotifications} from 'health-codec/cloud/myfitnesspal-admin';
import {readMyFitnessPalCsv,createMyFitnessPalImportClient} from 'health-codec/files/myfitnesspal';
import {readMyFitnessPalCsvInWorker} from 'health-codec/files/myfitnesspal-worker';
import type {CloudContext} from 'health-codec/cloud';
declare const request:CloudContext['request'];
const opts={request,clientId:'host-client',accessToken:'host-token',providerUserId:'user',scopes:['diary','measurements','private-exercises','subscriptions'] as const};
const client=createMyFitnessPalDataClient(opts);
const u:Promise<MyFitnessPalUser>=client.user().then(r=>r.item);const d:Promise<readonly MyFitnessPalDiary[]>=client.diary({date:'2026-10-21'}).then(r=>r.raw.items);
void client.measurement('id').then(r=>{const unit:string=r.item.unit;void unit;});
void client.diary({date:'2026-10-21'}).then(r=>{const protein:MyFitnessPalNumber|null|undefined=r.raw.items[0].nutritional_contents?.protein;void protein;});
void createMyFitnessPalProvider({clientId:'x',clientSecret:'server',redirectUri:'https://host.invalid/callback',calendarTimeZone:'UTC'});
void createMyFitnessPalAdminClient({...opts,clientSecret:'server',authorize:()=>{}});void parseMyFitnessPalNotifications(new TextEncoder().encode('[]'));
void readMyFitnessPalCsv('Date,Energy\n2026-10-21,0',{kind:'nutrition'});void readMyFitnessPalCsvInWorker(new Uint8Array(),{kind:'progress',onBatch:()=>{}});void createMyFitnessPalImportClient;void u;void d;
// @ts-expect-error A nutrient is numeric (or an exact integer string), never an arbitrary object.
const bad:MyFitnessPalNutritionalContents={protein:{grams:5}};
// @ts-expect-error No invented public food-search route.
void client.foodSearch('banana');
// @ts-expect-error MyFitnessPal exposes three export categories here.
void readMyFitnessPalCsv('a',{kind:'recipe'});
void bad;
